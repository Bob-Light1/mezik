import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateDonationDto } from './dto/donation.dto';
import { DonationStatus } from '@prisma/client';
import { AppConfig } from '../../config/configuration';

@Injectable()
export class DonationsService {
  private readonly stripe: Stripe;
  private readonly webhookSecret: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService<AppConfig, true>,
    private readonly notifications: NotificationsService,
  ) {
    this.stripe = new Stripe(this.configService.get('STRIPE_SECRET_KEY', { infer: true }), {
      apiVersion: '2024-06-20',
    });
    this.webhookSecret = this.configService.get('STRIPE_WEBHOOK_SECRET', { infer: true });
  }

  async createPaymentIntent(senderId: string, dto: CreateDonationDto) {
    const artist = await this.prisma.artist.findUnique({ where: { id: dto.artistId } });
    if (!artist) throw new NotFoundException('Artist not found');

    const paymentIntent = await this.stripe.paymentIntents.create({
      amount: dto.amount,
      currency: dto.currency,
      metadata: {
        senderId,
        artistId: dto.artistId,
        message: dto.message ?? '',
      },
    });

    const donation = await this.prisma.donation.create({
      data: {
        senderId,
        artistId: dto.artistId,
        amount: dto.amount,
        currency: dto.currency,
        message: dto.message,
        stripePaymentIntentId: paymentIntent.id,
        status: DonationStatus.PENDING,
      },
    });

    return { clientSecret: paymentIntent.client_secret, donationId: donation.id };
  }

  async handleWebhook(rawBody: Buffer, signature: string) {
    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(rawBody, signature, this.webhookSecret);
    } catch {
      throw new BadRequestException('Invalid webhook signature');
    }

    switch (event.type) {
      case 'payment_intent.succeeded':
        await this.onPaymentSucceeded(event.data.object as Stripe.PaymentIntent);
        break;
      case 'payment_intent.payment_failed':
        await this.onPaymentFailed(event.data.object as Stripe.PaymentIntent);
        break;
    }

    return { received: true };
  }

  async findByArtist(artistId: string, page: number, limit: number) {
    const [data, total] = await Promise.all([
      this.prisma.donation.findMany({
        where: { artistId, status: DonationStatus.COMPLETED },
        include: { senderUser: { select: { id: true, username: true } } },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: (page - 1) * limit,
      }),
      this.prisma.donation.count({ where: { artistId, status: DonationStatus.COMPLETED } }),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  private async onPaymentSucceeded(intent: Stripe.PaymentIntent) {
    // Only act on a genuine transition so the webhook stays idempotent
    // (Stripe may deliver the same event more than once).
    const { count } = await this.prisma.donation.updateMany({
      where: { stripePaymentIntentId: intent.id, status: { not: DonationStatus.COMPLETED } },
      data: { status: DonationStatus.COMPLETED },
    });
    if (count === 0) return;

    const donation = await this.prisma.donation.findUnique({
      where: { stripePaymentIntentId: intent.id },
      include: {
        senderUser: { select: { email: true, displayName: true, username: true } },
        artist: { select: { stageName: true } },
      },
    });
    if (!donation) return;

    const amount = (donation.amount / 100).toFixed(2);
    await this.notifications.sendEmail({
      to: donation.senderUser.email,
      subject: 'Thank you for your donation',
      html: `<p>Hi ${donation.senderUser.displayName ?? donation.senderUser.username},</p><p>Thank you for your <strong>${amount} ${donation.currency.toUpperCase()}</strong> donation to <strong>${donation.artist.stageName}</strong>. Your support keeps the music playing.</p><p>The mezik team</p>`,
    });
  }

  private async onPaymentFailed(intent: Stripe.PaymentIntent) {
    await this.prisma.donation.updateMany({
      where: { stripePaymentIntentId: intent.id },
      data: { status: DonationStatus.FAILED },
    });
  }
}
