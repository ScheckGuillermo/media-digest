import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BullBoardModule } from '@bull-board/nestjs';
import { ExpressAdapter } from '@bull-board/express';
import {
  configuration as sharedConfiguration,
  PrismaModule,
  StorageModule,
  QueueModule,
} from '@mediadigest/shared';
import apiConfiguration from './config/configuration';
import { validate } from './config/env.validation';
import { ProcessingModule } from './processing/processing.module';
import { MediaModule } from './media/media.module';
import { HealthModule } from './health/health.module';
import { QueueBoardModule } from './queue/queue-board.module';
import { ExportModule } from './export/export.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [sharedConfiguration, apiConfiguration],
      validate,
    }),
    BullBoardModule.forRoot({
      route: '/queues',
      adapter: ExpressAdapter,
    }),
    PrismaModule,
    StorageModule,
    ProcessingModule,
    MediaModule,
    HealthModule,
    QueueModule,
    QueueBoardModule,
    ExportModule,
  ],
})
export class AppModule {}
