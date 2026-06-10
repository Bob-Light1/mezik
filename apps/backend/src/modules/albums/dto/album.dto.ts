import { z } from 'zod';

export const CreateAlbumSchema = z.object({
  title: z.string().min(1).max(200),
  artistId: z.string().uuid(),
  releaseYear: z
    .number()
    .int()
    .min(1900)
    .max(new Date().getFullYear() + 1)
    .optional(),
});
export interface CreateAlbumDto extends z.infer<typeof CreateAlbumSchema> {}
export class CreateAlbumDto {
  static schema = CreateAlbumSchema;
}

export const UpdateAlbumSchema = CreateAlbumSchema.partial();
export interface UpdateAlbumDto extends z.infer<typeof UpdateAlbumSchema> {}
export class UpdateAlbumDto {
  static schema = UpdateAlbumSchema;
}
