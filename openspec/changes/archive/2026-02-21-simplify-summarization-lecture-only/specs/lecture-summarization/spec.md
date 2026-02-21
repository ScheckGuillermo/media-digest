## ADDED Requirements

### Requirement: Lecture-focused system prompt
The system SHALL use a single lecture-optimized system prompt for all summarization requests. The prompt MUST instruct the model to identify key concepts and definitions, learning objectives, logical structure of the lecture, examples tied to the concepts they illustrate, and any assignments, readings, or due dates mentioned. The prompt SHALL NOT accept a content type parameter.

#### Scenario: Default summarization uses lecture prompt
- **WHEN** `buildSystemPrompt()` is called without arguments
- **THEN** the returned prompt contains lecture-specific instructions covering concepts, definitions, learning objectives, and assignments

#### Scenario: Max length constraint is respected
- **WHEN** `buildSystemPrompt(300)` is called with a maxLength value
- **THEN** the returned prompt includes an instruction to keep the summary under 300 words

### Requirement: Prompt version tracks changes
The `PROMPT_VERSION` constant SHALL be `'1.1.0'` to distinguish summaries generated with the new lecture prompt from those generated with the previous generic prompt (`'1.0.0'`).

#### Scenario: Version is 1.1.0
- **WHEN** `PROMPT_VERSION` is read
- **THEN** its value is `'1.1.0'`

### Requirement: Lecture-specific tool schema
The `SUMMARY_TOOL` definition SHALL use lecture-specific descriptions for its fields: `text` SHALL describe a structured lecture summary, `keyPoints` SHALL describe key concepts and learning objectives, and `actionItems` SHALL describe assignments, readings, and due dates.

#### Scenario: Tool descriptions are lecture-aware
- **WHEN** the `SUMMARY_TOOL` constant is inspected
- **THEN** field descriptions reference lecture-specific content (concepts, learning objectives, assignments) rather than generic summarization language

### Requirement: SummarizationOptions has no type field
The `SummarizationOptions` interface SHALL NOT include a `type` field. It SHALL retain `maxLength`, `extractActionItems`, and `extractKeyPoints` as optional fields.

#### Scenario: Options without type
- **WHEN** a caller passes `{ extractActionItems: true, extractKeyPoints: true }` to `summarize()`
- **THEN** the call succeeds and produces a `SummarizationResult`

#### Scenario: Type field is not accepted
- **WHEN** the `SummarizationOptions` type definition is inspected
- **THEN** no `type` property exists on the interface

### Requirement: Provider uses lecture prompt without type parameter
`ClaudeProvider.summarize()` SHALL call `buildSystemPrompt()` without passing a type argument. It SHALL pass `options?.maxLength` if provided.

#### Scenario: Claude API called with lecture system prompt
- **WHEN** `ClaudeProvider.summarize(text, options)` is called
- **THEN** the Anthropic API receives a system prompt containing lecture-specific instructions

### Requirement: Processing pipeline stores lecture type
`ProcessingService` SHALL call `summarize()` without a `type` option and SHALL store `type: 'lecture'` on the `Summary` database record.

#### Scenario: Summary record has lecture type
- **WHEN** a media file completes processing
- **THEN** the created `Summary` record has `type` set to `'lecture'`

#### Scenario: Summarize call has no type option
- **WHEN** `ProcessingService` calls `summarization.summarize()`
- **THEN** the options object contains `extractActionItems` and `extractKeyPoints` but not `type`

### Requirement: Database schema default is lecture
The `Summary.type` column in the Prisma schema SHALL have a default value of `'lecture'`.

#### Scenario: Schema default
- **WHEN** the Prisma schema for `Summary` is inspected
- **THEN** the `type` field has `@default("lecture")`
