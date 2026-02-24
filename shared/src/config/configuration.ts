export default () => ({
  database: {
    url: process.env.DATABASE_URL,
  },
  storage: {
    path: process.env.STORAGE_PATH || '../uploads',
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
  },
});
