# CLAUDE.md

> Context document for AI assistants working on this project.

## Purpose & Context

MediaDigest is a **portfolio project** designed to demonstrate experience integrating AI models into real applications. This is NOT a commercial product—it's a showcase piece for Guillermo's CV.

The tool solves a real problem: processing audio/video files locally by transcribing them with OpenAI's Whisper and generating summaries with Anthropic's Claude. The key differentiator is that all processing happens locally via Docker, giving users privacy and control.

## What It Does

1. User uploads audio/video file via REST API
2. System stores file locally with UUID-based naming
3. Event emitter triggers the processing pipeline asynchronously
4. Whisper API transcribes audio → text (with language detection and segments)
5. Claude API summarizes text → structured output with key points and action items
6. User retrieves results via API

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | NestJS 10 |
| Language | TypeScript (strict mode) |
| Database | PostgreSQL 16 |
| ORM | Prisma |
| Container | Docker + Docker Compose |
| Runtime | Node.js 20+ |

## Repository Structure

This is an npm workspaces monorepo:

```
mediadigest/
├── api/                     # NestJS backend (active)
│   ├── src/
│   │   ├── main.ts          # Bootstrap (prefix /api, ValidationPipe, CORS)
│   │   ├── app.module.ts    # Root module
│   │   ├── config/          # Environment configuration + startup validation
│   │   ├── common/          # Filters, interceptors, pipes (FileValidationPipe)
│   │   ├── prisma/          # Prisma client (global module)
│   │   ├── storage/         # LocalStorageProvider (path traversal protection)
│   │   ├── transcription/   # OpenAiProvider (whisper-1, gpt-4o-transcribe)
│   │   ├── summarization/   # ClaudeProvider (tool-use structured output)
│   │   ├── processing/      # Pipeline orchestration + MediaUploadedListener
│   │   ├── media/           # REST API (controller, service, DTOs)
│   │   └── health/          # Health check (DB connectivity, uptime, version)
│   ├── prisma/              # Schema + migrations
│   ├── package.json         # API dependencies and scripts
│   ├── tsconfig.json
│   ├── nest-cli.json
│   ├── .eslintrc.js
│   ├── Dockerfile
│   └── .env.example
├── worker/                  # BullMQ worker (placeholder)
├── frontend/                # React web UI (placeholder)
├── package.json             # npm workspaces root
├── docker-compose.yml       # PostgreSQL + API service
└── openspec/                # Project-wide design documents
```

### Key Design Decisions

1. **Provider Pattern**: Transcription and summarization use interfaces (`TranscriptionProvider`, `SummarizationProvider`) with concrete implementations (`OpenAiProvider`, `ClaudeProvider`). Injection via symbol tokens (`TRANSCRIPTION_PROVIDER`, `SUMMARIZATION_PROVIDER`, `STORAGE_PROVIDER`). This allows swapping implementations without changing business logic.

2. **Local-First**: All processing runs on the user's machine. No cloud storage, no external processing. Docker makes it portable.

3. **Modular Structure**: Each domain (storage, transcription, summarization) is a separate NestJS module with clear boundaries.

4. **Simple Pipeline for MVP**: Synchronous processing (upload → transcribe → summarize). Async queues (Bull/BullMQ) planned for future.

5. **Event-Driven Upload→Processing**: The media controller emits a `media.uploaded` event via `@nestjs/event-emitter`, and `MediaUploadedListener` in `ProcessingModule` triggers the pipeline. This decouples upload from processing — the HTTP response returns immediately. The plan is to replace `EventEmitter` with BullMQ queues when adding retry/concurrency support.

6. **Structured Claude Output**: `ClaudeProvider` forces `tool_choice` to call a `save_summary` tool, guaranteeing structured JSON output (`text`, `keyPoints[]`, `actionItems[]`) instead of free text parsing.

7. **Prompt Versioning**: `PROMPT_VERSION` is stored on every `Summary` record, enabling future prompt migration tracking.

8. **npm Workspaces Monorepo**: The repo uses npm workspaces with `api` as the sole active package. Root `package.json` has convenience scripts that delegate to `-w api`. ESLint and tsconfig are per-package (inside `api/`). The lockfile lives at root.

## Processing Pipeline

```
POST /api/media (multipart file)
  → FileValidationPipe (MIME, size)
  → storageService.upload() → writes UUID-named file to disk
  → mediaService.create() → prisma.media.create({ status: PENDING })
  → eventEmitter.emit('media.uploaded', { mediaId })
  → HTTP response returned to client

MediaUploadedListener (async, decoupled):
  → ProcessingService.processMedia(mediaId)
    ├─ validate: exists, PENDING, has storagePath
    ├─ storage.download(storagePath) → Buffer
    ├─ status → TRANSCRIBING
    ├─ transcription.transcribe(buffer, mimeType)
    ├─ persist Transcription record
    ├─ status → SUMMARIZING
    ├─ summarization.summarize(text, options)
    ├─ persist Summary record
    └─ status → COMPLETED (or FAILED + errorMessage on error)
```

## Database Schema

Three core models with relationships:

- **Media**: Tracks uploaded files, processing status, storage paths, error handling
- **Transcription**: Text output, language detection, duration, segments (for timestamps)
- **Summary**: Generated summary, type (general/meeting/lecture/podcast), action items, key points, prompt version

Status enum: `PENDING → TRANSCRIBING → SUMMARIZING → COMPLETED | FAILED`

Cascade deletes: Deleting a Media record automatically deletes its Transcription and Summary.

## API Endpoints

All endpoints prefixed with `/api`:

| Method | Path | Description |
|--------|------|-------------|
| POST | /api/media | Upload a media file (multipart) |
| GET | /api/media | List media (query: skip, take, status) |
| GET | /api/media/:id | Get media detail with transcription and summary |
| DELETE | /api/media/:id | Delete media, file, and associated data |
| GET | /api/health | Health check (DB, uptime, version) |

## Code Conventions

- **Validation**: DTOs use `class-validator` decorators, enforced by global `ValidationPipe` with `whitelist: true`
- **File Validation**: `FileValidationPipe` checks presence, size, and MIME type before reaching the controller
- **Response Format**: All responses wrapped in `{ data: ... }` via `TransformInterceptor`
- **Error Format**: Standardized via `HttpExceptionFilter` with timestamp and path
- **API Error Handling**: Providers catch SDK-specific errors (`AuthenticationError`, `RateLimitError`, `APIConnectionError`, etc.) and rethrow as NestJS exceptions with descriptive messages
- **Naming**: kebab-case for files, PascalCase for classes, camelCase for methods/variables
- **Tests**: Jest with `*.spec.ts` files alongside source files. All providers, services, controllers, and common utilities have tests.

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| DATABASE_URL | Yes | — | PostgreSQL connection string |
| OPENAI_API_KEY | Yes | — | OpenAI API key (Whisper transcription) |
| ANTHROPIC_API_KEY | Yes | — | Anthropic API key (Claude summarization) |
| PORT | No | 3000 | Server port |
| STORAGE_PATH | No | ./uploads | Local file storage directory |
| MAX_FILE_SIZE | No | 104857600 | Max upload size in bytes (100 MB) |
| ALLOWED_MIME_TYPES | No | audio/mpeg,audio/wav,audio/ogg,audio/mp4,video/mp4,video/webm | Comma-separated allowed MIME types |
| OPENAI_TRANSCRIPTION_MODEL | No | whisper-1 | `whisper-1` or `gpt-4o-transcribe` |
| ANTHROPIC_MODEL | No | claude-haiku-4-5-20251001 | Claude model for summarization |

All required variables are validated at startup via `class-validator`. Missing or empty values prevent the app from starting.

## Current State (v1.0.0)

**MVP complete.** The full backend pipeline is working end-to-end:

- File upload with validation (MIME type, size, path traversal protection)
- Local storage with UUID-based naming
- Whisper transcription (two model options, language detection, segments)
- Claude summarization (structured output via tool-use, prompt versioning)
- Processing pipeline with status transitions and error handling
- Media CRUD with file cleanup on delete
- Health check with DB connectivity, uptime, and version
- Event-driven decoupling between upload and processing
- Startup config validation
- 13 test files covering all providers, services, controllers, and utilities

### What's NOT implemented yet

- Large file support (chunked processing via ffmpeg to handle files exceeding provider limits)
- Web UI
- Async processing queues (BullMQ)
- Runtime model selection
- Content-type aware summarization (mechanism exists, hardcoded to `general`)

## Working on This Project

### Setup
```bash
cp api/.env.example api/.env  # Add API keys
docker-compose up -d db       # Start PostgreSQL
npm install                   # Install all workspace dependencies (from root)
cd api && npx prisma migrate dev && cd ..
npm run dev                   # Start API in watch mode
```

### Useful Commands
```bash
# From repository root (convenience scripts):
npm run build              # Build API
npm run lint               # Lint API
npm test                   # Run API tests
npm run dev                # Start API in dev mode

# From api/ directory (direct):
npm run start:dev          # Start in watch mode
npm run test:cov           # Run tests with coverage
npx prisma studio          # Visual DB browser
npx prisma migrate dev     # Run migrations

# Docker:
docker-compose up          # Run full stack (PostgreSQL + API)
docker-compose up -d db    # Start only PostgreSQL
```

### When Implementing Features

1. Check if there's a GitHub Issue for the task
2. The provider pattern means: implement the interface, register it in the module — don't change the service layer
3. Add error handling that updates `Media.errorMessage` and `Media.status = FAILED`
4. Write tests alongside implementation (see existing `*.spec.ts` files for patterns)
5. Providers catch SDK-specific errors and rethrow as NestJS exceptions (see `OpenAiProvider` and `ClaudeProvider` for the pattern)

## Context for AI Assistants

- **Guillermo works solo** on this project. No complex PR workflows needed.
- **This is a portfolio piece**, so code quality and clean architecture matter more than shipping fast.
- **Keep it simple**: Don't over-engineer. MVP first, enhancements later.
- **Local-first is intentional**: Don't suggest cloud services for storage/processing.
- **Provider pattern is intentional**: New AI providers should implement existing interfaces.
- **Monorepo layout**: All backend code lives under `api/`. Root has workspace config only.

When suggesting changes:
- Respect the existing module structure
- Follow established conventions (see Code Conventions above)
- Prefer small, focused changes over large refactors
- Update this document if making significant architectural decisions
