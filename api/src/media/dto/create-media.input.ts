import {
  TranscriptionModel,
  SummarizationModel,
} from '@mediadigest/shared';

export class CreateMediaInput {
  filename!: string;
  originalName!: string;
  mimeType!: string;
  size!: number;
  storagePath!: string;
  transcriptionModel?: TranscriptionModel;
  summarizationModel?: SummarizationModel;
}
