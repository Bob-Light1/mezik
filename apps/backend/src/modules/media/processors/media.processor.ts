import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import * as ffmpeg from 'fluent-ffmpeg';
import * as path from 'path';
import * as os from 'os';
import * as fs from 'fs/promises';
import * as sharp from 'sharp';
import { R2Service } from '../r2.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { QUEUES, JOBS } from '../../../common/constants/queues';

interface AudioJobData {
  userId: string;
  songId: string;
  tempKey: string;
  originalName: string;
}

interface ImageJobData {
  userId: string;
  entityType: string;
  entityId: string;
  tempKey: string;
}

const HLS_BITRATES = [
  { name: '128k', audioBitrate: '128k' },
  { name: '256k', audioBitrate: '256k' },
  { name: '320k', audioBitrate: '320k' },
];

const IMAGE_SIZES = [64, 300, 600, 1200];

@Processor(QUEUES.MEDIA_PROCESSING)
export class MediaProcessor extends WorkerHost {
  constructor(
    private readonly r2: R2Service,
    private readonly prisma: PrismaService,
    @InjectPinoLogger(MediaProcessor.name) private readonly logger: PinoLogger,
  ) {
    super();
  }

  async process(job: Job) {
    if (job.name === JOBS.TRANSCODE_AUDIO) return this.processAudio(job as Job<AudioJobData>);
    if (job.name === JOBS.RESIZE_IMAGE) return this.processImage(job as Job<ImageJobData>);
  }

  // ── Audio ────────────────────────────────────────────────────────────────

  private async processAudio(job: Job<AudioJobData>) {
    const { songId, tempKey, originalName } = job.data;
    const workDir = path.join(os.tmpdir(), `mezik-audio-${job.id}`);
    await fs.mkdir(workDir, { recursive: true });

    try {
      const tempFile = path.join(workDir, 'input.audio');
      const presignedUrl = await this.r2.getPresignedUrl(tempKey, this.r2.getTempBucket(), 600);
      const resp = await fetch(presignedUrl);
      const buf = Buffer.from(await resp.arrayBuffer());
      await fs.writeFile(tempFile, buf);

      // Persist the original (lossless) upload to the media bucket so that the
      // download feature has a source file; the HLS/preview artifacts are derived.
      const ext = path.extname(originalName) || '';
      const audioKey = `songs/${songId}/original${ext}`;
      await this.r2.putObject(audioKey, buf, 'application/octet-stream');

      await job.updateProgress(10);

      const previewFile = path.join(workDir, 'preview.mp3');
      await this.transcodePreview(tempFile, previewFile);
      const previewKey = `songs/${songId}/preview.mp3`;
      await this.r2.putObject(previewKey, await fs.readFile(previewFile), 'audio/mpeg');

      await job.updateProgress(30);

      const waveform = await this.generateWaveform(tempFile);

      await job.updateProgress(40);

      const hlsOutputs: { bitrate: string; key: string }[] = [];
      for (const variant of HLS_BITRATES) {
        const variantDir = path.join(workDir, `hls-${variant.name}`);
        await fs.mkdir(variantDir, { recursive: true });
        await this.transcodeHLS(tempFile, variantDir, variant.audioBitrate);

        const files = await fs.readdir(variantDir);
        for (const file of files) {
          const content = await fs.readFile(path.join(variantDir, file));
          const contentType =
            path.extname(file) === '.m3u8' ? 'application/vnd.apple.mpegurl' : 'video/mp2t';
          await this.r2.putObject(
            `songs/${songId}/hls/${variant.name}/${file}`,
            content,
            contentType,
          );
        }

        // Store the variant URI relative to the master playlist's location.
        // The stream endpoint rewrites these to authenticated playlist URLs at
        // serve time, so the master never points directly at private R2 keys.
        hlsOutputs.push({
          bitrate: variant.name,
          key: `${variant.name}/index.m3u8`,
        });
      }

      await job.updateProgress(90);

      const masterKey = `songs/${songId}/hls/master.m3u8`;
      await this.r2.putObject(
        masterKey,
        Buffer.from(this.buildMasterPlaylist(hlsOutputs)),
        'application/vnd.apple.mpegurl',
      );

      await this.prisma.song.update({
        where: { id: songId },
        data: { audioKey, hlsKey: masterKey, previewKey, waveform },
      });

      await this.r2.deleteObject(tempKey, this.r2.getTempBucket());
      await job.updateProgress(100);
      this.logger.info({ songId }, 'Audio processing complete');
    } finally {
      await fs.rm(workDir, { recursive: true, force: true });
    }
  }

  // ── Image ────────────────────────────────────────────────────────────────

  private async processImage(job: Job<ImageJobData>) {
    const { entityType, entityId, tempKey } = job.data;

    const presignedUrl = await this.r2.getPresignedUrl(tempKey, this.r2.getTempBucket(), 600);
    const resp = await fetch(presignedUrl);
    const sourceBuffer = Buffer.from(await resp.arrayBuffer());

    const keys: Record<string, string> = {};

    for (const size of IMAGE_SIZES) {
      const webpBuffer = await sharp(sourceBuffer)
        .resize(size, size, { fit: 'cover', position: 'centre' })
        .webp({ quality: 85 })
        .toBuffer();

      const key = `${entityType}s/${entityId}/covers/${size}.webp`;
      await this.r2.putObject(key, webpBuffer, 'image/webp');
      keys[`cover_${size}`] = key;
    }

    const coverKey = keys['cover_600'];
    await this.updateEntityCover(entityType, entityId, coverKey);
    await this.r2.deleteObject(tempKey, this.r2.getTempBucket());

    this.logger.info({ entityType, entityId }, 'Image processing complete');
    return keys;
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  private transcodePreview(input: string, output: string): Promise<void> {
    return new Promise((resolve, reject) => {
      ffmpeg(input)
        .setStartTime(0)
        .duration(30)
        .audioBitrate('128k')
        .audioCodec('libmp3lame')
        .output(output)
        .on('end', () => resolve())
        .on('error', reject)
        .run();
    });
  }

  private transcodeHLS(input: string, outputDir: string, audioBitrate: string): Promise<void> {
    return new Promise((resolve, reject) => {
      ffmpeg(input)
        .audioBitrate(audioBitrate)
        .audioCodec('aac')
        .addOptions([
          '-hls_time 6',
          '-hls_list_size 0',
          '-hls_segment_type mpegts',
          `-hls_segment_filename ${outputDir}/segment-%03d.ts`,
          '-f hls',
        ])
        .output(`${outputDir}/index.m3u8`)
        .on('end', () => resolve())
        .on('error', reject)
        .run();
    });
  }

  private generateWaveform(input: string): Promise<number[]> {
    return new Promise((resolve, reject) => {
      const samples: number[] = [];
      ffmpeg(input)
        .audioFilters('aresample=8000,astats=metadata=1:reset=1')
        .format('null')
        .output('/dev/null')
        .on('stderr', (line: string) => {
          const match = /RMS_level=(-?\d+\.?\d*)/.exec(line);
          if (match) samples.push(parseFloat(match[1]));
        })
        .on('end', () => {
          const normalized = samples.map((v) => Math.max(0, Math.min(1, (v + 70) / 70)));
          resolve(normalized);
        })
        .on('error', reject)
        .run();
    });
  }

  private buildMasterPlaylist(variants: { bitrate: string; key: string }[]): string {
    const bitrateMap: Record<string, number> = { '128k': 128000, '256k': 256000, '320k': 320000 };
    const lines = ['#EXTM3U'];
    for (const v of variants) {
      lines.push(`#EXT-X-STREAM-INF:BANDWIDTH=${bitrateMap[v.bitrate] ?? 128000}`);
      lines.push(v.key);
    }
    return lines.join('\n');
  }

  private async updateEntityCover(entityType: string, entityId: string, coverKey: string) {
    switch (entityType) {
      case 'song':
        await this.prisma.song.update({ where: { id: entityId }, data: { coverKey } });
        break;
      case 'artist':
        await this.prisma.artist.update({ where: { id: entityId }, data: { avatarKey: coverKey } });
        break;
      case 'album':
        await this.prisma.album.update({ where: { id: entityId }, data: { coverKey } });
        break;
    }
  }
}
