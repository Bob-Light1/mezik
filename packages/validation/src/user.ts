import { z } from 'zod';

export const UpdateUserSchema = z.object({
  displayName: z.string().min(2).max(50).optional(),
  locale: z.string().length(2).optional(),
  avatarUrl: z.string().url().optional(),
});
export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;
