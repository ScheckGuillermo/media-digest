import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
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
import { MIME_TO_EXTENSION, TRANSCRIPTION_MODELS } from './utils';

@Injectable()
export class OpenAiProvider implements TranscriptionProvider {
  private readonly logger = new Logger(OpenAiProvider.name);
  private readonly client: OpenAI;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('openai.apiKey');
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is not configured');
    }
    this.client = new OpenAI({ apiKey });
  }

  async transcribe(
    audioBuffer: Buffer,
    mimeType: string,
  ): Promise<TranscriptionResult> {
    if (!this.supportedFormats().includes(mimeType)) {
      throw new BadRequestException(
        `Unsupported audio format: ${mimeType}. Supported: ${this.supportedFormats().join(', ')}`,
      );
    }

    const model = this.configService.get<string>('openai.transcriptionModel');
    const modelCapabilities = model ? TRANSCRIPTION_MODELS[model] : undefined;

    if (!model || !modelCapabilities) {
      throw new InternalServerErrorException(
        `Unsupported or unconfigured transcription model: ${model ?? 'none'}. Supported: ${Object.keys(TRANSCRIPTION_MODELS).join(', ')}`,
      );
    }

    if (audioBuffer.length > modelCapabilities.maxUploadBytes) {
      throw new BadRequestException(
        `File size ${audioBuffer.length} bytes exceeds the OpenAI transcription upload limit of ${modelCapabilities.maxUploadBytes} bytes`,
      );
    }

    const extension = MIME_TO_EXTENSION[mimeType];
    const file = await toFile(audioBuffer, `audio.${extension}`);

    try {
      const response = await this.client.audio.transcriptions.create({
        file,
        model,
        response_format: 'verbose_json',
      });

      const result: TranscriptionResult = {
        text: response.text,
        language: response.language,
        duration: response.duration,
      };

      if (response.segments) {
        result.segments = response.segments.map((s) => ({
          start: s.start,
          end: s.end,
          text: s.text,
        }));
      }

      return result;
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
