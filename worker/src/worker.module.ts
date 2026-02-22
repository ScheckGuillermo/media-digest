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
import { ProcessingProcessor } from './processing.processor';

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
  providers: [ProcessingProcessor],
})
export class WorkerModule {}
