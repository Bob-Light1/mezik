import {
  CreateArtistSchema,
  CreateArtistInput,
  UpdateArtistSchema,
  UpdateArtistInput,
} from '@mezik/validation';

export { CreateArtistSchema, UpdateArtistSchema };

export interface CreateArtistDto extends CreateArtistInput {}
export class CreateArtistDto {
  static schema = CreateArtistSchema;
}

export interface UpdateArtistDto extends UpdateArtistInput {}
export class UpdateArtistDto {
  static schema = UpdateArtistSchema;
}
