import { Module } from '@nestjs/common';
import { ProcessingService } from './processing.service';
import { MediaUploadedListener } from './media-uploaded.listener';
import { TranscriptionModule } from '../transcription/transcription.module';
import { SummarizationModule } from '../summarization/summarization.module';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [TranscriptionModule, SummarizationModule, StorageModule],
  providers: [ProcessingService, MediaUploadedListener],
  exports: [ProcessingService],
})
export class ProcessingModule {}
