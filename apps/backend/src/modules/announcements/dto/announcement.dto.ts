import { z } from 'zod';

export const CreateAnnouncementSchema = z.object({
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(5000),
  isPublished: z.boolean().default(false),
});
export interface CreateAnnouncementDto extends z.infer<typeof CreateAnnouncementSchema> {}
export class CreateAnnouncementDto {
  static schema = CreateAnnouncementSchema;
}

export const UpdateAnnouncementSchema = CreateAnnouncementSchema.partial();
export interface UpdateAnnouncementDto extends z.infer<typeof UpdateAnnouncementSchema> {}
export class UpdateAnnouncementDto {
  static schema = UpdateAnnouncementSchema;
}
