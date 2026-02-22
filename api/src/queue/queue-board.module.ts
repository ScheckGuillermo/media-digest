import { Module } from '@nestjs/common';
import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { PROCESSING_QUEUE } from '@mediadigest/shared';

@Module({
  imports: [
    BullBoardModule.forFeature({
      name: PROCESSING_QUEUE,
      adapter: BullMQAdapter,
    }),
  ],
})
export class QueueBoardModule {}
