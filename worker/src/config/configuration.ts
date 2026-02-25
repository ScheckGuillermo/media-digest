export default () => ({
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    transcriptionModel: process.env.OPENAI_TRANSCRIPTION_MODEL || 'whisper-1',
  },
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY,
    model: process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5-20251001',
    maxTokens: parseInt(process.env.ANTHROPIC_MAX_TOKENS || '8192', 10),
  },
});
