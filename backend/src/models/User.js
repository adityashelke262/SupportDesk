import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { ROLES } from '../utils/constants.js';

export const SALT_ROUNDS = 12;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    // select: false keeps the hash out of every query unless it is requested explicitly.
    password: { type: String, required: true, select: false },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.CUSTOMER },
    isActive: { type: Boolean, default: true },
    // Logins from before this moment stop working.
    passwordChangedAt: { type: Date, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      // Second safety net: a freshly created document still holds the hash in memory.
      transform(_doc, json) {
        delete json.password;
        delete json.passwordChangedAt;
        delete json.__v;
        return json;
      },
    },
  },
);

userSchema.index({ role: 1, isActive: 1 });

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

export const User = mongoose.model('User', userSchema);
