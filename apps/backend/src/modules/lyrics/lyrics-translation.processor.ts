import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Job } from 'bullmq';
import * as Deepl from 'deepl-node';
import OpenAI from 'openai';
import { PrismaService } from '../../prisma/prisma.service';
import { EventsGateway } from '../../gateways/events.gateway';
import { AppConfig } from '../../config/configuration';
import { QUEUES, JOBS } from '../../common/constants/queues';

type TranslateJob = { lyricsId: string; targetLang: string; userId: string };

@Processor(QUEUES.LYRICS_AI)
export class LyricsTranslationProcessor extends WorkerHost {
  private readonly logger = new Logger(LyricsTranslationProcessor.name);
  private readonly deepl: Deepl.Translator;
  private readonly openai: OpenAI;

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: EventsGateway,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {
    super();
    this.deepl = new Deepl.Translator(configService.get('DEEPL_API_KEY', { infer: true }));
    this.openai = new OpenAI({ apiKey: configService.get('OPENAI_API_KEY', { infer: true }) });
  }

  async process(job: Job<TranslateJob>) {
    if (job.name !== JOBS.TRANSLATE_LYRICS) return;
    const { lyricsId, targetLang, userId } = job.data;

    await this.prisma.lyricsTranslation.update({
      where: { lyricsId_targetLang: { lyricsId, targetLang } },
      data: { status: 'PROCESSING' },
    });

    try {
      const lyrics = await this.prisma.lyrics.findUniqueOrThrow({ where: { id: lyricsId } });
      const translatedContent = await this.translateWithFallback(lyrics.contentRaw, targetLang);

      await this.prisma.lyricsTranslation.update({
        where: { lyricsId_targetLang: { lyricsId, targetLang } },
        data: { translatedContent, status: 'DONE' },
      });

      this.gateway.broadcastTranslationReady(userId, { lyricsId, language: targetLang });
      this.logger.log(`Translation complete: lyricsId=${lyricsId} lang=${targetLang}`);
    } catch (error) {
      this.logger.error(`Translation failed: lyricsId=${lyricsId}`, error);
      await this.prisma.lyricsTranslation.update({
        where: { lyricsId_targetLang: { lyricsId, targetLang } },
        data: { status: 'FAILED' },
      });
      throw error;
    }
  }

  private async translateWithFallback(text: string, targetLang: string): Promise<string> {
    try {
      const result = await this.deepl.translateText(
        text,
        null,
        targetLang as Deepl.TargetLanguageCode,
      );
      return Array.isArray(result) ? (result[0]?.text ?? '') : result.text;
    } catch (deeplError) {
      this.logger.warn(`DeepL failed, falling back to GPT-4o: ${String(deeplError)}`);

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: `Translate the following lyrics to ${targetLang}. Preserve line breaks and poetic structure. Return only the translated text.`,
          },
          { role: 'user', content: text },
        ],
        temperature: 0.3,
      });

      return completion.choices[0]?.message.content ?? '';
    }
  }
}
