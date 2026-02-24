import { NotFoundException } from '@nestjs/common';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { LocalStorageProvider } from './local.provider';

describe('LocalStorageProvider', () => {
  let provider: LocalStorageProvider;
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'storage-test-'));
    provider = new LocalStorageProvider(tempDir);
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  describe('upload', () => {
    it('should write file and return only the filename', async () => {
      const buffer = Buffer.from('test content');
      const result = await provider.upload(buffer, 'recording.mp3');

      expect(result).not.toContain('/');
      expect(result.endsWith('.mp3')).toBe(true);

      const written = await fs.readFile(path.join(tempDir, result));
      expect(written).toEqual(buffer);
    });

    it('should generate a UUID-based filename with original extension', async () => {
      const result = await provider.upload(Buffer.from('x'), 'file.wav');

      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.wav$/;
      expect(result).toMatch(uuidRegex);
    });

    it('should create the directory if it does not exist', async () => {
      const nested = path.join(tempDir, 'sub', 'dir');
      const nestedProvider = new LocalStorageProvider(nested);

      const result = await nestedProvider.upload(Buffer.from('x'), 'a.mp3');
      const exists = await fs
        .stat(path.join(nested, result))
        .then(() => true)
        .catch(() => false);

      expect(exists).toBe(true);
    });

    it('should handle files without an extension', async () => {
      const result = await provider.upload(Buffer.from('x'), 'README');

      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
      expect(result).toMatch(uuidRegex);
    });
  });

  describe('download', () => {
    it('should return the correct buffer contents', async () => {
      const content = Buffer.from('hello world');
      const filename = 'test-file.txt';
      await fs.writeFile(path.join(tempDir, filename), content);

      const result = await provider.download(filename);

      expect(result).toEqual(content);
    });

    it('should throw NotFoundException for a missing file', async () => {
      await expect(provider.download('nonexistent.txt')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('delete', () => {
    it('should remove the file from disk', async () => {
      const filename = 'to-delete.txt';
      await fs.writeFile(path.join(tempDir, filename), 'data');

      await provider.delete(filename);

      const exists = await fs
        .stat(path.join(tempDir, filename))
        .then(() => true)
        .catch(() => false);
      expect(exists).toBe(false);
    });

    it('should throw NotFoundException for a missing file', async () => {
      await expect(provider.delete('nonexistent.txt')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getFilePath', () => {
    it('should return the absolute path for a valid relative path', () => {
      const result = provider.getFilePath('abc123.mp3');
      expect(result).toBe(path.join(tempDir, 'abc123.mp3'));
    });

    it('should reject paths containing ".."', () => {
      expect(() => provider.getFilePath('../etc/passwd')).toThrow(
        'Path traversal is not allowed',
      );
    });

    it('should reject absolute paths', () => {
      expect(() => provider.getFilePath('/etc/passwd')).toThrow(
        'Absolute paths are not allowed',
      );
    });
  });

  describe('validatePath', () => {
    it('should reject paths containing ".."', async () => {
      await expect(provider.download('../etc/passwd')).rejects.toThrow(
        'Path traversal is not allowed',
      );
    });

    it('should reject absolute paths', async () => {
      await expect(provider.download('/etc/passwd')).rejects.toThrow(
        'Absolute paths are not allowed',
      );
    });

    it('should accept simple filenames', async () => {
      // This will throw NotFoundException (file doesn't exist),
      // NOT a validation error — proving the path was accepted.
      await expect(provider.download('valid-file.txt')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
