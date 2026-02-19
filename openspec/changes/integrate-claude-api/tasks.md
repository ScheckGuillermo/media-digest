## 1. Environment & Configuration

- [x] 1.1 Install `@anthropic-ai/sdk` npm package
- [x] 1.2 Add `ANTHROPIC_API_KEY` (required) and `ANTHROPIC_MODEL` (optional, default `claude-haiku-4-5-20251001`) to `src/config/configuration.ts` under an `anthropic` key
- [x] 1.3 Add `ANTHROPIC_API_KEY` validation to `src/config/env.validation.ts` (required string, not empty) and `ANTHROPIC_MODEL` (optional string)
- [x] 1.4 Add `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL` to `.env.example`
- [x] 1.5 Update `src/config/configuration.spec.ts` and `src/config/env.validation.spec.ts` to cover the new Anthropic env vars

## 2. Interface Update

- [x] 2.1 Add `provider: string` and `promptVersion?: string` to `SummarizationResult` in `src/summarization/providers/summarization-provider.interface.ts`

## 3. File Reorganization

- [x] 3.1 Move `src/summarization/providers/claude.provider.ts` to `src/summarization/providers/claude/claude.provider.ts` and update imports in `summarization.module.ts`

## 4. Claude Provider Infrastructure

- [x] 4.1 Create `src/summarization/providers/claude/utils.ts` with `ANTHROPIC_CLIENT` symbol token and `SUMMARY_TOOL` constant (tool_use schema for `save_summary`)
- [x] 4.2 Create `src/summarization/providers/claude/claude.config.ts` — injectable service wrapping `ConfigService` with `get model()` and `get apiKey()` getters
- [x] 4.3 Update `src/summarization/summarization.module.ts` to register `ANTHROPIC_CLIENT` factory provider (creates `Anthropic` client using `ClaudeConfig.apiKey`), register `ClaudeConfig`, and update `ClaudeProvider` import path

## 5. Prompt Design

- [x] 5.1 Create `src/summarization/prompts/summarization.prompt.ts` with `buildSystemPrompt(type, maxLength?)` function — base instructions + type-specific sections (general, meeting, lecture, podcast) + optional maxLength instruction. Export a `PROMPT_VERSION` constant.

## 6. ClaudeProvider Implementation

- [x] 6.1 Implement `ClaudeProvider.summarize()` in `src/summarization/providers/claude/claude.provider.ts` — inject `ANTHROPIC_CLIENT` and `ClaudeConfig`, call `client.messages.create()` with system prompt from `buildSystemPrompt()`, user message with transcription text, `SUMMARY_TOOL` in tools array, `tool_choice: { type: "tool", name: "save_summary" }`, `max_tokens: 4096`, and configured model. Extract tool_use input from response, return as `SummarizationResult` with `provider: "claude"` and `promptVersion`.
- [x] 6.2 Implement `handleApiError()` private method mapping `AuthenticationError`, `RateLimitError`, `APIConnectionError`, `APIError`, and unknown errors to `InternalServerErrorException` with appropriate log messages (mirror `OpenAiProvider.handleApiError()` pattern)

## 7. Pipeline Extension

- [x] 7.1 Extend `ProcessingService.processMedia()` in `src/processing/processing.service.ts` — after saving the transcription, transition to `SUMMARIZING`, call `this.summarization.summarize(result.text, { type: 'general', extractActionItems: true, extractKeyPoints: true })`, save the `Summary` record via Prisma, then transition to `COMPLETED`

## 8. Tests

- [x] 8.1 Create `src/summarization/providers/claude/claude.provider.spec.ts` — test successful summarization (mock Anthropic client returning tool_use block), test each error type mapping in `handleApiError()`, test that provider and promptVersion are returned
- [x] 8.2 Create `src/summarization/prompts/summarization.prompt.spec.ts` — test `buildSystemPrompt()` returns type-specific content for each content type, test maxLength instruction inclusion
- [x] 8.3 Update `src/processing/processing.service.spec.ts` — test full pipeline (transcription + summarization + Summary record creation), test summarization failure after successful transcription (transcription persisted, status FAILED)
- [x] 8.4 Run full test suite (`npm test`) and lint (`npm run lint`) to verify no regressions
