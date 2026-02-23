import { Module } from '@nestjs/common';
import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { TRANSCRIPTION_QUEUE, SUMMARIZATION_QUEUE } from '@mediadigest/shared';

@Module({
  imports: [
    BullBoardModule.forFeature({
      name: TRANSCRIPTION_QUEUE,
      adapter: BullMQAdapter,
    }),
    BullBoardModule.forFeature({
      name: SUMMARIZATION_QUEUE,
      adapter: BullMQAdapter,
    }),
  ],
})
export class QueueBoardModule {}
