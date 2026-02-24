import { Inject, Injectable } from '@nestjs/common';
import OpenAI, { toFile } from 'openai';
import {
  TranscriptionProvider,
  TranscriptionResult,
} from '../transcription-provider.interface';
import { MIME_TO_EXTENSION, OPENAI_CLIENT } from './utils';
import { OpenAiConfig } from './openai.config';

@Injectable()
export class OpenAiProvider implements TranscriptionProvider {
  constructor(
    @Inject(OPENAI_CLIENT) private readonly client: OpenAI,
    private readonly openAiConfig: OpenAiConfig,
  ) {}

  async transcribe(
    audioBuffer: Buffer,
    mimeType: string,
  ): Promise<TranscriptionResult> {
    if (!this.supportedFormats().includes(mimeType)) {
      throw new Error(
        `Unsupported audio format: ${mimeType}. Supported: ${this.supportedFormats().join(', ')}`,
      );
    }

    const { maxUploadBytes } = this.openAiConfig.modelCapabilities;
    if (audioBuffer.length > maxUploadBytes) {
      throw new Error(
        `File size ${audioBuffer.length} bytes exceeds the upload limit of ${maxUploadBytes} bytes`,
      );
    }

    const extension = MIME_TO_EXTENSION[mimeType];
    const file = await toFile(audioBuffer, `audio.${extension}`);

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
  }

  supportedFormats(): string[] {
    return ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'video/mp4', 'video/webm'];
  }

  maxFileSize(): number {
    return this.openAiConfig.modelCapabilities.maxUploadBytes;
  }
}
