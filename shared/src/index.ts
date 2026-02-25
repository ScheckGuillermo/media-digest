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

// Queue
export { QueueModule } from './queue/queue.module';
export {
  TRANSCRIPTION_QUEUE,
  SUMMARIZATION_QUEUE,
  TRANSCRIBE_JOB,
  SUMMARIZE_JOB,
} from './queue/queue.constants';
export type {
  TranscribeJobData,
  SummarizeJobData,
} from './queue/queue.constants';

// Testing utilities
export * from './testing';
