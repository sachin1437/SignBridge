import mongoose from 'mongoose';
const { Schema } = mongoose;

const participantSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['invited', 'joined', 'declined', 'missed', 'left'], default: 'invited' },
    joinedAt: Date,
    leftAt: Date,
  },
  { _id: false }
);

const schema = new Schema(
  {
    caller: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    participants: [participantSchema],
    callType: { type: String, enum: ['one-to-one', 'group'], required: true },
    status: { type: String, enum: ['ringing', 'active', 'ended', 'missed', 'rejected', 'cancelled'], default: 'ringing' },
    startedAt: Date,
    endedAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
schema.index({ 'participants.user': 1, createdAt: -1 });
schema.index({ caller: 1, createdAt: -1 });

export const Call = mongoose.model('Call', schema);
