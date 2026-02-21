import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class FileValidationPipe implements PipeTransform {
  private readonly maxFileSize: number;
  private readonly allowedMimeTypes: string[];

  constructor(private readonly config: ConfigService) {
    this.maxFileSize = this.config.get<number>('upload.maxFileSize')!;
    this.allowedMimeTypes = this.config.get<string[]>(
      'upload.allowedMimeTypes',
    )!;
  }

  transform(file: Express.Multer.File): Express.Multer.File {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    if (file.size > this.maxFileSize) {
      throw new BadRequestException(
        `File size ${file.size} exceeds maximum allowed size of ${this.maxFileSize} bytes`,
      );
    }

    if (!this.allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `MIME type '${file.mimetype}' is not allowed. Allowed types: ${this.allowedMimeTypes.join(', ')}`,
      );
    }

    return file;
  }
}
