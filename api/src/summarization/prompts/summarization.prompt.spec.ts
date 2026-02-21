import { buildSystemPrompt, PROMPT_VERSION } from './summarization.prompt';

describe('buildSystemPrompt', () => {
  it('should include base summarization instructions', () => {
    const prompt = buildSystemPrompt();

    expect(prompt).toContain('summarization assistant');
  });

  it('should default to general type when no type provided', () => {
    const prompt = buildSystemPrompt();

    expect(prompt).toContain('overall meaning');
    expect(prompt).toContain('key points');
  });

  it('should include general-specific instructions', () => {
    const prompt = buildSystemPrompt('general');

    expect(prompt).toContain('overall meaning');
    expect(prompt).toContain('main themes');
  });

  it('should include meeting-specific instructions', () => {
    const prompt = buildSystemPrompt('meeting');

    expect(prompt).toContain('decisions');
    expect(prompt).toContain('action items');
    expect(prompt).toContain('follow-up');
  });

  it('should include lecture-specific instructions', () => {
    const prompt = buildSystemPrompt('lecture');

    expect(prompt).toContain('key concepts');
    expect(prompt).toContain('learning objectives');
  });

  it('should include podcast-specific instructions', () => {
    const prompt = buildSystemPrompt('podcast');

    expect(prompt).toContain('discussion highlights');
    expect(prompt).toContain('guest perspectives');
  });

  it('should include maxLength instruction when provided', () => {
    const prompt = buildSystemPrompt('general', 200);

    expect(prompt).toContain('under 200 words');
  });

  it('should not include maxLength instruction when not provided', () => {
    const prompt = buildSystemPrompt('general');

    expect(prompt).not.toContain('under');
    expect(prompt).not.toContain('words');
  });

  it('should export a PROMPT_VERSION constant', () => {
    expect(PROMPT_VERSION).toBeDefined();
    expect(typeof PROMPT_VERSION).toBe('string');
  });
});
