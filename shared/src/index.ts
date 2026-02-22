// Config
export { default as configuration } from './config/configuration';
export {
  SharedEnvironmentVariables,
  createValidator,
  validate,
} from './config/env.validation';

// Prisma
export { PrismaModule } from './prisma/prisma.module';
export { PrismaService } from './prisma/prisma.service';

// Storage
export { StorageModule } from './storage/storage.module';
export { StorageService } from './storage/storage.service';
export {
  StorageProvider,
  STORAGE_PROVIDER,
  STORAGE_PATH,
} from './storage/providers/storage-provider.interface';
export { LocalStorageProvider } from './storage/providers/local.provider';

// Transcription
export { TranscriptionModule } from './transcription/transcription.module';
export { TranscriptionService } from './transcription/transcription.service';
export {
  TranscriptionProvider,
  TranscriptionResult,
  TRANSCRIPTION_PROVIDER,
} from './transcription/providers/transcription-provider.interface';
export { OpenAiProvider } from './transcription/providers/openai/openai.provider';
export { OpenAiConfig } from './transcription/providers/openai/openai.config';
export {
  OPENAI_CLIENT,
  MIME_TO_EXTENSION,
  TRANSCRIPTION_MODELS,
} from './transcription/providers/openai/utils';

// Summarization
export { SummarizationModule } from './summarization/summarization.module';
export { SummarizationService } from './summarization/summarization.service';
export {
  SummarizationProvider,
  SummarizationOptions,
  SummarizationResult,
  SUMMARIZATION_PROVIDER,
} from './summarization/providers/summarization-provider.interface';
export { ClaudeProvider } from './summarization/providers/claude/claude.provider';
export { ClaudeConfig } from './summarization/providers/claude/claude.config';
export {
  ANTHROPIC_CLIENT,
  SUMMARY_TOOL,
} from './summarization/providers/claude/utils';
export {
  buildSystemPrompt,
  PROMPT_VERSION,
} from './summarization/prompts/summarization.prompt';

// Queue
export { QueueModule } from './queue/queue.module';
export {
  PROCESSING_QUEUE,
  TRANSCRIBE_JOB,
  SUMMARIZE_JOB,
} from './queue/queue.constants';
export type {
  TranscribeJobData,
  SummarizeJobData,
} from './queue/queue.constants';
