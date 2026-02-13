import { BadRequestException, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  APIConnectionError,
  APIError,
  AuthenticationError,
  RateLimitError,
} from 'openai';
import { OpenAiProvider } from './openai.provider';

// Mock the openai module
const mockCreate = jest.fn();
const mockToFile = jest.fn();

jest.mock('openai', () => {
  const actual = jest.requireActual('openai');
  const MockOpenAI = jest.fn().mockImplementation(() => ({
    audio: { transcriptions: { create: mockCreate } },
  }));
  return {
    ...actual,
    __esModule: true,
    default: MockOpenAI,
    toFile: (...args: unknown[]) => mockToFile(...args),
  };
});

function createConfigService(
  apiKey?: string,
  transcriptionModel = 'whisper-1',
): ConfigService {
  return {
    get: jest.fn().mockImplementation((key: string) => {
      if (key === 'openai.apiKey') return apiKey;
      if (key === 'openai.transcriptionModel') return transcriptionModel;
      return undefined;
    }),
  } as unknown as ConfigService;
}

describe('OpenAiProvider', () => {
  let provider: OpenAiProvider;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
    mockToFile.mockResolvedValue({ name: 'audio.mp3' });
    provider = new OpenAiProvider(createConfigService('sk-test-key'));
  });

  describe('constructor', () => {
    it('should throw if OPENAI_API_KEY is not configured', () => {
      expect(() => new OpenAiProvider(createConfigService())).toThrow();
    });

    it('should succeed with a valid API key', () => {
      expect(
        () => new OpenAiProvider(createConfigService('sk-test-key')),
      ).not.toThrow();
    });
  });

  describe('transcribe', () => {
    const validBuffer = Buffer.from('audio-data');
    const validMimeType = 'audio/mpeg';

    it('should transcribe audio and return mapped result', async () => {
      mockCreate.mockResolvedValue({
        text: 'Hello world',
        language: 'en',
        duration: 5.5,
        segments: [
          {
            id: 0,
            seek: 0,
            start: 0,
            end: 2.5,
            text: 'Hello',
            tokens: [1, 2],
            temperature: 0,
            avg_logprob: -0.3,
            compression_ratio: 1.1,
            no_speech_prob: 0.01,
          },
          {
            id: 1,
            seek: 0,
            start: 2.5,
            end: 5.5,
            text: ' world',
            tokens: [3, 4],
            temperature: 0,
            avg_logprob: -0.2,
            compression_ratio: 1.0,
            no_speech_prob: 0.02,
          },
        ],
      });

      const result = await provider.transcribe(validBuffer, validMimeType);

      expect(result).toEqual({
        text: 'Hello world',
        language: 'en',
        duration: 5.5,
        segments: [
          { start: 0, end: 2.5, text: 'Hello' },
          { start: 2.5, end: 5.5, text: ' world' },
        ],
      });

      expect(mockToFile).toHaveBeenCalledWith(validBuffer, 'audio.mp3');
      expect(mockCreate).toHaveBeenCalledWith({
        file: { name: 'audio.mp3' },
        model: 'whisper-1',
        response_format: 'verbose_json',
      });
    });

    it('should return result without segments when response has no segments', async () => {
      mockCreate.mockResolvedValue({
        text: 'Hello world',
        language: 'en',
        duration: 5.5,
      });

      const result = await provider.transcribe(validBuffer, validMimeType);

      expect(result).toEqual({
        text: 'Hello world',
        language: 'en',
        duration: 5.5,
      });
      expect(result.segments).toBeUndefined();
    });

    it('should throw BadRequestException for unsupported MIME type', async () => {
      await expect(
        provider.transcribe(validBuffer, 'video/mp4'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw InternalServerErrorException when model is unsupported', async () => {
      const unknownModelProvider = new OpenAiProvider(
        createConfigService('sk-test-key', 'unknown-model'),
      );

      await expect(
        unknownModelProvider.transcribe(validBuffer, validMimeType),
      ).rejects.toThrow(InternalServerErrorException);
    });

    it('should throw BadRequestException when file exceeds 25 MB', async () => {
      const largeBuffer = Buffer.alloc(25 * 1024 * 1024 + 1);

      await expect(
        provider.transcribe(largeBuffer, validMimeType),
      ).rejects.toThrow(BadRequestException);
    });

    it('should use correct extension for each MIME type', async () => {
      mockCreate.mockResolvedValue({ text: 'test', language: 'en', duration: 1 });

      const mimeExtMap = [
        ['audio/mpeg', 'mp3'],
        ['audio/wav', 'wav'],
        ['audio/ogg', 'ogg'],
        ['audio/mp4', 'm4a'],
      ];

      for (const [mime, ext] of mimeExtMap) {
        mockToFile.mockClear();
        await provider.transcribe(validBuffer, mime);
        expect(mockToFile).toHaveBeenCalledWith(validBuffer, `audio.${ext}`);
      }
    });
  });

  describe('API error handling', () => {
    const validBuffer = Buffer.from('audio-data');
    const validMimeType = 'audio/mpeg';

    it('should throw InternalServerErrorException on AuthenticationError', async () => {
      mockCreate.mockRejectedValue(
        new AuthenticationError(401, undefined, 'Unauthorized', new Headers()),
      );

      await expect(
        provider.transcribe(validBuffer, validMimeType),
      ).rejects.toThrow(InternalServerErrorException);
    });

    it('should throw InternalServerErrorException on RateLimitError', async () => {
      mockCreate.mockRejectedValue(
        new RateLimitError(429, undefined, 'Rate limited', new Headers()),
      );

      await expect(
        provider.transcribe(validBuffer, validMimeType),
      ).rejects.toThrow(InternalServerErrorException);
    });

    it('should throw InternalServerErrorException on APIConnectionError', async () => {
      mockCreate.mockRejectedValue(
        new APIConnectionError({ cause: new Error('Connection failed') }),
      );

      await expect(
        provider.transcribe(validBuffer, validMimeType),
      ).rejects.toThrow(InternalServerErrorException);
    });

    it('should throw InternalServerErrorException on generic APIError', async () => {
      mockCreate.mockRejectedValue(
        new APIError(500, undefined, 'Server error', new Headers()),
      );

      await expect(
        provider.transcribe(validBuffer, validMimeType),
      ).rejects.toThrow(InternalServerErrorException);
    });

    it('should throw InternalServerErrorException on unexpected errors', async () => {
      mockCreate.mockRejectedValue(new Error('Something unexpected'));

      await expect(
        provider.transcribe(validBuffer, validMimeType),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('supportedFormats', () => {
    it('should return supported MIME types', () => {
      expect(provider.supportedFormats()).toEqual([
        'audio/mpeg',
        'audio/wav',
        'audio/ogg',
        'audio/mp4',
      ]);
    });
  });
});
