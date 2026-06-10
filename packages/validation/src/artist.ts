import { z } from 'zod';

export const CreateArtistSchema = z.object({
  stageName: z.string().min(1).max(100),
  bio: z.string().max(2000).optional(),
});
export type CreateArtistInput = z.infer<typeof CreateArtistSchema>;

export const UpdateArtistSchema = CreateArtistSchema.partial();
export type UpdateArtistInput = z.infer<typeof UpdateArtistSchema>;
