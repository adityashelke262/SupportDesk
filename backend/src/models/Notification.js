import mongoose from 'mongoose';
import { NOTIFICATION_TYPE } from '../utils/constants.js';

const { ObjectId } = mongoose.Schema.Types;
const NINETY_DAYS_IN_SECONDS = 90 * 24 * 60 * 60;

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: ObjectId, ref: 'User', required: true },
    actor: { type: ObjectId, ref: 'User', required: true },
    type: { type: String, enum: Object.values(NOTIFICATION_TYPE), required: true },
    ticketId: { type: ObjectId, ref: 'Ticket', required: true },
    // A copy, so someone who loses access to the ticket does not see later changes to it.
    ticketTitle: { type: String, required: true },
    // The new status, when the status changed.
    status: String,
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

notificationSchema.index({ recipient: 1, readAt: 1 });
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ ticketId: 1 });
// MongoDB deletes old notifications by itself.
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: NINETY_DAYS_IN_SECONDS });

export const Notification = mongoose.model('Notification', notificationSchema);
