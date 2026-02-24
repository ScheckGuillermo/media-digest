import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import { StorageProvider, STORAGE_PATH } from './storage-provider.interface';

@Injectable()
export class LocalStorageProvider implements StorageProvider {
  constructor(
    @Inject(STORAGE_PATH) private readonly basePath: string,
  ) {}

  async upload(file: Buffer, filename: string): Promise<string> {
    await fs.mkdir(this.basePath, { recursive: true });

    const ext = path.extname(filename);
    const uniqueFilename = `${randomUUID()}${ext}`;
    const fullPath = path.join(this.basePath, uniqueFilename);

    await fs.writeFile(fullPath, file);

    return uniqueFilename;
  }

  async download(relativePath: string): Promise<Buffer> {
    this.validatePath(relativePath);
    const fullPath = path.join(this.basePath, relativePath);

    try {
      return await fs.readFile(fullPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new NotFoundException(`File not found: ${relativePath}`);
      }
      throw error;
    }
  }

  async delete(relativePath: string): Promise<void> {
    this.validatePath(relativePath);
    const fullPath = path.join(this.basePath, relativePath);

    try {
      await fs.unlink(fullPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new NotFoundException(`File not found: ${relativePath}`);
      }
      throw error;
    }
  }

  getFilePath(relativePath: string): string {
    this.validatePath(relativePath);
    return path.join(this.basePath, relativePath);
  }

  private validatePath(relativePath: string): void {
    if (path.isAbsolute(relativePath)) {
      throw new Error('Absolute paths are not allowed');
    }
    if (relativePath.includes('..')) {
      throw new Error('Path traversal is not allowed');
    }
  }
}
