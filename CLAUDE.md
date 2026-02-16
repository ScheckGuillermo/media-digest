# CLAUDE.md

> Context document for AI assistants working on this project.

## Purpose & Context

MediaDigest is a **portfolio project** designed to demonstrate experience integrating AI models into real applications. This is NOT a commercial product—it's a showcase piece for Guillermo's CV.

The tool solves a real problem: processing audio/video files locally by transcribing them with OpenAI's Whisper and generating summaries with Anthropic's Claude. The key differentiator is that all processing happens locally via Docker, giving users privacy and control.

## What It Does

1. User drags audio/video file to web interface
2. System stores file locally
3. Whisper API transcribes audio → text
4. Claude API summarizes text → summary with key points and action items
5. User views results in the UI

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | NestJS 10 |
| Language | TypeScript (strict mode) |
| Database | PostgreSQL 16 |
| ORM | Prisma |
| Container | Docker + Docker Compose |
| Runtime | Node.js 20+ |

## Architecture

```
src/
├── main.ts                  # Bootstrap (prefix /api, ValidationPipe, CORS)
├── app.module.ts            # Root module
├── config/                  # Environment configuration
├── common/                  # Filters, interceptors
├── prisma/                  # Prisma client (global module)
├── storage/                 # File storage (provider pattern)
├── transcription/           # Whisper integration (provider pattern)
├── summarization/           # Claude integration (provider pattern)
├── processing/              # Pipeline orchestration
├── media/                   # REST API (controller, service, DTOs)
└── health/                  # Health check endpoint
```

### Key Design Decisions

1. **Provider Pattern**: Transcription and summarization use interfaces (`TranscriptionProvider`, `SummarizationProvider`) with concrete implementations (`OpenAiProvider`, `ClaudeProvider`). This allows swapping implementations without changing business logic.

2. **Local-First**: All processing runs on the user's machine. No cloud storage, no external processing. Docker makes it portable.

3. **Modular Structure**: Each domain (storage, transcription, summarization) is a separate NestJS module with clear boundaries.

4. **Simple Pipeline for MVP**: Synchronous processing (upload → transcribe → summarize). Async queues (Bull/BullMQ) planned for future.

5. **Event-Driven Upload→Processing**: The media controller emits a `media.uploaded` event via `@nestjs/event-emitter`, and a listener in `ProcessingModule` triggers the pipeline. This decouples upload from processing. The plan is to replace `EventEmitter` with BullMQ queues when adding retry/concurrency support.

## Database Schema

Three core models with relationships:

- **Media**: Tracks uploaded files, processing status, storage paths, error handling
- **Transcription**: Text output, language detection, duration, segments (for timestamps)
- **Summary**: Generated summary, type (general/meeting/lecture/podcast), action items, key points

Status enum: `PENDING → UPLOADING → TRANSCRIBING → SUMMARIZING → COMPLETED | FAILED`

Cascade deletes: Deleting a Media record automatically deletes its Transcription and Summary.

## API Endpoints

All endpoints prefixed with `/api`:

| Method | Path | Description |
|--------|------|-------------|
| POST | /api/media | Upload a media file |
| GET | /api/media | List media (query: skip, take, status) |
| GET | /api/media/:id | Get media detail with transcription and summary |
| DELETE | /api/media/:id | Delete media and associated data |
| GET | /api/health | Health check |

## Code Conventions

- **Validation**: DTOs use `class-validator` decorators, enforced by global `ValidationPipe` with `whitelist: true`
- **Response Format**: All responses wrapped in `{ data: ... }` via `TransformInterceptor`
- **Error Format**: Standardized via `HttpExceptionFilter` with timestamp and path
- **Naming**: kebab-case for files, PascalCase for classes, camelCase for methods/variables
- **Tests**: Jest with `*.spec.ts` files alongside source files

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| DATABASE_URL | — | PostgreSQL connection string |
| STORAGE_PATH | ./uploads | Local file storage directory |
| MAX_FILE_SIZE | 104857600 | Max upload size in bytes (100 MB) |
| ALLOWED_MIME_TYPES | audio/mpeg,... | Comma-separated allowed MIME types |
| PORT | 3000 | Server port |
| OPENAI_API_KEY | — | For Whisper API (to be added) |
| ANTHROPIC_API_KEY | — | For Claude API (to be added) |

## Current State

**Scaffold complete.** All modules, interfaces, DTOs, Prisma schema, and Docker Compose are in place. Services have correct method signatures but contain only stubs (throw `NotImplementedException`).

What's working:
- Project compiles (`npm run build`)
- Tests pass (`npm test`)
- Docker Compose starts PostgreSQL
- API endpoints are routed correctly
- Prisma schema is defined

What's NOT implemented yet:
- Actual file upload/storage
- Claude API integration
- Processing pipeline logic
- Web UI

## Implementation Roadmap

Track progress in GitHub Issues. Rough order:

1. **LocalStorageProvider** - File operations (upload, download, delete)
2. **Multer configuration** - Receive actual file uploads
3. **OpenAiProvider** - OpenAI transcription
4. **ClaudeProvider** - Anthropic summarization
5. **ProcessingService** - Pipeline orchestration
6. **Trigger pipeline** - Connect upload to processing
7. **File cleanup** - Delete files when media is removed
8. **Web UI** - Drag & drop interface
9. **Health check** - Add database connectivity check

## Working on This Project

### Setup
```bash
cp .env.example .env
docker-compose up -d db    # Start PostgreSQL
npm install
npx prisma migrate dev
npm run start:dev
```

### Useful Commands
```bash
npm run build              # Compile TypeScript
npm run lint               # Run ESLint
npm test                   # Run Jest tests
npx prisma studio          # Visual DB browser
docker-compose up          # Run full stack
```

### When Implementing Features

1. Check if there's a GitHub Issue for the task
2. The provider pattern means: implement the interface method, don't change the service
3. Update status transitions in ProcessingService when implementing pipeline
4. Add error handling that updates Media.errorMessage and Media.status = FAILED
5. Write tests alongside implementation (see existing *.spec.ts files for patterns)

## Context for AI Assistants

- **Guillermo works solo** on this project. No complex PR workflows needed.
- **This is a portfolio piece**, so code quality and clean architecture matter more than shipping fast.
- **Keep it simple**: Don't over-engineer. MVP first, enhancements later.
- **Local-first is intentional**: Don't suggest cloud services for storage/processing.
- **Provider pattern is intentional**: New AI providers should implement existing interfaces.

When suggesting changes:
- Respect the existing module structure
- Follow established conventions (see Code Conventions above)
- Prefer small, focused changes over large refactors
- Update this document if making significant architectural decisions
