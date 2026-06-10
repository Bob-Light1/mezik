import { z } from 'zod';

export const CreateEventSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  scheduledAt: z.string().datetime(),
  isPublic: z.boolean().default(true),
});
export interface CreateEventDto extends z.infer<typeof CreateEventSchema> {}
export class CreateEventDto {
  static schema = CreateEventSchema;
}

export const UpdateEventSchema = CreateEventSchema.partial();
export interface UpdateEventDto extends z.infer<typeof UpdateEventSchema> {}
export class UpdateEventDto {
  static schema = UpdateEventSchema;
}

export const AddEventSongSchema = z.object({ songId: z.string().uuid() });
export interface AddEventSongDto extends z.infer<typeof AddEventSongSchema> {}
export class AddEventSongDto {
  static schema = AddEventSongSchema;
}

export const ReorderSetlistSchema = z.object({
  orderedSongIds: z.array(z.string().uuid()).min(1),
});
export interface ReorderSetlistDto extends z.infer<typeof ReorderSetlistSchema> {}
export class ReorderSetlistDto {
  static schema = ReorderSetlistSchema;
}
