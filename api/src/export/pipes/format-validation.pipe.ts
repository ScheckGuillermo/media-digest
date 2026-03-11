import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

const SUPPORTED_FORMATS = ['md'];

@Injectable()
export class FormatValidationPipe implements PipeTransform {
  transform(value: string): string {
    const format = value || 'md';

    if (!SUPPORTED_FORMATS.includes(format)) {
      throw new BadRequestException(
        `Unsupported export format: '${format}'. Supported formats: ${SUPPORTED_FORMATS.join(', ')}`,
      );
    }

    return format;
  }
}
