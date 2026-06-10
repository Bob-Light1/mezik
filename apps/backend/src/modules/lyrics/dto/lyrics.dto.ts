import { z } from 'zod';

export const CreateLyricsSchema = z.object({
  songId: z.string().uuid(),
  contentRaw: z.string().min(1),
  lang: z.string().length(2),
  syncedTimestamps: z.array(z.object({ time: z.number(), text: z.string() })).optional(),
});
export interface CreateLyricsDto extends z.infer<typeof CreateLyricsSchema> {}
export class CreateLyricsDto {
  static schema = CreateLyricsSchema;
}

export const UpdateLyricsSchema = CreateLyricsSchema.omit({ songId: true }).partial();
export interface UpdateLyricsDto extends z.infer<typeof UpdateLyricsSchema> {}
export class UpdateLyricsDto {
  static schema = UpdateLyricsSchema;
}

export const TranslateLyricsSchema = z.object({
  targetLang: z.string().length(2),
});
export interface TranslateLyricsDto extends z.infer<typeof TranslateLyricsSchema> {}
export class TranslateLyricsDto {
  static schema = TranslateLyricsSchema;
}
