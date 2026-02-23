import { buildSystemPrompt, PROMPT_VERSION } from './summarization.prompt';

describe('buildSystemPrompt', () => {
  it('should include lecture-specific summarization instructions', () => {
    const prompt = buildSystemPrompt();

    expect(prompt).toContain('lecture summarization assistant');
    expect(prompt).toContain('Key concepts and definitions');
    expect(prompt).toContain('Learning objectives');
    expect(prompt).toContain('Logical structure');
    expect(prompt).toContain('Examples and illustrations');
    expect(prompt).toContain('Assignments, readings, and due dates');
    expect(prompt).toContain('Emphasis cues');
    expect(prompt).toContain('same language as the transcription');
  });

  it('should include maxLength instruction when provided', () => {
    const prompt = buildSystemPrompt(200);

    expect(prompt).toContain('under 200 words');
  });

  it('should not include maxLength instruction when not provided', () => {
    const prompt = buildSystemPrompt();

    expect(prompt).not.toMatch(/under \d+ words/);
  });

  it('should export PROMPT_VERSION as 1.2.0', () => {
    expect(PROMPT_VERSION).toBe('1.2.0');
  });
});
