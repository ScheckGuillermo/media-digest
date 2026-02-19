import { plainToInstance } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsOptional, IsString, validateSync } from 'class-validator';

export class EnvironmentVariables {
  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @IsString()
  @IsNotEmpty()
  OPENAI_API_KEY!: string;

  @IsString()
  @IsNotEmpty()
  ANTHROPIC_API_KEY!: string;

  @IsOptional()
  @IsString()
  ANTHROPIC_MODEL: string = 'claude-haiku-4-5-20251001';

  @IsOptional()
  @IsNumber()
  PORT: number = 3000;

  @IsOptional()
  @IsString()
  OPENAI_TRANSCRIPTION_MODEL: string = 'whisper-1';

  @IsOptional()
  @IsString()
  STORAGE_PATH: string = './uploads';

  @IsOptional()
  @IsNumber()
  MAX_FILE_SIZE: number = 104857600;

  @IsOptional()
  @IsString()
  ALLOWED_MIME_TYPES: string =
    'audio/mpeg,audio/wav,audio/ogg,audio/mp4,video/mp4,video/webm';
}

export function validate(config: Record<string, unknown>) {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validated, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    throw new Error(
      `Environment validation failed:\n${errors.map((e) => Object.values(e.constraints ?? {}).join(', ')).join('\n')}`,
    );
  }

  return validated;
}
