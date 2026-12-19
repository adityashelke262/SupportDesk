import mongoose from 'mongoose';
import { TICKET_PRIORITY } from '../utils/constants.js';

const hours = { type: Number, required: true, min: 1, max: 720 };

// Response and resolution targets for one priority.
const slaPolicySchema = new mongoose.Schema(
  {
    priority: {
      type: String,
      enum: Object.values(TICKET_PRIORITY),
      required: true,
      unique: true,
      immutable: true,
    },
    responseHours: hours,
    resolutionHours: hours,
  },
  { timestamps: true },
);

export const SlaPolicy = mongoose.model('SlaPolicy', slaPolicySchema);
