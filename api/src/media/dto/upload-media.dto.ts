import { IsOptional, IsIn } from 'class-validator';
import {
  SUPPORTED_TRANSCRIPTION_MODELS,
  SUPPORTED_SUMMARIZATION_MODELS,
  TranscriptionModel,
  SummarizationModel,
} from '@mediadigest/shared';

export class UploadMediaDto {
  @IsOptional()
  @IsIn(SUPPORTED_TRANSCRIPTION_MODELS)
  transcriptionModel?: TranscriptionModel;

  @IsOptional()
  @IsIn(SUPPORTED_SUMMARIZATION_MODELS)
  summarizationModel?: SummarizationModel;
}
