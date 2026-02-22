import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { SharedEnvironmentVariables, createValidator } from '@mediadigest/shared';

export class WorkerEnvironmentVariables extends SharedEnvironmentVariables {
  @IsString()
  @IsNotEmpty()
  OPENAI_API_KEY!: string;

  @IsString()
  @IsNotEmpty()
  ANTHROPIC_API_KEY!: string;

  @IsOptional()
  @IsString()
  OPENAI_TRANSCRIPTION_MODEL: string = 'whisper-1';

  @IsOptional()
  @IsString()
  ANTHROPIC_MODEL: string = 'claude-haiku-4-5-20251001';
}

export const validate = createValidator(WorkerEnvironmentVariables);
