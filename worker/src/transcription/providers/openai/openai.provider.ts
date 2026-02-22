import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import OpenAI, {
  APIConnectionError,
  APIError,
  AuthenticationError,
  RateLimitError,
  toFile,
} from 'openai';
import {
  TranscriptionProvider,
  TranscriptionResult,
} from '../transcription-provider.interface';
import { MIME_TO_EXTENSION, OPENAI_CLIENT } from './utils';
import { OpenAiConfig } from './openai.config';

@Injectable()
export class OpenAiProvider implements TranscriptionProvider {
  private readonly logger = new Logger(OpenAiProvider.name);

  constructor(
    @Inject(OPENAI_CLIENT) private readonly client: OpenAI,
    private readonly openAiConfig: OpenAiConfig,
  ) {}

  async transcribe(
    audioBuffer: Buffer,
    mimeType: string,
  ): Promise<TranscriptionResult> {
    if (!this.supportedFormats().includes(mimeType)) {
      throw new BadRequestException(
        `Unsupported audio format: ${mimeType}. Supported: ${this.supportedFormats().join(', ')}`,
      );
    }

    const { maxUploadBytes } = this.openAiConfig.modelCapabilities;
    if (audioBuffer.length > maxUploadBytes) {
      throw new BadRequestException(
        `File size ${audioBuffer.length} bytes exceeds the upload limit of ${maxUploadBytes} bytes`,
      );
    }

    const extension = MIME_TO_EXTENSION[mimeType];
    const file = await toFile(audioBuffer, `audio.${extension}`);

    try {
      if (this.openAiConfig.modelCapabilities.responseFormat === 'verbose_json') {
        const response = await this.client.audio.transcriptions.create({
          file,
          model: this.openAiConfig.model,
          response_format: 'verbose_json',
        });

        return {
          text: response.text,
          provider: 'openAi',
          language: response.language,
          duration: response.duration,
          segments: response.segments?.map((s) => ({
            start: s.start,
            end: s.end,
            text: s.text,
          })),
        };
      }

      // json format — only text available
      const response = await this.client.audio.transcriptions.create({
        file,
        model: this.openAiConfig.model,
        response_format: 'json',
      });

      return { text: response.text, provider: 'openAi' };
    } catch (error) {
      this.handleApiError(error);
    }
  }

  supportedFormats(): string[] {
    return ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4'];
  }

  private handleApiError(error: unknown): never {
    if (error instanceof AuthenticationError) {
      this.logger.error('OpenAI authentication failed — check OPENAI_API_KEY');
      throw new InternalServerErrorException(
        'Transcription service authentication failed',
      );
    }

    if (error instanceof RateLimitError) {
      this.logger.error('OpenAI rate limit exceeded');
      throw new InternalServerErrorException(
        'Transcription service rate limit exceeded',
      );
    }

    if (error instanceof APIConnectionError) {
      this.logger.error('Failed to connect to OpenAI API');
      throw new InternalServerErrorException(
        'Transcription service connection failed',
      );
    }

    if (error instanceof APIError) {
      this.logger.error(`OpenAI API error: ${error.status} — ${error.message}`);
      throw new InternalServerErrorException('Transcription service error');
    }

    this.logger.error('Unexpected transcription error', error);
    throw new InternalServerErrorException('Unexpected transcription error');
  }
}
