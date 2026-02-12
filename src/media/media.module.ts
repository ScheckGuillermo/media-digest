import { Module } from '@nestjs/common';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { ProcessingModule } from '../processing/processing.module';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [ProcessingModule, StorageModule],
  controllers: [MediaController],
  providers: [MediaService],
})
export class MediaModule {}
