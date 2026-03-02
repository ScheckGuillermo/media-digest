import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";


@Injectable()
export class OpenAiConfig {
    constructor(private configService: ConfigService) { }

    get model(): string {
        return this.configService.get<string>('openai.transcriptionModel') || 'whisper-1';
    }

    get apiKey(): string {
        // Validated at startup via env.validation.ts
        return this.configService.get<string>('openai.apiKey')!;
    }
}
