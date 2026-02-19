import { version } from '../../package.json';

export default () => ({
  version,
  port: parseInt(process.env.PORT || '3000', 10),
  database: {
    url: process.env.DATABASE_URL,
  },
  storage: {
    path: process.env.STORAGE_PATH || './uploads',
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    transcriptionModel: process.env.OPENAI_TRANSCRIPTION_MODEL || 'whisper-1',
  },
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY,
    model: process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5-20251001',
  },
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '104857600', 10),
    allowedMimeTypes: (
      process.env.ALLOWED_MIME_TYPES ||
      'audio/mpeg,audio/wav,audio/ogg,audio/mp4,video/mp4,video/webm'
    ).split(','),
  },
});
