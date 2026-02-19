## ADDED Requirements

### Requirement: Summarization stage in processing pipeline
The `ProcessingService.processMedia()` method SHALL execute a summarization stage after transcription completes and before marking the media as COMPLETED. The status transitions SHALL be: TRANSCRIBING → (save transcription) → SUMMARIZING → (save summary) → COMPLETED.

#### Scenario: Successful full pipeline
- **WHEN** `processMedia()` is called for a media in PENDING status with a valid storage path
- **THEN** the system transitions through TRANSCRIBING → SUMMARIZING → COMPLETED
- **AND** creates a Transcription record with the transcription result
- **AND** creates a Summary record with the summarization result including `provider`, `promptVersion`, `type`, `actionItems`, and `keyPoints`

#### Scenario: Transcription succeeds but summarization fails
- **WHEN** `processMedia()` completes transcription successfully but summarization throws an error
- **THEN** the Transcription record SHALL already be persisted (not rolled back)
- **AND** the media status SHALL be set to FAILED with the error message from the summarization failure

#### Scenario: Summary record data mapping
- **WHEN** the summarization step completes successfully
- **THEN** the system creates a `Summary` record with:
  - `mediaId` set to the current media ID
  - `text` from `SummarizationResult.text`
  - `type` set to `"general"` (default for MVP)
  - `actionItems` from `SummarizationResult.actionItems` (stored as JSON)
  - `keyPoints` from `SummarizationResult.keyPoints` (stored as JSON)
  - `provider` from `SummarizationResult.provider`
  - `promptVersion` from `SummarizationResult.promptVersion`
