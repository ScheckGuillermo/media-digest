## ADDED Requirements

### Requirement: Summarize transcription text
The system SHALL accept transcription text and return a structured summary containing a summary paragraph, key points, and action items via the Anthropic Claude API using `tool_use` for structured output.

#### Scenario: Successful summarization with default options
- **WHEN** `ClaudeProvider.summarize()` is called with transcription text and no options
- **THEN** the system calls the Anthropic API with the `save_summary` tool and `tool_choice: { type: "tool", name: "save_summary" }`
- **AND** returns a `SummarizationResult` with `text` (non-empty string), `keyPoints` (string array), `actionItems` (string array), `provider` set to `"claude"`, and `promptVersion` set to the current prompt version identifier

#### Scenario: Summarization with content type option
- **WHEN** `ClaudeProvider.summarize()` is called with `options.type` set to `"meeting"`, `"lecture"`, `"podcast"`, or `"general"`
- **THEN** the system prompt includes type-specific instructions that adjust emphasis (e.g., meetings emphasize decisions and action items, lectures emphasize key concepts)
- **AND** the returned summary reflects the content type's focus

#### Scenario: Summarization with maxLength option
- **WHEN** `ClaudeProvider.summarize()` is called with `options.maxLength` set to a number
- **THEN** the system prompt includes a natural language instruction to keep the summary under that word count
- **AND** the API `max_tokens` parameter is NOT affected (remains at fixed value of 4096)

#### Scenario: Summarization with extraction flags disabled
- **WHEN** `ClaudeProvider.summarize()` is called with `options.extractActionItems` set to `false` or `options.extractKeyPoints` set to `false`
- **THEN** the returned `actionItems` or `keyPoints` arrays MAY be empty but SHALL still be present in the result

### Requirement: SummarizationResult includes provider metadata
The `SummarizationResult` interface SHALL include `provider: string` and `promptVersion?: string` fields, aligning with `TranscriptionResult` and the Prisma `Summary` model schema.

#### Scenario: Provider field returned
- **WHEN** `ClaudeProvider.summarize()` returns a result
- **THEN** the `provider` field SHALL be `"claude"`

#### Scenario: Prompt version field returned
- **WHEN** `ClaudeProvider.summarize()` returns a result
- **THEN** the `promptVersion` field SHALL contain the version identifier of the prompt template used

### Requirement: Anthropic client configuration
The system SHALL configure the Anthropic SDK client via `ClaudeConfig`, reading `ANTHROPIC_API_KEY` (required) and `ANTHROPIC_MODEL` (optional, defaults to `claude-haiku-4-5-20251001`) from environment configuration. The client SHALL be injected via the `ANTHROPIC_CLIENT` token using a factory provider.

#### Scenario: Application startup with valid API key
- **WHEN** the application starts with `ANTHROPIC_API_KEY` set in the environment
- **THEN** the Anthropic client is created and injected into `ClaudeProvider`

#### Scenario: Application startup without API key
- **WHEN** the application starts without `ANTHROPIC_API_KEY` in the environment
- **THEN** startup validation SHALL fail with a descriptive error message

#### Scenario: Custom model configuration
- **WHEN** `ANTHROPIC_MODEL` is set in the environment
- **THEN** `ClaudeConfig.model` SHALL return that value
- **AND** API calls SHALL use the configured model

#### Scenario: Default model
- **WHEN** `ANTHROPIC_MODEL` is not set in the environment
- **THEN** `ClaudeConfig.model` SHALL return `claude-haiku-4-5-20251001`

### Requirement: Anthropic API error handling
The system SHALL map Anthropic SDK errors to NestJS HTTP exceptions, logging the error details and returning user-safe error messages. The error handling pattern SHALL mirror `OpenAiProvider.handleApiError()`.

#### Scenario: Authentication error
- **WHEN** the Anthropic API returns an `AuthenticationError`
- **THEN** the system logs "Anthropic authentication failed — check ANTHROPIC_API_KEY"
- **AND** throws `InternalServerErrorException` with message "Summarization service authentication failed"

#### Scenario: Rate limit error
- **WHEN** the Anthropic API returns a `RateLimitError`
- **THEN** the system logs "Anthropic rate limit exceeded"
- **AND** throws `InternalServerErrorException` with message "Summarization service rate limit exceeded"

#### Scenario: Connection error
- **WHEN** the Anthropic API returns an `APIConnectionError`
- **THEN** the system logs "Failed to connect to Anthropic API"
- **AND** throws `InternalServerErrorException` with message "Summarization service connection failed"

#### Scenario: Generic API error
- **WHEN** the Anthropic API returns an `APIError` with a status code and message
- **THEN** the system logs "Anthropic API error: {status} — {message}"
- **AND** throws `InternalServerErrorException` with message "Summarization service error"

#### Scenario: Unexpected error
- **WHEN** an unknown error occurs during summarization
- **THEN** the system logs "Unexpected summarization error" with the error object
- **AND** throws `InternalServerErrorException` with message "Unexpected summarization error"

### Requirement: Prompt design with content-type variants
The system SHALL provide a `buildSystemPrompt(type, maxLength?)` function that generates a system prompt with base instructions and type-specific sections. The prompt SHALL instruct Claude to act as a summarization assistant and vary its emphasis based on content type.

#### Scenario: General type prompt
- **WHEN** `buildSystemPrompt("general")` is called
- **THEN** the returned prompt includes base summarization instructions and general-purpose emphasis on key points and overall meaning

#### Scenario: Meeting type prompt
- **WHEN** `buildSystemPrompt("meeting")` is called
- **THEN** the returned prompt emphasizes decisions made, action items with owners, and follow-ups

#### Scenario: Lecture type prompt
- **WHEN** `buildSystemPrompt("lecture")` is called
- **THEN** the returned prompt emphasizes key concepts, learning objectives, and structural organization

#### Scenario: Podcast type prompt
- **WHEN** `buildSystemPrompt("podcast")` is called
- **THEN** the returned prompt emphasizes discussion highlights, guest perspectives, and notable topics

#### Scenario: Max length instruction
- **WHEN** `buildSystemPrompt(type, 200)` is called with a maxLength
- **THEN** the returned prompt includes an instruction to keep the summary under 200 words
