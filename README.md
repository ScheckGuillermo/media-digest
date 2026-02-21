# MediaDigest

![CI](https://github.com/ScheckGuillermo/media-digest/actions/workflows/ci.yml/badge.svg)

Local media transcription and summarization pipeline. Upload audio/video files, transcribe with Whisper, and summarize with Claude — all running locally via Docker.

## Features

- **End-to-end pipeline**: Upload → Transcribe → Summarize, triggered automatically on upload
- **Whisper transcription**: Supports `whisper-1` and `gpt-4o-transcribe` models with language detection and timestamped segments
- **Claude summarization**: Structured output via tool-use with key points and action items
- **Local-first**: Files stored on disk, processing runs on your machine
- **Provider pattern**: Swap transcription or summarization backends without changing business logic
- **Health check**: Database connectivity, uptime, and version reporting
- **File cleanup**: Physical files deleted alongside database records
- **Startup validation**: App refuses to start with missing required config

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | NestJS 10 |
| Language | TypeScript (strict) |
| Database | PostgreSQL 16 |
| ORM | Prisma |
| Container | Docker + Docker Compose |
| Runtime | Node.js 20+ |

## Setup

```bash
# Start PostgreSQL and the app
docker-compose up

# Or run locally for development
cp api/.env.example api/.env  # add your API keys
npm install                   # installs all workspace dependencies
cd api && npx prisma migrate dev && cd ..
npm run dev                   # starts the API in watch mode
```

## Project Structure

This is an npm workspaces monorepo:

```
mediadigest/
├── api/                  # NestJS backend
│   ├── src/              # Application source code
│   ├── prisma/           # Database schema and migrations
│   ├── package.json      # API dependencies and scripts
│   └── Dockerfile
├── worker/               # BullMQ worker (coming soon)
├── frontend/             # React web UI (coming soon)
├── package.json          # Workspaces root
└── docker-compose.yml    # PostgreSQL + API
```

## API Endpoints

All endpoints are prefixed with `/api`.

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/media` | Upload a media file (multipart) |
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
| `OPENAI_TRANSCRIPTION_MODEL` | No | `whisper-1` | Transcription model (`whisper-1` or `gpt-4o-transcribe`) |
| `ANTHROPIC_MODEL` | No | `claude-haiku-4-5-20251001` | Claude model for summarization |

## Development

```bash
# From repository root:
npm run dev     # Start API in watch mode
npm run build   # Build API
npm run lint    # Lint API
npm test        # Run API tests

# From api/ directory:
npm run test:cov        # Tests with coverage
npx prisma studio      # Visual DB browser
npx prisma migrate dev  # Run migrations
```

## Future Plans

- Large file support (chunked processing via ffmpeg)
- Web UI (drag & drop interface)
- BullMQ queues for async processing with retry and concurrency
- Content-type aware summarization (meeting, lecture, podcast)
- Runtime model selection for transcription and summarization
- Additional transcription/summarization providers

## License

MIT
