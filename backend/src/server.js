import { createServer } from 'node:http';
import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';

async function start() {
  const connection = await connectDatabase(env.MONGODB_URI);
  console.log(`Database connected: ${connection.name}`);

  const server = createServer(app);

  server.on('error', async (err) => {
    console.error(`Could not start the server: ${err.message}`);
    await disconnectDatabase();
    process.exit(1);
  });

  server.listen(env.PORT, () => console.log(`API listening on http://localhost:${env.PORT}`));

  // Finish requests in progress before exiting.
  const shutdown = () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error(`Startup failed: ${err.message}`);
  process.exit(1);
});
