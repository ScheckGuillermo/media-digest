import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import {
  configuration as sharedConfiguration,
  PrismaModule,
  QueueModule,
  StorageModule,
} from '@mediadigest/shared';
import { TranscriptionModule } from './transcription/transcription.module';
import { SummarizationModule } from './summarization/summarization.module';
import workerConfiguration from './config/configuration';
import { validate } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [sharedConfiguration, workerConfiguration],
      validate,
    }),
    PrismaModule,
    QueueModule,
    StorageModule,
    TranscriptionModule,
    SummarizationModule,
  ],
})
export class WorkerModule {}
