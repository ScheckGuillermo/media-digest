## Why

MediaDigest supports four summarization types (general, meeting, lecture, podcast) but only ever uses `general`. The type dispatch — an interface field, a prompt map, and plumbing through three layers — adds complexity without value. The tool is being scoped to lecture/class content, where a single well-crafted prompt will produce better results than the current one-line generic instruction.

## What Changes

- **Remove `type` from `SummarizationOptions`** — the interface no longer exposes content-type selection
- **Replace `TYPE_INSTRUCTIONS` map with a single lecture-focused prompt** — richer, multi-paragraph guidance optimized for educational content (key concepts, definitions, learning objectives, examples, assignments)
- **Update `SUMMARY_TOOL` descriptions** to be lecture-specific, reinforcing structured output quality from the tool schema side
- **Bump `PROMPT_VERSION`** from `'1.0.0'` to `'1.1.0'` to track the prompt change
- **Stop passing `type` through `ClaudeProvider`** — `buildSystemPrompt()` no longer accepts a type parameter
- **Simplify `ProcessingService`** — remove `type` from the `summarize()` call, hardcode `type: 'lecture'` in the DB write
- **Update Prisma schema default** from `@default("general")` to `@default("lecture")` on `Summary.type` — no migration needed
- **Update all tests** — remove dead type-related test cases, add assertions for lecture-specific behavior

## Non-goals

- Removing the `Summary.type` column from the database — it stays as a hook for future configurability
- Adding a migration — the schema default change doesn't require one
- Changing the `save_summary` tool-use flow, error handling, or response parsing in `ClaudeProvider`
- Modifying `SummarizationResult` or the `SummarizationProvider` interface method signature

## Capabilities

### New Capabilities
- `lecture-summarization`: Lecture-optimized summarization prompt and tool schema, replacing the generic multi-type system

### Modified Capabilities
<!-- None — no existing specs cover summarization -->

## Impact

- **Summarization module**: Interface, prompt, tool schema, and provider all change
- **Processing module**: Service call and DB write update
- **Database schema**: Default value change (cosmetic, no migration)
- **Tests**: 3 test files updated, net reduction in test cases (4 type-specific tests removed)
- **API contract**: No external API changes — the `type` field was never exposed to REST consumers
