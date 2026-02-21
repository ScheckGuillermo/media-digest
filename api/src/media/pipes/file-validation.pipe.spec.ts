import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileValidationPipe } from './file-validation.pipe';

describe('FileValidationPipe', () => {
  let pipe: FileValidationPipe;
  const maxFileSize = 1024;
  const allowedMimeTypes = ['audio/mpeg', 'audio/wav'];

  beforeEach(() => {
    const config = {
      get: jest.fn((key: string) => {
        if (key === 'upload.maxFileSize') return maxFileSize;
        if (key === 'upload.allowedMimeTypes') return allowedMimeTypes;
      }),
    } as unknown as ConfigService;

    pipe = new FileValidationPipe(config);
  });

  const createFile = (
    overrides: Partial<Express.Multer.File> = {},
  ): Express.Multer.File =>
    ({
      originalname: 'test.mp3',
      mimetype: 'audio/mpeg',
      size: 512,
      buffer: Buffer.from('test'),
      ...overrides,
    }) as Express.Multer.File;

  it('should return the file when valid', () => {
    const file = createFile();
    expect(pipe.transform(file)).toBe(file);
  });

  it('should throw BadRequestException when file is missing', () => {
    expect(() => pipe.transform(null as never)).toThrow(BadRequestException);
    expect(() => pipe.transform(null as never)).toThrow('File is required');
  });

  it('should throw BadRequestException when file exceeds max size', () => {
    const file = createFile({ size: 2048 });
    expect(() => pipe.transform(file)).toThrow(BadRequestException);
    expect(() => pipe.transform(file)).toThrow(
      `File size 2048 exceeds maximum allowed size of ${maxFileSize} bytes`,
    );
  });

  it('should throw BadRequestException when MIME type is not allowed', () => {
    const file = createFile({ mimetype: 'video/mp4' });
    expect(() => pipe.transform(file)).toThrow(BadRequestException);
    expect(() => pipe.transform(file)).toThrow(
      "MIME type 'video/mp4' is not allowed. Allowed types: audio/mpeg, audio/wav",
    );
  });
});
