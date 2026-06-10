import { z } from 'zod';

export const CreateDonationSchema = z.object({
  artistId: z.string().uuid(),
  amount: z.number().int().min(100), // amount in cents, minimum $1
  currency: z.string().length(3).default('usd'),
  message: z.string().max(500).optional(),
});
export interface CreateDonationDto extends z.infer<typeof CreateDonationSchema> {}
export class CreateDonationDto {
  static schema = CreateDonationSchema;
}
