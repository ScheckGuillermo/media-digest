import { Module } from '@nestjs/common';
import { ProcessingService } from './processing.service';
import { MediaUploadedListener } from './media-uploaded.listener';
import {
  TranscriptionModule,
  SummarizationModule,
  StorageModule,
} from '@mediadigest/shared';

@Module({
  imports: [TranscriptionModule, SummarizationModule, StorageModule],
  providers: [ProcessingService, MediaUploadedListener],
  exports: [ProcessingService],
})
export class ProcessingModule {}
