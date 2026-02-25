import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ClaudeConfig {
  constructor(private configService: ConfigService) {}

  get model(): string {
    return (
      this.configService.get<string>('anthropic.model') ||
      'claude-haiku-4-5-20251001'
    );
  }

  get maxTokens(): number {
    return this.configService.get<number>('anthropic.maxTokens')!;
  }

  get apiKey(): string {
    return this.configService.get<string>('anthropic.apiKey')!;
  }
}
