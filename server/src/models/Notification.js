import mongoose from 'mongoose';
const { Schema } = mongoose;

export const NOTIFICATION_TYPES = [
  'friend_request', 'friend_accepted', 'incoming_call', 'missed_call', 'group_call_invite', 'account_activity',
];

const schema = new Schema(
  {
    recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    sender: { type: Schema.Types.ObjectId, ref: 'User' },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    referenceId: { type: String },
    message: { type: String, required: true, maxlength: 300 },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
schema.index({ recipient: 1, createdAt: -1 });
schema.index({ recipient: 1, isRead: 1 });

export const Notification = mongoose.model('Notification', schema);
