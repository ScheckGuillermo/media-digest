import { BadRequestException } from '@nestjs/common';
import { FormatValidationPipe } from './format-validation.pipe';

describe('FormatValidationPipe', () => {
  const pipe = new FormatValidationPipe();

  it('should pass through "md"', () => {
    expect(pipe.transform('md')).toBe('md');
  });

  it('should default to "md" when value is empty', () => {
    expect(pipe.transform('')).toBe('md');
  });

  it('should throw BadRequestException for unsupported format', () => {
    expect(() => pipe.transform('pdf')).toThrow(BadRequestException);
  });

  it('should include the unsupported format in the error message', () => {
    expect(() => pipe.transform('docx')).toThrow(
      "Unsupported export format: 'docx'",
    );
  });
});
