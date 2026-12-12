import mongoose from 'mongoose';
const { Schema } = mongoose;

const schema = new Schema(
  {
    name: { type: String, required: true },
    username: { type: String, required: true, lowercase: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    hashedPassword: { type: String, required: true },
    hashedOtp: { type: String, required: true },
    otpExpiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    resendCount: { type: Number, default: 0 },
    resendAvailableAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true }, // whole pending record, removed by the TTL index
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
schema.index({ username: 1 });

export const PendingRegistration = mongoose.model('PendingRegistration', schema);
