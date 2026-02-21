## 1. Interface and Prompt Layer

- [x] 1.1 Remove `type` field from `SummarizationOptions` in `api/src/summarization/providers/summarization-provider.interface.ts` — keep `maxLength`, `extractActionItems`, `extractKeyPoints`
- [x] 1.2 Replace `TYPE_INSTRUCTIONS` map and type parameter in `api/src/summarization/prompts/summarization.prompt.ts` with a single lecture-focused prompt. `buildSystemPrompt()` takes only an optional `maxLength` parameter. Bump `PROMPT_VERSION` to `'1.1.0'`
- [x] 1.3 Update `SUMMARY_TOOL` descriptions in `api/src/summarization/providers/claude/utils.ts` to use lecture-specific language for `text`, `keyPoints`, and `actionItems` fields

## 2. Provider and Pipeline

- [x] 2.1 Update `ClaudeProvider.summarize()` in `api/src/summarization/providers/claude/claude.provider.ts` — call `buildSystemPrompt(options?.maxLength)` instead of `buildSystemPrompt(options?.type, options?.maxLength)`
- [x] 2.2 Update `ProcessingService.processMedia()` in `api/src/processing/processing.service.ts` — remove `type: 'general'` from `summarize()` call, change DB write from `type: 'general'` to `type: 'lecture'`

## 3. Database Schema

- [x] 3.1 Change `Summary.type` default from `@default("general")` to `@default("lecture")` in `api/prisma/schema.prisma`

## 4. Tests

- [x] 4.1 Update `api/src/summarization/prompts/summarization.prompt.spec.ts` — remove tests for general/meeting/podcast types, update default and maxLength tests for the new lecture prompt signature, verify `PROMPT_VERSION` is `'1.1.0'`
- [x] 4.2 Update `api/src/summarization/providers/claude/claude.provider.spec.ts` — remove `{ type: 'meeting' }` from test cases, verify lecture-specific content appears in the system prompt
- [x] 4.3 Update `api/src/processing/processing.service.spec.ts` — change `summarize()` call assertion from `{ type: 'general', ... }` to `{ extractActionItems: true, extractKeyPoints: true }`, change `summary.create` assertion from `type: 'general'` to `type: 'lecture'`
- [x] 4.4 Run full test suite and confirm all tests pass
