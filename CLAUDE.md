# CLAUDE.md

> Context document for AI assistants working on this project.

## Purpose & Context

MediaDigest is a **portfolio project** designed to demonstrate experience integrating AI models into real applications. This is NOT a commercial product—it's a showcase piece for Guillermo's CV.

The tool solves a real problem: processing audio/video files locally by transcribing them with OpenAI's Whisper and generating summaries with Anthropic's Claude. The key differentiator is that all processing happens locally via Docker, giving users privacy and control.

## What It Does

1. User uploads audio/video file via the web UI (drag & drop) or REST API
2. System stores file locally with UUID-based naming
3. API enqueues a BullMQ job for async processing
4. Worker picks up the job: Whisper API transcribes audio → text (with language detection and segments)
5. Worker picks up the next job: Claude API summarizes text → structured output with key points and action items
6. User views results in the web UI — transcription with timestamps, summary with key points and action items

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | NestJS 10 |
| Frontend | React 19 + Vite + Tailwind CSS v4 |
| Language | TypeScript (strict mode) |
| Database | PostgreSQL 16 |
| ORM | Prisma |
| Queue | BullMQ + Redis |
| Container | Docker + Docker Compose |
| Runtime | Node.js 20+ |

## Repository Structure

This is an npm workspaces monorepo:

```
mediadigest/
├── api/                     # NestJS backend (REST API + queue producer)
│   ├── src/
│   │   ├── main.ts          # Bootstrap (prefix /api, ValidationPipe, CORS)
│   │   ├── app.module.ts    # Root module
│   │   ├── config/          # Environment configuration + startup validation
│   │   ├── common/          # Filters, interceptors, pipes (FileValidationPipe)
│   │   ├── processing/      # ProcessingService (enqueues BullMQ jobs)
│   │   ├── media/           # REST API (controller, service, DTOs)
│   │   ├── queue/           # Bull Board UI module
│   │   └── health/          # Health check (DB connectivity, uptime, version)
│   ├── prisma/              # Schema + migrations
│   ├── package.json
│   ├── tsconfig.json
│   ├── nest-cli.json
│   ├── .eslintrc.js
│   ├── Dockerfile
│   └── .env.example
├── worker/                  # BullMQ worker (processing pipeline)
│   ├── src/
│   │   ├── worker.ts        # Bootstrap (NestJS standalone app)
│   │   ├── worker.module.ts # Root module
│   │   ├── config/          # Worker environment configuration
│   │   ├── common/          # BaseProcessor (shared helpers, error handling)
│   │   ├── transcription/   # TranscriptionProcessor + OpenAiProvider
│   │   └── summarization/   # SummarizationProcessor + ClaudeProvider
│   ├── package.json
│   └── tsconfig.json
├── shared/                  # Shared modules (Prisma, Storage, Queue, Config, Models)
├── frontend/                # React SPA (Vite + Tailwind v4 + TanStack Query)
│   ├── src/
│   │   ├── main.tsx         # Entry point
│   │   ├── app.tsx          # Router + QueryClient setup
│   │   ├── index.css        # Tailwind v4 @theme (editorial dark palette)
│   │   ├── types/           # Frontend-only types (Media, API response shapes)
│   │   ├── api/             # fetch/XHR wrappers (client, media, health)
│   │   ├── hooks/           # TanStack Query hooks (list, detail, upload, delete)
│   │   ├── lib/             # Utilities (format helpers)
│   │   ├── pages/           # Route pages (upload, media list, transcription, summary, 404)
│   │   └── components/      # UI components (layout, shared, upload, media, transcription, summary)
│   ├── Dockerfile           # Multi-stage: node build → nginx serve
│   └── nginx.conf           # SPA fallback + /api proxy
├── package.json             # npm workspaces root
├── docker-compose.yml       # PostgreSQL + Redis + API + Worker + Frontend
└── openspec/                # Project-wide design documents
```

### Key Design Decisions

1. **Provider Pattern**: Transcription and summarization use interfaces (`TranscriptionProvider`, `SummarizationProvider`) with concrete implementations (`OpenAiProvider`, `ClaudeProvider`). Injection via symbol tokens (`TRANSCRIPTION_PROVIDER`, `SUMMARIZATION_PROVIDER`, `STORAGE_PROVIDER`). This allows swapping implementations without changing business logic.

2. **Local-First**: All processing runs on the user's machine. No cloud storage, no external processing. Docker makes it portable.

3. **Modular Structure**: Each domain (storage, transcription, summarization) is a separate NestJS module with clear boundaries.

4. **BullMQ Async Processing**: Two dedicated queues — `transcription` and `summarization` — each with its own processor class. Upload enqueues to the transcription queue; on completion, the transcription processor enqueues to the summarization queue. Each job has 3 attempts with exponential backoff. Upserts ensure retry idempotency.

5. **API/Worker Separation**: The API only enqueues jobs and reads results from DB. All transcription and summarization logic lives in the worker. This allows independent scaling and prevents long-running AI calls from blocking the API.

6. **Structured Claude Output**: `ClaudeProvider` forces `tool_choice` to call a `save_summary` tool, guaranteeing structured JSON output (`text`, `keyPoints[]`, `actionItems[]`) instead of free text parsing.

7. **Prompt Versioning**: `PROMPT_VERSION` is stored on every `Summary` record, enabling future prompt migration tracking.

8. **npm Workspaces Monorepo**: The repo uses npm workspaces with four packages: `api`, `worker`, `shared`, and `frontend`. Root `package.json` has convenience scripts. ESLint and tsconfig are per-package. The lockfile lives at root.

9. **Frontend Types Independent**: The frontend defines its own TypeScript types for Media, Transcription, and Summary instead of importing from `@mediadigest/shared`. This avoids pulling Prisma and NestJS dependencies into the browser bundle.

10. **Conditional Polling**: `useMediaDetail` hook uses TanStack Query's `refetchInterval` function — polls every 3s while status is processing, automatically stops on COMPLETED/FAILED.

11. **XHR for Upload Progress**: `uploadMedia` uses `XMLHttpRequest` instead of `fetch` because the Fetch API lacks upload progress events.

## Processing Pipeline

```
POST /api/media (multipart file)
  → FileValidationPipe (MIME, size)
  → storageService.upload() → writes UUID-named file to disk
  → mediaService.create() → prisma.media.create({ status: PENDING })
  → processingService.process(mediaId) → transcriptionQueue.add('transcribe', { mediaId })
  → HTTP response returned to client

TranscriptionProcessor — transcription queue (3 attempts, exponential backoff):
  ├─ prisma.media.findUnique(mediaId)
  ├─ storage.download(storagePath) → Buffer
  ├─ status → TRANSCRIBING
  ├─ model = media.transcriptionModel ?? env default
  ├─ provider.transcribe(buffer, mimeType, model?)
  ├─ prisma.transcription.upsert(...)
  └─ summarizationQueue.add('summarize', { mediaId })

SummarizationProcessor — summarization queue (3 attempts, exponential backoff):
  ├─ prisma.media.findUnique(mediaId, include: transcription)
  ├─ status → SUMMARIZING
  ├─ provider.summarize(text, { ...options, model: media.summarizationModel })
  ├─ prisma.summary.upsert(...)
  └─ status → COMPLETED

BaseProcessor — onFailed (all retries exhausted):
  └─ status → FAILED + errorMessage
```

## Database Schema

Three core models with relationships:

- **Media**: Tracks uploaded files, processing status, storage paths, model selection (optional per-request overrides), error handling
- **Transcription**: Text output, language detection, duration, segments (for timestamps)
- **Summary**: Generated summary, type (general/meeting/lecture/podcast), action items, key points, prompt version

Status enum: `PENDING → TRANSCRIBING → SUMMARIZING → COMPLETED | FAILED`

Cascade deletes: Deleting a Media record automatically deletes its Transcription and Summary.

## API Endpoints

All endpoints prefixed with `/api`:

| Method | Path | Description |
|--------|------|-------------|
| POST | /api/media | Upload a media file (multipart, optional: transcriptionModel, summarizationModel) |
| GET | /api/media | List media (query: skip, take, status) |
| GET | /api/media/:id | Get media detail with transcription and summary |
| DELETE | /api/media/:id | Delete media, file, and associated data |
| GET | /api/health | Health check (DB, uptime, version) |

## Code Conventions

- **Validation**: DTOs use `class-validator` decorators, enforced by global `ValidationPipe` with `whitelist: true`
- **File Validation**: `FileValidationPipe` checks presence, size, and MIME type before reaching the controller
- **Response Format**: All responses wrapped in `{ data: ... }` via `TransformInterceptor`
- **Error Format**: Standardized via `HttpExceptionFilter` with timestamp and path
- **Worker Error Handling**: Providers let SDK errors propagate naturally. `BaseProcessor.onFailed` catches exhausted retries and marks media as `FAILED` with the error message.
- **Naming**: kebab-case for files, PascalCase for classes, camelCase for methods/variables
- **Tests**: Jest with `*.spec.ts` files alongside source files. All providers, services, controllers, and common utilities have tests. NestJS Logger is silenced globally via `shared/src/testing/jest-silence-logger.ts` (referenced in each package's jest `setupFiles`). Don't mock Logger manually in tests — it's already done.
- **Shared Testing Utilities**: `shared/src/testing/` contains reusable mock factories and fixtures used across all packages. **Always use these instead of creating inline mocks**:
  - `createMockPrismaService()` / `MockPrismaService` — typed PrismaService mock (no `as unknown as` casts needed)
  - `createMockJob<T>(data, overrides)` — BullMQ Job mock
  - `createMockQueue()` / `MockQueue` — BullMQ Queue mock
  - `createMockStorageService()` / `MockStorageService` — StorageService mock
  - `createMockConfigService(values)` — ConfigService mock with key-value lookup
  - `createMockMulterFile(overrides)` — Express.Multer.File mock
  - `buildMediaFixture(overrides)` / `TEST_MEDIA_ID` — domain object fixture
  - `buildTranscriptionResult(overrides)` / `buildSummarizationResult(overrides)` — result fixtures
  - `withSavedEnv()` — saves/restores `process.env` in beforeEach/afterEach
  - Import from `@mediadigest/shared` in api/worker tests. For shared package tests that involve `process.env`, import `withSavedEnv` directly from `../testing/env-helper` to avoid the barrel pulling in `@prisma/client` (which triggers `.env` loading).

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
| OPENAI_TRANSCRIPTION_MODEL | No | whisper-1 | Default transcription model (`whisper-1` or `gpt-4o-transcribe`), overridable per request |
| ANTHROPIC_MODEL | No | claude-haiku-4-5-20251001 | Default Claude model for summarization, overridable per request |
| REDIS_HOST | No | localhost | Redis host for BullMQ |
| REDIS_PORT | No | 6379 | Redis port for BullMQ |

All required variables are validated at startup via `class-validator`. Missing or empty values prevent the app from starting.

## Frontend Architecture

React 19 SPA built with Vite, Tailwind CSS v4 (CSS-first config), TanStack Query v5, and React Router v7.

### Routes

| Path | Page | Description |
|------|------|-------------|
| `/` | UploadPage | Drag & drop upload with model selection and processing status polling |
| `/media` | MediaListPage | Grid view with status filters, pagination, and delete confirmation |
| `/media/:id/transcription` | TranscriptionPage | Timestamped transcript reader with segment hover highlights |
| `/media/:id/summary` | SummaryPage | Markdown summary (react-markdown) with key points and action items sidebar |
| `*` | NotFoundPage | 404 |

### Key Frontend Patterns

- **No barrel files** — direct imports per component
- **No state management library** — `useState` + TanStack Query covers all state
- **URL-driven pagination/filters** — `useSearchParams` makes state bookmarkable
- **CSS-first Tailwind v4** — all theme tokens in `@theme` block in `index.css`, no config file
- **Lazy-loaded pages** — `React.lazy` + `Suspense` per route
- **Editorial dark mode** — Instrument Serif + DM Sans + JetBrains Mono, warm amber accents

### Component Organization

```
frontend/src/components/
├── layout/          # AppShell, NavBar, PageHeader
├── shared/          # LoadingSkeleton, ErrorDisplay, EmptyState, ConfirmDialog, StatusBadge
├── upload/          # DropZone, ModelSelector, UploadProgress, ProcessingStatus
├── media/           # StatusFilter, MediaCard, MediaGrid, Pagination
├── transcription/   # TranscriptReader
└── summary/         # SummaryArticle, KeyPointsPanel, ActionItemsList
```

## Current State (v2.0.0)

**Full-stack application.** Backend pipeline + web UI working end-to-end:

### Backend
- File upload with validation (MIME type, size, path traversal protection)
- Local storage with UUID-based naming
- Whisper transcription (two model options, language detection, segments)
- Claude summarization (structured output via tool-use, prompt versioning)
- BullMQ async processing with retry support (3 attempts, exponential backoff)
- API/Worker separation — API enqueues, worker processes
- Media CRUD with file cleanup on delete
- Health check with DB connectivity, uptime, and version
- Bull Board UI at `/api/queues` showing transcription and summarization queues
- Startup config validation
- Large file support (chunked processing via ffmpeg to handle files exceeding provider limits)
- Runtime model selection (per-request transcription/summarization model overrides via form fields, validated with `@IsIn()`, env vars as fallback defaults)
- 23 test suites across api, worker, and shared packages
- Shared testing utilities in `shared/src/testing/` (mock factories, fixtures, env helpers)

### Frontend
- Drag & drop file upload with client-side MIME type and size validation
- Upload progress bar via XHR
- Per-request model selection (transcription and summarization)
- Real-time processing status with step indicator (polling via TanStack Query)
- Media library with status filters, pagination, and delete with confirmation
- Transcription reader with timestamped segments
- Summary view with rendered markdown, key points panel, and action items list
- Editorial dark-mode design with responsive layout (mobile → desktop)
- Docker-ready (nginx multi-stage build with SPA fallback and API proxy)

### What's NOT implemented yet

- Content-type aware summarization (mechanism exists, hardcoded to `lecture`)

## Working on This Project

### Setup
```bash
cp api/.env.example api/.env  # Add API keys
docker-compose up -d db redis # Start PostgreSQL + Redis
npm install                   # Install all workspace dependencies (from root)
cd api && npx prisma migrate dev && cd ..
npm run dev:api              # Start API in watch mode
npm run dev:worker           # Start worker in another terminal
npm run dev:frontend         # Start frontend dev server (Vite, port 5173)
```

### Useful Commands
```bash
# From repository root (convenience scripts):
npm run build              # Build backend (shared + api + worker)
npm run build:frontend     # Build frontend
npm run lint               # Lint all packages (shared + api + worker + frontend)
npm test                   # Run all backend tests (shared + api + worker)
npm run dev:api            # Start API in dev mode
npm run dev:worker         # Start worker in dev mode
npm run dev:frontend       # Start frontend dev server (port 5173, proxies /api → :3000)

# From api/ directory (direct):
npm run start:dev          # Start in watch mode
npm run test:cov           # Run tests with coverage
npx prisma studio          # Visual DB browser
npx prisma migrate dev     # Run migrations

# Worker:
npm run start:dev -w @mediadigest/worker   # Start worker in dev mode
npm test -w @mediadigest/worker            # Run worker tests

# Frontend:
npm run dev -w @mediadigest/frontend       # Start Vite dev server
npm run build -w @mediadigest/frontend     # Production build
npm run lint -w @mediadigest/frontend      # Lint frontend

# Docker:
docker-compose up              # Run full stack (DB + Redis + API + Worker + Frontend)
docker-compose up -d db redis  # Start only PostgreSQL + Redis
```

### When Implementing Features

1. Check if there's a GitHub Issue for the task
2. The provider pattern means: implement the interface, register it in the module with a symbol token, inject it in the processor
3. Add error handling that updates `Media.errorMessage` and `Media.status = FAILED`
4. Write tests alongside implementation — use shared mock factories from `shared/src/testing/` (see existing `*.spec.ts` files for patterns)
5. Providers should let SDK errors propagate — `BaseProcessor.onFailed` handles retry exhaustion and marks media as FAILED

## Context for AI Assistants

- **Guillermo works solo** on this project. No complex PR workflows needed.
- **This is a portfolio piece**, so code quality and clean architecture matter more than shipping fast.
- **Keep it simple**: Don't over-engineer. MVP first, enhancements later.
- **Local-first is intentional**: Don't suggest cloud services for storage/processing.
- **Provider pattern is intentional**: New AI providers should implement existing interfaces.
- **Monorepo layout**: Four packages — `api` (REST + queue producer), `worker` (processing pipeline), `shared` (Prisma, Storage, Queue, Config, Models), `frontend` (React SPA).
- **Frontend types are independent**: Don't import from `@mediadigest/shared` in frontend code — it would pull in Prisma and NestJS.

When suggesting changes:
- Respect the existing module structure
- Follow established conventions (see Code Conventions above)
- Prefer small, focused changes over large refactors
- Update this document if making significant architectural decisions
