import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  CopyObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { AppConfig } from '../../config/configuration';

@Injectable()
export class R2Service {
  private readonly s3: S3Client;
  private readonly mediaBucket: string;
  private readonly tempBucket: string;

  constructor(private readonly configService: ConfigService<AppConfig, true>) {
    this.s3 = new S3Client({
      region: 'auto',
      endpoint: this.configService.get('R2_ENDPOINT', { infer: true }),
      credentials: {
        accessKeyId: this.configService.get('R2_ACCESS_KEY_ID', { infer: true }),
        secretAccessKey: this.configService.get('R2_SECRET_ACCESS_KEY', { infer: true }),
      },
    });
    this.mediaBucket = this.configService.get('R2_BUCKET_MEDIA', { infer: true });
    this.tempBucket = this.configService.get('R2_BUCKET_TEMP', { infer: true });
  }

  async getPresignedUrl(key: string, bucket = this.mediaBucket, expiresIn = 3600): Promise<string> {
    return getSignedUrl(this.s3, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn });
  }

  /**
   * Fetches an object's body as a UTF-8 string. Used to read stored HLS
   * playlists server-side so their child URIs can be rewritten before serving.
   */
  async getObjectText(key: string, bucket = this.mediaBucket): Promise<string> {
    const result = await this.s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    if (!result.Body) return '';
    return result.Body.transformToString('utf-8');
  }

  async putObject(key: string, body: Buffer, contentType: string, bucket = this.mediaBucket) {
    await this.s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
  }

  async deleteObject(key: string, bucket = this.mediaBucket) {
    await this.s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  }

  async moveObject(
    sourceKey: string,
    destKey: string,
    sourceBucket = this.tempBucket,
    destBucket = this.mediaBucket,
  ) {
    await this.s3.send(
      new CopyObjectCommand({
        Bucket: destBucket,
        CopySource: `${sourceBucket}/${sourceKey}`,
        Key: destKey,
      }),
    );
    await this.deleteObject(sourceKey, sourceBucket);
  }

  getTempBucket() {
    return this.tempBucket;
  }
  getMediaBucket() {
    return this.mediaBucket;
  }
}
