import { MediaUploadService } from './media-upload.service';
import { JOBS } from '../../common/constants/queues';

describe('MediaUploadService', () => {
  let service: MediaUploadService;
  let queue: { add: jest.Mock };
  let r2: { putObject: jest.Mock; getTempBucket: jest.Mock };

  const file = {
    originalname: 'track.wav',
    buffer: Buffer.from('audio'),
    mimetype: 'audio/wav',
  } as Express.Multer.File;

  beforeEach(() => {
    queue = { add: jest.fn().mockResolvedValue({ id: 'job1' }) };
    r2 = {
      putObject: jest.fn().mockResolvedValue(undefined),
      getTempBucket: jest.fn(() => 'temp'),
    };
    service = new MediaUploadService(queue as never, r2 as never);
  });

  it('stages the audio in the temp bucket and enqueues transcoding', async () => {
    const result = await service.enqueueAudioProcessing('u1', 's1', file);

    expect(r2.putObject).toHaveBeenCalledWith(
      expect.stringContaining('temp/audio/'),
      file.buffer,
      file.mimetype,
      'temp',
    );
    expect(queue.add).toHaveBeenCalledWith(
      JOBS.TRANSCODE_AUDIO,
      expect.objectContaining({ userId: 'u1', songId: 's1' }),
      expect.objectContaining({ attempts: 3 }),
    );
    expect(result).toEqual({
      jobId: 'job1',
      status: 'queued',
      message: 'Audio processing started',
    });
  });

  it('stages an image and enqueues a resize job', async () => {
    await service.enqueueImageProcessing('u1', 'cover', 's1', file);

    expect(queue.add).toHaveBeenCalledWith(
      JOBS.RESIZE_IMAGE,
      expect.objectContaining({ entityType: 'cover', entityId: 's1' }),
      expect.anything(),
    );
  });
});
