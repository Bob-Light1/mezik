import { NotificationsService } from './notifications.service';
import { JOBS } from '../../common/constants/queues';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let queue: { add: jest.Mock };

  beforeEach(() => {
    queue = { add: jest.fn().mockResolvedValue({ id: 'job1' }) };
    service = new NotificationsService(queue as never);
  });

  it('enqueues an email with retry/backoff options', async () => {
    await service.sendEmail({ to: 'a@b.c', subject: 'Hi', html: '<p>Hi</p>' });

    expect(queue.add).toHaveBeenCalledWith(
      JOBS.SEND_EMAIL,
      expect.objectContaining({ to: 'a@b.c' }),
      expect.objectContaining({ attempts: 3 }),
    );
  });

  it('forwards an optional delay', async () => {
    await service.sendEmail({ to: 'a@b.c', subject: 'Hi', html: '<p>Hi</p>' }, { delay: 5000 });

    expect(queue.add).toHaveBeenCalledWith(
      JOBS.SEND_EMAIL,
      expect.anything(),
      expect.objectContaining({ delay: 5000 }),
    );
  });

  it('composes a welcome email', async () => {
    await service.sendWelcomeEmail('a@b.c', 'al');

    expect(queue.add).toHaveBeenCalledWith(
      JOBS.SEND_EMAIL,
      expect.objectContaining({ to: 'a@b.c', subject: 'Welcome to mezik' }),
      expect.anything(),
    );
  });
});
