import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StorageService } from './storage.service';
import { LocalStorageProvider } from './providers/local.provider';
import {
  STORAGE_PATH,
  STORAGE_PROVIDER,
} from './providers/storage-provider.interface';

@Module({
  providers: [
    {
      provide: STORAGE_PATH,
      useFactory: (config: ConfigService) =>
        config.get<string>('storage.path'),
      inject: [ConfigService],
    },
    {
      provide: STORAGE_PROVIDER,
      useClass: LocalStorageProvider,
    },
    StorageService,
  ],
  exports: [StorageService],
})
export class StorageModule {}
