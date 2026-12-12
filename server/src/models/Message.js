import mongoose from 'mongoose';
const { Schema } = mongoose;

const schema = new Schema(
  {
    conversation: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, trim: true, maxlength: 2000 },
    messageType: { type: String, enum: ['text'], default: 'text' },
    readBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    clientMsgId: { type: String, maxlength: 64 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
schema.index({ conversation: 1, _id: -1 });
// Makes sends idempotent: a retried event with the same clientMsgId cannot create a duplicate.
schema.index(
  { sender: 1, clientMsgId: 1 },
  { unique: true, partialFilterExpression: { clientMsgId: { $type: 'string' } } }
);

export const Message = mongoose.model('Message', schema);
