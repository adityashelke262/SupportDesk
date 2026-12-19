import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { parseArgs } from 'node:util';
import { z } from 'zod';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/index.js';
import { ROLES } from '../src/utils/constants.js';
import { email, name, newPassword } from '../src/validators/authValidators.js';

// Usage: npm run create-staff -- --role agent --name "Full Name" --email someone@example.com
const staffSchema = z.object({
  role: z.enum([ROLES.AGENT, ROLES.ADMIN]),
  name,
  email,
  password: newPassword,
});

// The password is never a command-line option, because those are saved in the shell history.
async function readPassword() {
  if (process.env.STAFF_PASSWORD) return process.env.STAFF_PASSWORD;

  process.stdout.write('Password (hidden): ');
  const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
  const prompt = createInterface({ input: process.stdin, output: silent, terminal: true });
  const password = await prompt.question('');
  prompt.close();
  process.stdout.write('\n');
  return password;
}

async function createStaff() {
  const text = { type: 'string' };
  const { values } = parseArgs({ options: { role: text, name: text, email: text } });
  const result = staffSchema.safeParse({ ...values, password: await readPassword() });
  if (!result.success) throw new Error(`Invalid details\n${z.prettifyError(result.error)}`);

  await connectDatabase(env.MONGODB_URI);
  await User.init();
  const user = await User.create(result.data);
  console.log(`Created ${user.role} ${user.email}`);
}

try {
  await createStaff();
} catch (err) {
  console.error(err.code === 11000 ? 'That email is already in use.' : err.message);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
