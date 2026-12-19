import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { Comment, Ticket, User } from '../src/models/index.js';
import { clearTestDatabase, startTestDatabase, stopTestDatabase } from './testDatabase.js';

const validUser = { name: 'Test User', email: 'Test@Example.com', password: 'Password123!' };
const validTicket = () => ({
  title: 'A valid title',
  description: 'A description that is long enough',
  category: 'Billing',
  createdBy: new mongoose.Types.ObjectId(),
});

beforeAll(startTestDatabase);
afterEach(clearTestDatabase);
afterAll(stopTestDatabase);

describe('User', () => {
  test('hashes the password and can verify it', async () => {
    const { _id } = await User.create(validUser);
    const user = await User.findById(_id).select('+password');
    expect(user.password).not.toBe(validUser.password);
    expect(await bcrypt.compare(validUser.password, user.password)).toBe(true);
    expect(await bcrypt.compare('wrong', user.password)).toBe(false);
  });

  test('does not rehash when another field changes', async () => {
    const user = await User.create(validUser);
    const hash = user.password;
    user.name = 'New Name';
    await user.save();
    expect(user.password).toBe(hash);
  });

  test('never exposes the password in queries or JSON', async () => {
    const created = await User.create(validUser);
    expect(created.toJSON()).not.toHaveProperty('password');
    const found = await User.findById(created._id);
    expect(found.password).toBeUndefined();
  });

  test('defaults to an active customer with a lowercase email', async () => {
    const user = await User.create(validUser);
    expect(user).toMatchObject({ role: 'customer', isActive: true, email: 'test@example.com' });
  });

  test('rejects a duplicate email regardless of case', async () => {
    await User.create(validUser);
    await expect(User.create({ ...validUser, email: 'TEST@example.com' })).rejects.toMatchObject({
      code: 11000,
    });
  });

  test('rejects an unknown role', async () => {
    await expect(User.create({ ...validUser, role: 'superuser' })).rejects.toThrow(/role/);
  });
});

describe('Ticket', () => {
  test('applies defaults', async () => {
    const ticket = await Ticket.create(validTicket());
    expect(ticket).toMatchObject({ status: 'Open', priority: 'Medium', assignedTo: null });
  });

  test.each([
    ['status', 'Pending'],
    ['priority', 'Urgent'],
    ['category', 'Unknown'],
  ])('rejects an invalid %s', async (field, value) => {
    await expect(Ticket.create({ ...validTicket(), [field]: value })).rejects.toThrow(field);
  });
});

describe('Comment', () => {
  test('rejects a message that is only whitespace', async () => {
    const ids = { ticketId: new mongoose.Types.ObjectId(), author: new mongoose.Types.ObjectId() };
    await expect(Comment.create({ ...ids, message: '   ' })).rejects.toThrow(/message/);
  });
});
