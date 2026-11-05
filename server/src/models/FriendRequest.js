import mongoose from 'mongoose';
const { Schema } = mongoose;

// One document per unordered pair of users. Rejected/cancelled requests and removed
// friendships delete the document, so a new request can be made later.
const schema = new Schema(
  {
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    receiver: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    pairKey: { type: String, required: true, unique: true },
    status: { type: String, enum: ['pending', 'accepted'], default: 'pending' },
  },
  { timestamps: true }
);
schema.index({ receiver: 1, status: 1, createdAt: -1 });
schema.index({ sender: 1, status: 1, createdAt: -1 });

export const FriendRequest = mongoose.model('FriendRequest', schema);
