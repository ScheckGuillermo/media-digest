import { Module } from '@nestjs/common';
import { QueueModule } from '@mediadigest/shared';
import { ProcessingService } from './processing.service';

@Module({
  imports: [QueueModule],
  providers: [ProcessingService],
  exports: [ProcessingService],
})
export class ProcessingModule {}
