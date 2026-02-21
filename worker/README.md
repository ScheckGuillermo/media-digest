# Worker

Coming soon — BullMQ async processing pipeline.

This package will extract the media processing pipeline from `api/` into a standalone worker process, enabling:

- Retry logic for failed transcription/summarization jobs
- Concurrency control for parallel processing
- Job prioritization and scheduling
- Redis-backed job persistence

Currently, processing runs synchronously via `@nestjs/event-emitter` in the API. See `api/src/processing/` for the current implementation.
