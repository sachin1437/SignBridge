import mongoose from 'mongoose';
const { Schema } = mongoose;

const schema = new Schema(
  {
    participants: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
    participantsKey: { type: String, required: true, unique: true },
    conversationType: { type: String, enum: ['direct'], default: 'direct' },
    latestMessage: { type: Schema.Types.ObjectId, ref: 'Message' },
  },
  { timestamps: true }
);
schema.index({ participants: 1, updatedAt: -1 });

export const Conversation = mongoose.model('Conversation', schema);
