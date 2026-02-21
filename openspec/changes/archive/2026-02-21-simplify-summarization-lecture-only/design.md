## Context

The summarization module currently supports four content types (general, meeting, lecture, podcast) via a `TYPE_INSTRUCTIONS` map in the prompt builder and a `type` field on `SummarizationOptions`. In practice, `ProcessingService` always passes `type: 'general'` — no other type is ever used. The type system flows through four layers (interface → prompt → provider → pipeline) adding indirection with no runtime value.

The tool is being scoped to lecture/class content. This refactor removes the multi-type abstraction and replaces it with a single, high-quality lecture prompt.

## Goals / Non-Goals

**Goals:**
- Remove the `type` field from `SummarizationOptions` and all code that references it
- Replace the generic prompt with a detailed lecture-optimized prompt
- Align `SUMMARY_TOOL` descriptions with lecture content for consistent structured output
- Bump `PROMPT_VERSION` to `'1.1.0'` for tracking
- Maintain the `Summary.type` DB column as a future extensibility hook

**Non-Goals:**
- Schema migration — the `type` column stays, only the default changes
- Changing the tool-use flow, error handling, or response parsing in `ClaudeProvider`
- Modifying `SummarizationResult` or the provider interface method signature
- Adding new features — this is strictly a simplification

## Decisions

### 1. Single prompt replaces type dispatch

**Decision**: Remove `TYPE_INSTRUCTIONS` map and the `type` parameter from `buildSystemPrompt()`. Replace with a single multi-paragraph lecture prompt embedded directly in the function.

**Rationale**: The map existed for flexibility that was never exercised. A single prompt is easier to read, test, and iterate on. If type selection is needed later, it can be reintroduced from a config file or frontend — the DB column preserves that path.

**Alternatives considered**:
- Keep the map but only with a `lecture` entry — still carries unnecessary indirection for one value
- Move prompt to a separate `.txt` or `.json` file — over-engineering for a single prompt; when there are multiple prompts, file-based management makes sense

### 2. Lecture-specific tool descriptions

**Decision**: Update `SUMMARY_TOOL` field descriptions in `utils.ts` to use lecture-specific language (e.g., "Key concepts, definitions, and learning objectives" instead of "Key points extracted").

**Rationale**: The system prompt and tool schema are two complementary levers for steering Claude's output. Aligning both to lecture content reinforces the behavior. The tool schema tells Claude what shape to produce; making it lecture-aware improves output relevance.

### 3. Hardcode `type: 'lecture'` in ProcessingService, not in the provider

**Decision**: `ClaudeProvider.summarize()` returns `SummarizationResult` without a `type` field (unchanged). `ProcessingService` sets `type: 'lecture'` when writing to the database.

**Rationale**: The provider shouldn't know or care about database columns. The processing layer owns the pipeline orchestration and DB writes — it's the right place to set the type. This also means if a future provider is swapped in, no type logic needs to exist in the provider.

### 4. Schema default change without migration

**Decision**: Change `Summary.type` from `@default("general")` to `@default("lecture")` in the Prisma schema. No migration.

**Rationale**: The code always sets `type` explicitly, so the default is a safety net, not a runtime path. Changing it keeps the schema honest about the current behavior. Prisma won't generate a migration for a default-only change on an existing column since it's always set explicitly in application code. Existing records retain their `'general'` value.

## Risks / Trade-offs

- **Old records say `'general'`, new records say `'lecture'`** — Acceptable. The `promptVersion` field (`'1.0.0'` vs `'1.1.0'`) already distinguishes them. If we need to clean up old data, that's a separate task.
- **Removing type flexibility** — Intentional. The flexibility was unused and the DB column preserves the reintroduction path. Re-adding type selection later is a small change (add field back to options, add prompt variants).
- **Prompt quality is subjective** — The new lecture prompt is the most important deliverable. It should be tested against real lecture transcripts to validate quality. The `PROMPT_VERSION` bump enables A/B comparison.
