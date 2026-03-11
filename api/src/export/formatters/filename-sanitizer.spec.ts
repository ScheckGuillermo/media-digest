import { sanitizeFilename } from './filename-sanitizer';

describe('sanitizeFilename', () => {
  it('should return the name unchanged when no special chars', () => {
    expect(sanitizeFilename('recording.mp3')).toBe('recording.mp3');
  });

  it('should strip unsafe characters', () => {
    expect(sanitizeFilename('file<>:"/\\|?*.mp3')).toBe('file.mp3');
  });

  it('should trim whitespace', () => {
    expect(sanitizeFilename('  hello.mp3  ')).toBe('hello.mp3');
  });

  it('should return "export" for empty string', () => {
    expect(sanitizeFilename('')).toBe('export');
  });

  it('should return "export" when all chars are unsafe', () => {
    expect(sanitizeFilename('???')).toBe('export');
  });

  it('should strip control characters', () => {
    expect(sanitizeFilename('file\x00name\x1f.mp3')).toBe('filename.mp3');
  });
});
