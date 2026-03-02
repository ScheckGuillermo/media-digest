# MediaDigest

![CI](https://github.com/ScheckGuillermo/media-digest/actions/workflows/ci.yml/badge.svg)

Local media transcription and summarization tool. Upload audio/video files via a drag & drop web UI, transcribe with Whisper, and summarize with Claude — all running locally via Docker.

## Features

- **Web UI**: Drag & drop upload, real-time processing status, transcription reader with timestamps, summary view with key points and action items
- **End-to-end pipeline**: Upload → Transcribe → Summarize, triggered automatically on upload
- **Whisper transcription**: Supports `whisper-1` and `gpt-4o-transcribe` models with language detection and timestamped segments. Large files are automatically chunked via ffmpeg.
- **Claude summarization**: Structured output via tool-use with key points and action items
- **Runtime model selection**: Override transcription and summarization models per request, with env var defaults as fallback
- **Local-first**: Files stored on disk, processing runs on your machine
- **Provider pattern**: Swap transcription or summarization backends without changing business logic
- **Health check**: Database connectivity, uptime, and version reporting
- **File cleanup**: Physical files deleted alongside database records
- **Startup validation**: App refuses to start with missing required config

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | NestJS 10 |
| Frontend | React 19 + Vite + Tailwind CSS v4 |
| Language | TypeScript (strict) |
| Database | PostgreSQL 16 |
| ORM | Prisma |
| Queue | BullMQ + Redis |
| Container | Docker + Docker Compose |
| Runtime | Node.js 20+ |

## Setup

```bash
# Start the full stack (PostgreSQL + Redis + API + Worker + Frontend)
docker-compose up

# Or run locally for development
cp api/.env.example api/.env    # add your API keys
docker-compose up -d db redis   # start PostgreSQL + Redis
npm install                     # installs all workspace dependencies
cd api && npx prisma migrate dev && cd ..
npm run dev:api                 # starts the API in watch mode
npm run dev:worker              # starts the worker in another terminal
npm run dev:frontend            # starts the frontend dev server (port 5173)
```

## Project Structure

This is an npm workspaces monorepo:

```
mediadigest/
├── api/                  # NestJS backend (REST API + queue producer)
│   ├── src/              # Application source code
│   ├── prisma/           # Database schema and migrations
│   ├── package.json      # API dependencies and scripts
│   └── Dockerfile
├── worker/               # BullMQ worker (transcription + summarization processors)
├── shared/               # Shared modules (Prisma, Storage, Queue, Config)
├── frontend/             # React SPA (Vite + Tailwind v4 + TanStack Query)
├── package.json          # Workspaces root
└── docker-compose.yml    # PostgreSQL + Redis + API + Worker + Frontend
```

## API Endpoints

All endpoints are prefixed with `/api`.

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/media` | Upload a media file (multipart, optional: `transcriptionModel`, `summarizationModel`) |
| `GET` | `/api/media` | List media (query: `skip`, `take`, `status`) |
| `GET` | `/api/media/:id` | Get media detail with transcription and summary |
| `DELETE` | `/api/media/:id` | Delete media, file, and associated data |
| `GET` | `/api/health` | Health check (DB, uptime, version) |

## Environment Variables

Configure in `api/.env` (see `api/.env.example` for template).

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | Yes | — | PostgreSQL connection string |
| `OPENAI_API_KEY` | Yes | — | OpenAI API key (Whisper) |
| `ANTHROPIC_API_KEY` | Yes | — | Anthropic API key (Claude) |
| `PORT` | No | `3000` | Server port |
| `STORAGE_PATH` | No | `./uploads` | Local file storage directory |
| `MAX_FILE_SIZE` | No | `104857600` | Max upload size in bytes (100 MB) |
| `ALLOWED_MIME_TYPES` | No | `audio/mpeg,audio/wav,audio/ogg,audio/mp4,video/mp4,video/webm` | Comma-separated allowed MIME types |
| `OPENAI_TRANSCRIPTION_MODEL` | No | `whisper-1` | Default transcription model (`whisper-1` or `gpt-4o-transcribe`), overridable per request |
| `ANTHROPIC_MODEL` | No | `claude-haiku-4-5-20251001` | Default Claude model for summarization, overridable per request |
| `REDIS_HOST` | No | `localhost` | Redis host for BullMQ |
| `REDIS_PORT` | No | `6379` | Redis port for BullMQ |

## Development

```bash
# From repository root:
npm run dev:api          # Start API in watch mode
npm run dev:worker       # Start worker in watch mode
npm run dev:frontend     # Start frontend dev server (port 5173, proxies /api → :3000)
npm run build            # Build backend packages
npm run build:frontend   # Build frontend
npm run lint             # Lint all packages (shared + api + worker + frontend)
npm test                 # Run all backend tests (shared + api + worker)

# From api/ directory:
npm run test:cov         # Tests with coverage
npx prisma studio       # Visual DB browser
npx prisma migrate dev   # Run migrations
```

Queue monitoring UI available at `http://localhost:3000/api/queues` (Bull Board).

## Future Plans

- Content-type aware summarization (meeting, lecture, podcast)
- Additional transcription/summarization providers

## License

MIT
