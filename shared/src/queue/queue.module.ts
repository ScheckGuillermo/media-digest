import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { TRANSCRIPTION_QUEUE, SUMMARIZATION_QUEUE } from './queue.constants';

@Module({
  imports: [
    BullModule.forRootAsync({
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get<string>('redis.host'),
          port: config.get<number>('redis.port'),
        },
      }),
      inject: [ConfigService],
    }),
    BullModule.registerQueue(
      { name: TRANSCRIPTION_QUEUE },
      { name: SUMMARIZATION_QUEUE },
    ),
  ],
  exports: [BullModule],
})
export class QueueModule {}
