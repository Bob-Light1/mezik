import { R2Service } from './r2.service';

const mockSend = jest.fn();
jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn().mockImplementation(() => ({ send: mockSend })),
  PutObjectCommand: jest.fn((input) => ({ __cmd: 'put', input })),
  DeleteObjectCommand: jest.fn((input) => ({ __cmd: 'delete', input })),
  CopyObjectCommand: jest.fn((input) => ({ __cmd: 'copy', input })),
  GetObjectCommand: jest.fn((input) => ({ __cmd: 'get', input })),
}));
jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: jest.fn().mockResolvedValue('https://signed.example/object'),
}));

describe('R2Service', () => {
  let service: R2Service;

  beforeEach(() => {
    jest.clearAllMocks();
    const config = {
      get: jest.fn((key: string) => {
        const map: Record<string, string> = {
          R2_ENDPOINT: 'https://account.r2.cloudflarestorage.com',
          R2_ACCESS_KEY_ID: 'key',
          R2_SECRET_ACCESS_KEY: 'secret',
          R2_BUCKET_MEDIA: 'media',
          R2_BUCKET_TEMP: 'temp',
        };
        return map[key];
      }),
    };
    service = new R2Service(config as never);
  });

  it('exposes the configured bucket names', () => {
    expect(service.getMediaBucket()).toBe('media');
    expect(service.getTempBucket()).toBe('temp');
  });

  it('generates a presigned URL', async () => {
    await expect(service.getPresignedUrl('songs/s1/a.mp3')).resolves.toBe(
      'https://signed.example/object',
    );
  });

  it('reads an object body as text', async () => {
    mockSend.mockResolvedValue({
      Body: { transformToString: jest.fn().mockResolvedValue('#EXTM3U') },
    });

    await expect(service.getObjectText('songs/s1/master.m3u8')).resolves.toBe('#EXTM3U');
  });

  it('moves an object by copying then deleting the source', async () => {
    mockSend.mockResolvedValue({});

    await service.moveObject('temp/x', 'media/x');

    // One copy into the destination, one delete of the source.
    expect(mockSend).toHaveBeenCalledTimes(2);
  });
});
