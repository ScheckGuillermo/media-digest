## Why

The transcription pipeline (OpenAI Whisper) produces raw text that is often long and unstructured. Summarization is what turns MediaDigest from a transcription tool into a productivity tool — extracting concise summaries, action items, and key points. This is also the second AI integration, which directly demonstrates the provider pattern's value: same architecture, different API, clean swap.

## What Changes

- Implement `ClaudeProvider.summarize()` using the Anthropic SDK with `tool_use` for structured JSON output
- Add `ANTHROPIC_CLIENT` injection token and client factory in `SummarizationModule` (mirroring `OPENAI_CLIENT` pattern)
- Add `ClaudeConfig` service for model and API key configuration
- Add `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL` to environment configuration and validation
- Create summarization prompt with type-based variants (general, meeting, lecture, podcast)
- **BREAKING**: Add `provider` and `promptVersion?` fields to `SummarizationResult` interface (aligns it with `TranscriptionResult` and the Prisma `Summary` model)
- Extend `ProcessingService.processMedia()` to call summarization after transcription (TRANSCRIBING → SUMMARIZING → COMPLETED)
- Add error handling in `ClaudeProvider` mirroring `OpenAiProvider.handleApiError()` pattern
- Reorganize `claude.provider.ts` into `providers/claude/` subdirectory (mirroring `providers/openai/` structure)

## Non-goals

- Prompt engineering optimization — MVP prompt is sufficient, refinement comes later
- Multiple prompt files per type — single prompt with inline type variants for now
- Chunking or context window management — transcription text fits within Claude's context
- Async queue processing — stays synchronous for MVP (BullMQ is a separate future change)
- Web UI changes — no frontend work in this change

## Capabilities

### New Capabilities

- `claude-summarization`: Anthropic Claude integration for text summarization, including SDK client setup, provider implementation with tool_use structured output, prompt design with content-type variants, and error handling

### Modified Capabilities

- `processing-pipeline`: Add summarization stage between transcription and completion (TRANSCRIBING → save transcript → SUMMARIZING → summarize → save summary → COMPLETED)

## Impact

- **Dependencies**: Adds `@anthropic-ai/sdk` npm package
- **Environment**: Requires `ANTHROPIC_API_KEY` (required) and `ANTHROPIC_MODEL` (optional, defaults to haiku)
- **Config files**: `configuration.ts`, `env.validation.ts`, `.env.example`
- **Modules**: `SummarizationModule` (client factory, config provider), `ProcessingService` (pipeline extension)
- **Interfaces**: `SummarizationResult` gains `provider` + `promptVersion?` fields — any future provider implementations must return these
- **File structure**: `claude.provider.ts` moves from `providers/` to `providers/claude/` subdirectory
