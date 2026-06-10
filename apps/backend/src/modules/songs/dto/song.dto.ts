import {
  CreateSongSchema,
  CreateSongInput,
  UpdateSongSchema,
  UpdateSongInput,
  QuerySongsSchema,
  QuerySongsInput,
} from '@mezik/validation';

export { CreateSongSchema, UpdateSongSchema, QuerySongsSchema };

export interface CreateSongDto extends CreateSongInput {}
export class CreateSongDto {
  static schema = CreateSongSchema;
}

export interface UpdateSongDto extends UpdateSongInput {}
export class UpdateSongDto {
  static schema = UpdateSongSchema;
}

export interface QuerySongsDto extends QuerySongsInput {}
export class QuerySongsDto {
  static schema = QuerySongsSchema;
}
