import * as fs from 'fs/promises';
import { AudioChunkerService } from './audio-chunker.service';

const mockFfprobe = jest.fn();
const mockRun = jest.fn();
const mockFfmpeg = jest.fn();

jest.mock('fluent-ffmpeg', () => {
  const ffmpegFn = (...args: unknown[]) => mockFfmpeg(...args);
  ffmpegFn.ffprobe = (...args: unknown[]) => mockFfprobe(...args);
  return ffmpegFn;
});

jest.mock('fs/promises', () => ({
  unlink: jest.fn(),
}));

describe('AudioChunkerService', () => {
  let service: AudioChunkerService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AudioChunkerService();

    // Default ffmpeg chain mock
    const ffmpegChain = {
      setStartTime: jest.fn().mockReturnThis(),
      setDuration: jest.fn().mockReturnThis(),
      noVideo: jest.fn().mockReturnThis(),
      audioCodec: jest.fn().mockReturnThis(),
      output: jest.fn().mockReturnThis(),
      on: jest.fn().mockImplementation(function (this: typeof ffmpegChain, event: string, cb: () => void) {
        if (event === 'end') {
          mockRun.mockImplementation(() => cb());
        }
        return this;
      }),
      run: mockRun,
    };
    mockFfmpeg.mockReturnValue(ffmpegChain);
  });

  describe('calculateChunkDuration', () => {
    it('should calculate chunk duration from bitrate and max bytes', () => {
      // 128 kbps, 25 MB max
      const bitrate = 128_000;
      const maxBytes = 25 * 1024 * 1024;

      const duration = service.calculateChunkDuration(bitrate, maxBytes);

      // (25*1024*1024*8 / 128000) * 0.8 = ~1310.72 seconds
      const expected = ((maxBytes * 8) / bitrate) * 0.8;
      expect(duration).toBeCloseTo(expected);
    });

    it('should produce shorter chunks for higher bitrates', () => {
      const maxBytes = 25 * 1024 * 1024;
      const lowBitrate = service.calculateChunkDuration(128_000, maxBytes);
      const highBitrate = service.calculateChunkDuration(320_000, maxBytes);

      expect(highBitrate).toBeLessThan(lowBitrate);
    });
  });

  describe('split', () => {
    it('should probe file and create correct number of chunks', async () => {
      mockFfprobe.mockImplementation(
        (_path: string, cb: (err: null, data: object) => void) => {
          cb(null, {
            format: { duration: 120, bit_rate: 128_000 },
          });
        },
      );

      const chunks = await service.split(
        '/tmp/test.mp3',
        25 * 1024 * 1024,
        'audio/mpeg',
      );

      // With 128kbps and 25MB max, chunk duration is ~1310s, so 120s fits in 1 chunk
      expect(chunks).toHaveLength(1);
      expect(chunks[0].startTime).toBe(0);
      expect(chunks[0].duration).toBe(120);
      expect(chunks[0].path).toMatch(/\.ogg$/);
    });

    it('should create multiple chunks for long files', async () => {
      mockFfprobe.mockImplementation(
        (_path: string, cb: (err: null, data: object) => void) => {
          cb(null, {
            format: { duration: 600, bit_rate: 1_000_000 },
          });
        },
      );

      const chunks = await service.split(
        '/tmp/large.mp4',
        25 * 1024 * 1024,
        'video/mp4',
      );

      // chunk duration = (25*1024*1024*8 / 1_000_000) * 0.8 ≈ 167.77s
      // numChunks = ceil(600 / 167.77) = 4
      expect(chunks).toHaveLength(4);
      expect(chunks[0].startTime).toBe(0);
      expect(chunks[1].startTime).toBeCloseTo(167.77, 0);
      expect(chunks.every((c) => c.path.endsWith('.ogg'))).toBe(true);
    });

    it('should reject when ffprobe fails', async () => {
      mockFfprobe.mockImplementation(
        (_path: string, cb: (err: Error) => void) => {
          cb(new Error('No such file'));
        },
      );

      await expect(
        service.split('/tmp/bad.mp3', 25 * 1024 * 1024, 'audio/mpeg'),
      ).rejects.toThrow('ffprobe failed');
    });

    it('should reject when duration or bitrate is missing', async () => {
      mockFfprobe.mockImplementation(
        (_path: string, cb: (err: null, data: object) => void) => {
          cb(null, { format: {} });
        },
      );

      await expect(
        service.split('/tmp/test.mp3', 25 * 1024 * 1024, 'audio/mpeg'),
      ).rejects.toThrow('Could not determine duration or bitrate');
    });
  });

  describe('cleanup', () => {
    it('should delete all chunk files', async () => {
      (fs.unlink as jest.Mock).mockResolvedValue(undefined);

      const chunks = [
        { path: '/tmp/chunk-0.ogg', startTime: 0, duration: 10 },
        { path: '/tmp/chunk-1.ogg', startTime: 10, duration: 10 },
      ];

      await service.cleanup(chunks);

      expect(fs.unlink).toHaveBeenCalledTimes(2);
      expect(fs.unlink).toHaveBeenCalledWith('/tmp/chunk-0.ogg');
      expect(fs.unlink).toHaveBeenCalledWith('/tmp/chunk-1.ogg');
    });

    it('should ignore ENOENT errors', async () => {
      const enoent = Object.assign(new Error('not found'), { code: 'ENOENT' });
      (fs.unlink as jest.Mock).mockRejectedValue(enoent);

      const chunks = [{ path: '/tmp/gone.ogg', startTime: 0, duration: 10 }];

      await expect(service.cleanup(chunks)).resolves.toBeUndefined();
    });
  });
});
