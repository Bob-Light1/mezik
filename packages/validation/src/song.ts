import { z } from 'zod';

export const CreateSongSchema = z.object({
  title: z.string().min(1).max(200),
  artistId: z.string().uuid(),
  genreId: z.string().uuid(),
  albumId: z.string().uuid().optional(),
  themeIds: z.array(z.string().uuid()).max(10).optional(),
  bpm: z.number().int().positive().max(300).optional(),
  isPublished: z.boolean().default(false),
});
export type CreateSongInput = z.infer<typeof CreateSongSchema>;

export const UpdateSongSchema = CreateSongSchema.partial();
export type UpdateSongInput = z.infer<typeof UpdateSongSchema>;

export const QuerySongsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  artistId: z.string().uuid().optional(),
  genreId: z.string().uuid().optional(),
  isPublished: z.coerce.boolean().optional(),
});
export type QuerySongsInput = z.infer<typeof QuerySongsSchema>;
