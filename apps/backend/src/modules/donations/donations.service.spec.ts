import { NotFoundException, BadRequestException } from '@nestjs/common';
import { DonationStatus } from '@prisma/client';
import { DonationsService } from './donations.service';
import { createPrismaMock, MockPrisma } from '../../test/prisma.mock';

// Stripe is instantiated in the constructor; replace it with a controllable stub.
const mockPaymentIntentsCreate = jest.fn();
const mockConstructEvent = jest.fn();
// `import Stripe from 'stripe'` is a default import, so the mock must expose a
// `default` export that is a constructor.
jest.mock('stripe', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    paymentIntents: { create: mockPaymentIntentsCreate },
    webhooks: { constructEvent: mockConstructEvent },
  })),
}));

describe('DonationsService', () => {
  let service: DonationsService;
  let prisma: MockPrisma;
  let notifications: { sendEmail: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();
    prisma = createPrismaMock();
    notifications = { sendEmail: jest.fn().mockResolvedValue(undefined) };
    const config = { get: jest.fn().mockReturnValue('stripe-secret') };
    service = new DonationsService(prisma, config as never, notifications as never);
  });

  describe('createPaymentIntent', () => {
    const dto = { artistId: 'a1', amount: 500, currency: 'usd', message: 'keep going' };

    it('throws NotFound when the artist does not exist', async () => {
      prisma.artist.findUnique.mockResolvedValue(null);

      await expect(service.createPaymentIntent('u1', dto)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('creates a Stripe intent and a pending donation', async () => {
      prisma.artist.findUnique.mockResolvedValue({ id: 'a1' } as never);
      mockPaymentIntentsCreate.mockResolvedValue({ id: 'pi_1', client_secret: 'cs_1' });
      prisma.donation.create.mockResolvedValue({ id: 'd1' } as never);

      const result = await service.createPaymentIntent('u1', dto);

      expect(mockPaymentIntentsCreate).toHaveBeenCalledWith(
        expect.objectContaining({ amount: 500, currency: 'usd' }),
      );
      expect(prisma.donation.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            stripePaymentIntentId: 'pi_1',
            status: DonationStatus.PENDING,
          }),
        }),
      );
      expect(result).toEqual({ clientSecret: 'cs_1', donationId: 'd1' });
    });
  });

  describe('handleWebhook', () => {
    it('rejects an invalid signature', async () => {
      mockConstructEvent.mockImplementation(() => {
        throw new Error('bad sig');
      });

      await expect(service.handleWebhook(Buffer.from('{}'), 'sig')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('marks a donation completed and emails the sender on success', async () => {
      mockConstructEvent.mockReturnValue({
        type: 'payment_intent.succeeded',
        data: { object: { id: 'pi_1' } },
      });
      prisma.donation.updateMany.mockResolvedValue({ count: 1 } as never);
      prisma.donation.findUnique.mockResolvedValue({
        amount: 500,
        currency: 'usd',
        senderUser: { email: 'a@b.c', displayName: 'Al', username: 'al' },
        artist: { stageName: 'DJ' },
      } as never);

      const result = await service.handleWebhook(Buffer.from('{}'), 'sig');

      expect(notifications.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({ to: 'a@b.c' }),
      );
      expect(result).toEqual({ received: true });
    });

    it('is idempotent: no email when the donation was already completed', async () => {
      mockConstructEvent.mockReturnValue({
        type: 'payment_intent.succeeded',
        data: { object: { id: 'pi_1' } },
      });
      prisma.donation.updateMany.mockResolvedValue({ count: 0 } as never);

      await service.handleWebhook(Buffer.from('{}'), 'sig');

      expect(notifications.sendEmail).not.toHaveBeenCalled();
    });

    it('marks the donation failed on payment_intent.payment_failed', async () => {
      mockConstructEvent.mockReturnValue({
        type: 'payment_intent.payment_failed',
        data: { object: { id: 'pi_1' } },
      });
      prisma.donation.updateMany.mockResolvedValue({ count: 1 } as never);

      await service.handleWebhook(Buffer.from('{}'), 'sig');

      expect(prisma.donation.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ data: { status: DonationStatus.FAILED } }),
      );
    });
  });
});
