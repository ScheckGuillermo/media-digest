import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { memoryStorage } from 'multer';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { FileValidationPipe } from './pipes/file-validation.pipe';
import { ProcessingModule } from '../processing/processing.module';
import { StorageModule } from '@mediadigest/shared';

@Module({
  imports: [
    ProcessingModule,
    StorageModule,
    MulterModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        storage: memoryStorage(),
        limits: {
          fileSize: config.get<number>('upload.maxFileSize'),
        },
      }),
    }),
  ],
  controllers: [MediaController],
  providers: [MediaService, FileValidationPipe],
  exports: [MediaService],
})
export class MediaModule {}
