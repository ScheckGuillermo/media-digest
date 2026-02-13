# MediaDigest

![CI](https://github.com/ScheckGuillermo/media-digest/actions/workflows/ci.yml/badge.svg)

Local media transcription and summarization pipeline. Upload audio/video files, transcribe with Whisper, and summarize with Claude

## Setup

```bash
# Start PostgreSQL and the app
docker-compose up

# Or run locally for development
cp .env.example .env  # adjust values if needed
npm install
npx prisma migrate dev
npm run start:dev
```

## API Endpoints

All endpoints are prefixed with `/api`.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/media` | Upload a media file |
| `GET` | `/api/media` | List media (query: `skip`, `take`, `status`) |
| `GET` | `/api/media/:id` | Get media detail with transcription and summary |
| `DELETE` | `/api/media/:id` | Delete a media entry |

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | — | PostgreSQL connection string |
| `STORAGE_PATH` | `./uploads` | Local file storage directory |
| `MAX_FILE_SIZE` | `104857600` | Max upload size in bytes (100 MB) |
| `ALLOWED_MIME_TYPES` | `audio/mpeg,...` | Comma-separated allowed MIME types |
| `PORT` | `3000` | Server port |

## Architecture

```
src/
├── main.ts                  # Bootstrap (prefix, validation, CORS)
├── app.module.ts            # Root module
├── config/                  # Environment configuration
├── common/                  # Filters, interceptors
├── prisma/                  # Prisma client module (global)
├── storage/                 # File storage (provider pattern)
├── transcription/           # Audio transcription (provider pattern)
├── summarization/           # Text summarization (provider pattern)
├── processing/              # Orchestration pipeline
├── media/                   # REST API (controller, service, DTOs)
└── health/                  # Health check
```

## License

MIT
