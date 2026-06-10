import { z } from 'zod';

export const CreatePlaylistSchema = z.object({
  name: z.string().min(1).max(100),
  isPublic: z.boolean().default(false),
});
export interface CreatePlaylistDto extends z.infer<typeof CreatePlaylistSchema> {}
export class CreatePlaylistDto {
  static schema = CreatePlaylistSchema;
}

export const UpdatePlaylistSchema = CreatePlaylistSchema.partial();
export interface UpdatePlaylistDto extends z.infer<typeof UpdatePlaylistSchema> {}
export class UpdatePlaylistDto {
  static schema = UpdatePlaylistSchema;
}

export const AddSongSchema = z.object({ songId: z.string().uuid() });
export interface AddSongDto extends z.infer<typeof AddSongSchema> {}
export class AddSongDto {
  static schema = AddSongSchema;
}

export const ReorderPlaylistSchema = z.object({
  orderedSongIds: z.array(z.string().uuid()).min(1),
});
export interface ReorderPlaylistDto extends z.infer<typeof ReorderPlaylistSchema> {}
export class ReorderPlaylistDto {
  static schema = ReorderPlaylistSchema;
}
