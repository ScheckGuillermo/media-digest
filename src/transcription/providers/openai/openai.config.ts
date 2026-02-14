import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { TRANSCRIPTION_MODELS } from "./utils";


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

    get modelCapabilities() {
        const model = this.model;
        const capabilities = TRANSCRIPTION_MODELS[model];
        if (!capabilities) {
            throw new Error(`Unsupported transcription model: ${model}. Supported: ${Object.keys(TRANSCRIPTION_MODELS).join(', ')}`);
        }
        return capabilities;

    }
}
