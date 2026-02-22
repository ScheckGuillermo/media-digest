import { IsNumber, IsOptional, IsString } from 'class-validator';
import { SharedEnvironmentVariables, createValidator } from '@mediadigest/shared';

export class ApiEnvironmentVariables extends SharedEnvironmentVariables {
  @IsOptional()
  @IsNumber()
  PORT: number = 3000;

  @IsOptional()
  @IsNumber()
  MAX_FILE_SIZE: number = 104857600;

  @IsOptional()
  @IsString()
  ALLOWED_MIME_TYPES: string =
    'audio/mpeg,audio/wav,audio/ogg,audio/mp4,video/mp4,video/webm';
}

export const validate = createValidator(ApiEnvironmentVariables);
