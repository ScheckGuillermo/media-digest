export interface StorageProvider {
  upload(file: Buffer, filename: string): Promise<string>;
  download(path: string): Promise<Buffer>;
  delete(path: string): Promise<void>;
  getFilePath(relativePath: string): string;
  getSignedUrl?(path: string, expiresIn: number): Promise<string>;
}

export const STORAGE_PROVIDER = Symbol('STORAGE_PROVIDER');
export const STORAGE_PATH = Symbol('STORAGE_PATH');
