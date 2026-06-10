import { z } from 'zod';

export const CreateGenreSchema = z.object({
  name: z.string().min(1).max(50),
  slug: z
    .string()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9-]+$/),
  description: z.string().max(500).optional(),
  coverUrl: z.string().url().optional(),
});
export interface CreateGenreDto extends z.infer<typeof CreateGenreSchema> {}
export class CreateGenreDto {
  static schema = CreateGenreSchema;
}

export const UpdateGenreSchema = CreateGenreSchema.partial();
export interface UpdateGenreDto extends z.infer<typeof UpdateGenreSchema> {}
export class UpdateGenreDto {
  static schema = UpdateGenreSchema;
}
