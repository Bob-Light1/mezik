import { UpdateUserSchema, UpdateUserInput } from '@mezik/validation';

export { UpdateUserSchema };

export interface UpdateUserDto extends UpdateUserInput {}
export class UpdateUserDto {
  static schema = UpdateUserSchema;
}
