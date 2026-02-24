import { Inject, Injectable } from '@nestjs/common';
import {
  StorageProvider,
  STORAGE_PROVIDER,
} from './providers/storage-provider.interface';

@Injectable()
export class StorageService {
  constructor(
    @Inject(STORAGE_PROVIDER)
    private readonly provider: StorageProvider,
  ) {}

  upload(file: Buffer, filename: string): Promise<string> {
    return this.provider.upload(file, filename);
  }

  download(path: string): Promise<Buffer> {
    return this.provider.download(path);
  }

  delete(path: string): Promise<void> {
    return this.provider.delete(path);
  }

  getFilePath(path: string): string {
    return this.provider.getFilePath(path);
  }
}
