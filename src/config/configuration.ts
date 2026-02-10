export default () => ({
  port: parseInt(process.env.PORT || '3000', 10),
  database: {
    url: process.env.DATABASE_URL,
  },
  storage: {
    path: process.env.STORAGE_PATH || './uploads',
  },
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '104857600', 10),
    allowedMimeTypes: (
      process.env.ALLOWED_MIME_TYPES ||
      'audio/mpeg,audio/wav,audio/ogg,audio/mp4,video/mp4,video/webm'
    ).split(','),
  },
});
