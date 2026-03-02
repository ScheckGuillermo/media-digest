# Local Pipeline Testing

## Prerequisites

```bash
cp api/.env.example api/.env   # Add OPENAI_API_KEY and ANTHROPIC_API_KEY
docker-compose up -d db redis  # Start PostgreSQL + Redis
npm install
cd api && npx prisma migrate dev && cd ..
```

## Start services

Terminal 1 (API):
```bash
npm run dev
```

Terminal 2 (Worker):
```bash
npm run dev -w worker
```

## 1. Health check

```bash
curl -s http://localhost:3000/api/health | jq
```

Expected: `"status": "ok"`, `"db": "ok"`.

## 2. Upload file

```bash
curl -s -X POST http://localhost:3000/api/media \
  -F "file=@$HOME/Desktop/clase-test.mp4;type=audio/mpeg" | jq
```

> `type=audio/mpeg` is required — without it curl sends `application/octet-stream` and the API rejects it.

With model selection (optional — omit to use env var defaults):

```bash
curl -s -X POST http://localhost:3000/api/media \
  -F "file=@$HOME/Desktop/clase-test.mp3;type=audio/mpeg" \
  -F "transcriptionModel=gpt-4o-transcribe" \
  -F "summarizationModel=claude-haiku-4-5-20251001" | jq
```

> Supported transcription models: `whisper-1`, `gpt-4o-transcribe`. Supported summarization models: `claude-haiku-4-5-20251001`. Invalid values return a 400 validation error.

Save the returned media ID:

```bash
MEDIA_ID=$(curl -s -X POST http://localhost:3000/api/media \
  -F "file=@$HOME/Desktop/clase-test.mp3;type=audio/mpeg" | jq -r '.data.id')
echo $MEDIA_ID
```

## 3. Poll status

```bash
curl -s http://localhost:3000/api/media/$MEDIA_ID | jq '.data.status'
```

Expected progression: `"PENDING"` -> `"TRANSCRIBING"` -> `"SUMMARIZING"` -> `"COMPLETED"`

Poll until `COMPLETED`:

```bash
while true; do
  STATUS=$(curl -s http://localhost:3000/api/media/$MEDIA_ID | jq -r '.data.status')
  echo "Status: $STATUS"
  [ "$STATUS" = "COMPLETED" ] || [ "$STATUS" = "FAILED" ] && break
  sleep 3
done
```

## 4. Check results

Full response with transcription and summary:

```bash
curl -s http://localhost:3000/api/media/$MEDIA_ID | jq
```

Just the transcription text:

```bash
curl -s http://localhost:3000/api/media/$MEDIA_ID | jq '.data.transcription.text'
```

Just the summary:

```bash
curl -s http://localhost:3000/api/media/$MEDIA_ID | jq '.data.summary | {text, keyPoints, actionItems}'
```

## 5. Monitor queues

Bull Board UI: http://localhost:3000/api/queues

Shows `transcription` and `summarization` queues with job status, attempts, and errors.

## 6. List all media

```bash
curl -s http://localhost:3000/api/media | jq
```

With filters:

```bash
curl -s "http://localhost:3000/api/media?status=COMPLETED&take=5" | jq
```

## 7. Cleanup

```bash
curl -s -X DELETE http://localhost:3000/api/media/$MEDIA_ID | jq
```
