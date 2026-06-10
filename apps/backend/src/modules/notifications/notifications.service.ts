import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUES, JOBS } from '../../common/constants/queues';
import { SendEmailJobData } from './notifications.processor';

@Injectable()
export class NotificationsService {
  constructor(@InjectQueue(QUEUES.NOTIFICATIONS) private readonly queue: Queue) {}

  async sendEmail(data: SendEmailJobData, opts?: { delay?: number }) {
    return this.queue.add(JOBS.SEND_EMAIL, data, {
      delay: opts?.delay,
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: true,
      removeOnFail: 100,
    });
  }

  async sendWelcomeEmail(to: string, username: string) {
    return this.sendEmail({
      to,
      subject: 'Welcome to mezik',
      html: `
        <h1>Welcome to mezik, ${username}!</h1>
        <p>Your account has been created. Start exploring premium music from talented artists around the world.</p>
        <p>The mezik team</p>
      `,
    });
  }

  async sendTranslationReadyEmail(to: string, songTitle: string, language: string) {
    return this.sendEmail({
      to,
      subject: `Lyrics translated — ${songTitle}`,
      html: `
        <p>The lyrics for <strong>${songTitle}</strong> have been translated into <strong>${language}</strong>.</p>
        <p>Open the app to read them.</p>
      `,
    });
  }
}
