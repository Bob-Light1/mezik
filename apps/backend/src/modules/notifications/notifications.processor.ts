import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { QUEUES, JOBS } from '../../common/constants/queues';
import { AppConfig } from '../../config/configuration';

export interface SendEmailJobData {
  to: string;
  subject: string;
  html: string;
  from?: string;
}

@Processor(QUEUES.NOTIFICATIONS)
export class NotificationsProcessor extends WorkerHost {
  private readonly resend: Resend;
  private readonly defaultFrom: string;

  constructor(
    private readonly configService: ConfigService<AppConfig, true>,
    @InjectPinoLogger(NotificationsProcessor.name) private readonly logger: PinoLogger,
  ) {
    super();
    this.resend = new Resend(this.configService.get('RESEND_API_KEY', { infer: true }));
    this.defaultFrom = this.configService.get('EMAIL_FROM', { infer: true });
  }

  async process(job: Job<SendEmailJobData>) {
    if (job.name !== JOBS.SEND_EMAIL) return;

    const { to, subject, html, from } = job.data;

    try {
      const result = await this.resend.emails.send({
        from: from ?? this.defaultFrom,
        to,
        subject,
        html,
      });
      this.logger.info({ to, subject, id: result.data?.id }, 'Email sent');
      return result;
    } catch (err) {
      this.logger.error({ to, subject, err }, 'Email send failed');
      throw err;
    }
  }
}
