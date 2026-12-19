import mongoose from 'mongoose';
import {
  ACTIVITY_ACTION,
  TICKET_CATEGORY,
  TICKET_PRIORITY,
  TICKET_STATUS,
} from '../utils/constants.js';

const { ObjectId } = mongoose.Schema.Types;

const activitySchema = new mongoose.Schema(
  {
    actor: { type: ObjectId, ref: 'User', required: true },
    action: { type: String, enum: Object.values(ACTIVITY_ACTION), required: true },
    // Old and new values for status and priority changes.
    from: String,
    to: String,
    // The agent involved when the action is an assignment.
    assignee: { type: ObjectId, ref: 'User' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false },
);

const ticketSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 120 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
    createdBy: { type: ObjectId, ref: 'User', required: true, immutable: true },
    assignedTo: { type: ObjectId, ref: 'User', default: null },
    category: { type: String, enum: Object.values(TICKET_CATEGORY), required: true },
    priority: {
      type: String,
      enum: Object.values(TICKET_PRIORITY),
      default: TICKET_PRIORITY.MEDIUM,
    },
    status: { type: String, enum: Object.values(TICKET_STATUS), default: TICKET_STATUS.OPEN },
    // Starts the clock on the customer's window for reopening a ticket.
    resolvedAt: { type: Date, default: null },
    // Service level (SLA). Deadlines are stored, so changing a target never rewrites the past.
    slaStartedAt: { type: Date, default: Date.now },
    firstRespondedAt: { type: Date, default: null },
    firstResponseDueAt: { type: Date, default: null },
    resolutionDueAt: { type: Date, default: null },
    // The next deadline, or null when none applies. One field keeps "overdue" a simple query.
    dueAt: { type: Date, default: null },
    activityHistory: [activitySchema],
  },
  { timestamps: true },
);

ticketSchema.index({ createdBy: 1, createdAt: -1 });
ticketSchema.index({ assignedTo: 1, status: 1 });
ticketSchema.index({ status: 1, priority: 1 });
ticketSchema.index({ createdAt: -1 });
ticketSchema.index({ dueAt: 1 });
ticketSchema.index({ resolvedAt: 1 });

export const Ticket = mongoose.model('Ticket', ticketSchema);
