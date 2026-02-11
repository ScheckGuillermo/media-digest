import { Module } from '@nestjs/common';
import { ProcessingService } from './processing.service';
import { TranscriptionModule } from '../transcription/transcription.module';
import { SummarizationModule } from '../summarization/summarization.module';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [TranscriptionModule, SummarizationModule, StorageModule],
  providers: [ProcessingService],
  exports: [ProcessingService],
})
export class ProcessingModule {}
