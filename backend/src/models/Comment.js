import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const commentSchema = new mongoose.Schema(
  {
    ticketId: { type: ObjectId, ref: 'Ticket', required: true, immutable: true },
    author: { type: ObjectId, ref: 'User', required: true, immutable: true },
    message: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },
    // Internal notes are for staff. commentService removes them from customer queries.
    isInternal: { type: Boolean, default: false, immutable: true },
  },
  // Comments are never edited, so only createdAt is meaningful.
  { timestamps: { createdAt: true, updatedAt: false } },
);

commentSchema.index({ ticketId: 1, createdAt: 1 });
commentSchema.index({ createdAt: -1 });

export const Comment = mongoose.model('Comment', commentSchema);
