import { Injectable, NotImplementedException } from '@nestjs/common';
import { StorageProvider } from './storage-provider.interface';

@Injectable()
export class LocalStorageProvider implements StorageProvider {
  async upload(_file: Buffer, _filename: string): Promise<string> {
    // TODO: implement local file storage
    throw new NotImplementedException('LocalStorageProvider.upload');
  }

  async download(_path: string): Promise<Buffer> {
    // TODO: implement local file download
    throw new NotImplementedException('LocalStorageProvider.download');
  }

  async delete(_path: string): Promise<void> {
    // TODO: implement local file deletion
    throw new NotImplementedException('LocalStorageProvider.delete');
  }
}
