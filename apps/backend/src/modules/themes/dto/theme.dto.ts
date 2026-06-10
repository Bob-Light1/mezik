import { z } from 'zod';

export const CreateThemeSchema = z.object({
  name: z.string().min(1).max(50),
  slug: z
    .string()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9-]+$/),
  emoji: z.string().max(4).optional(),
});
export interface CreateThemeDto extends z.infer<typeof CreateThemeSchema> {}
export class CreateThemeDto {
  static schema = CreateThemeSchema;
}

export const UpdateThemeSchema = CreateThemeSchema.partial();
export interface UpdateThemeDto extends z.infer<typeof UpdateThemeSchema> {}
export class UpdateThemeDto {
  static schema = UpdateThemeSchema;
}
