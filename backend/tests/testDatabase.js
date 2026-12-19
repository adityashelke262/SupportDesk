import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { Comment, Notification, SlaPolicy, Ticket, User } from '../src/models/index.js';

const models = [User, Ticket, Comment, Notification, SlaPolicy];
let server;

export async function startTestDatabase() {
  server = await MongoMemoryServer.create();
  await connectDatabase(server.getUri());
  await Promise.all(models.map((model) => model.init()));
}

export async function clearTestDatabase() {
  await Promise.all(models.map((model) => model.deleteMany({})));
}

export async function stopTestDatabase() {
  await disconnectDatabase();
  await server?.stop();
}
