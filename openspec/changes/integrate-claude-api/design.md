## Context

The summarization module is scaffolded but stubbed. `ClaudeProvider` throws `NotImplementedException`, `SummarizationService` delegates to the provider, and `ProcessingService` already injects `SummarizationService` but never calls it. The pipeline currently ends at transcription.

The OpenAI transcription integration is the structural reference — it established the patterns for SDK client injection, config services, error handling, and file organization that this integration mirrors.

## Goals / Non-Goals

**Goals:**

- Working Claude summarization that produces structured output (summary text, key points, action items)
- Consistent architecture with the OpenAI integration (same patterns, same structure depth)
- Configurable model selection via environment variable
- Clean pipeline extension: transcription → summarization → completed

**Non-Goals:**

- Prompt optimization or A/B testing
- Streaming responses
- Token counting or cost tracking
- Retry logic (future BullMQ concern)

## Decisions

### 1. Structured output via `tool_use` (not text parsing)

Use Claude's `tool_use` with `tool_choice: { type: "tool", name: "save_summary" }` to force a structured JSON response matching the `SummarizationResult` shape.

**Why over text parsing**: Guaranteed schema compliance — no regex, no JSON.parse on freeform text, no edge cases. The SDK returns typed `tool_use` content blocks that map directly to the interface.

**Why over JSON mode**: `tool_use` with forced tool choice is more explicit about the expected schema. It also works consistently across all Claude models.

**Tool schema:**

```json
{
  "name": "save_summary",
  "description": "Save the structured summary of the transcription",
  "input_schema": {
    "type": "object",
    "properties": {
      "text": { "type": "string", "description": "Concise summary of the transcription" },
      "keyPoints": {
        "type": "array",
        "items": { "type": "string" },
        "description": "Key points extracted from the transcription"
      },
      "actionItems": {
        "type": "array",
        "items": { "type": "string" },
        "description": "Action items identified in the transcription"
      }
    },
    "required": ["text", "keyPoints", "actionItems"]
  }
}
```

### 2. Single prompt with type-based system instructions

One `buildSystemPrompt(type, maxLength?)` function that returns a system prompt string with conditional sections per content type (general, meeting, lecture, podcast).

**Why over separate files**: For MVP, the prompts are short and the variations are small (different emphasis on what to extract). A single function with a switch/map keeps it contained. Refactoring to separate files later is trivial if prompts grow.

**Prompt structure:**

```
[Base instructions: role, output expectations]
[Type-specific block: what to emphasize for this content type]
[Optional: maxLength instruction — "keep your summary under N words"]
```

### 3. `maxLength` as prompt instruction only

`SummarizationOptions.maxLength` maps to a natural language instruction in the prompt ("keep your summary under N words"), not to the API's `max_tokens` parameter. `max_tokens` is set to a fixed reasonable value (4096) to avoid truncation.

**Why**: Semantic length control ("under 200 words") produces better summaries than hard token cutoffs, which can truncate mid-sentence or mid-thought.

### 4. Anthropic client injection via factory (mirroring OpenAI)

```
ANTHROPIC_CLIENT token → factory using ClaudeConfig.apiKey → injected into ClaudeProvider
```

Same pattern as `OPENAI_CLIENT`. The factory lives in `SummarizationModule.providers`, the token in `utils.ts`.

### 5. ClaudeConfig as injectable service

Wraps `ConfigService` access for `anthropic.apiKey` and `anthropic.model`. Validated at startup via `env.validation.ts` (ANTHROPIC_API_KEY required, ANTHROPIC_MODEL optional with haiku default).

### 6. Error handling mirrors OpenAI pattern

`ClaudeProvider.handleApiError()` maps Anthropic SDK errors to NestJS exceptions:

| Anthropic SDK Error | NestJS Exception | Log Message |
|---|---|---|
| `AuthenticationError` | `InternalServerErrorException` | "Anthropic authentication failed — check ANTHROPIC_API_KEY" |
| `RateLimitError` | `InternalServerErrorException` | "Anthropic rate limit exceeded" |
| `APIConnectionError` | `InternalServerErrorException` | "Failed to connect to Anthropic API" |
| `APIError` | `InternalServerErrorException` | "Anthropic API error: {status} — {message}" |
| Unknown | `InternalServerErrorException` | "Unexpected summarization error" |

### 7. SummarizationResult interface update

Add `provider: string` and `promptVersion?: string` to align with `TranscriptionResult` and the Prisma `Summary` model. This is a breaking change for any code implementing `SummarizationProvider`, but only `ClaudeProvider` exists.

### 8. File reorganization

Move `providers/claude.provider.ts` → `providers/claude/claude.provider.ts` and add sibling files:

```
providers/claude/
├── claude.config.ts
├── claude.provider.ts
├── claude.provider.spec.ts
└── utils.ts
```

Mirrors `transcription/providers/openai/` structure exactly.

## Risks / Trade-offs

**[Tool use adds API cost]** → Acceptable for a portfolio project. The structured output reliability is worth the marginal token overhead.

**[Single prompt may not produce optimal results for all content types]** → MVP tradeoff. The type-based variants give enough differentiation. Can refactor to separate prompt files if quality needs improvement.

**[ANTHROPIC_API_KEY is required at startup]** → App won't start without it even if summarization isn't needed yet. Acceptable for now since the project is past the scaffolding phase. Could be made optional later if needed.

**[Synchronous pipeline blocks on Claude API call]** → Known limitation. A long transcription might take several seconds to summarize. Acceptable for MVP; BullMQ migration is planned separately.
