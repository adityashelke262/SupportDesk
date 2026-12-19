// Runs before any import. dotenv never overrides existing variables,
// so these values guarantee that tests cannot reach the real database.
Object.assign(process.env, {
  NODE_ENV: 'test',
  MONGODB_URI: 'mongodb://127.0.0.1:1/unused',
  JWT_SECRET: 'test-only-secret-that-is-long-enough-to-pass',
  CLIENT_URL: 'http://localhost:5173',
});
