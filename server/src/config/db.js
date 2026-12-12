import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.MONGO_URI);
  // Make sure unique/TTL indexes exist before accepting traffic.
  await mongoose.syncIndexes();
  console.log('MongoDB connected');
}

/**
 * Runs `work(session)` in a transaction. Transactions need a replica set; on a
 * standalone MongoDB we fall back to running without one (the unique indexes still
 * protect correctness, only multi-document atomicity is lost).
 */
export async function runInTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    if (err?.code === 20 || /Transaction numbers are only allowed/i.test(err?.message || '')) {
      return work(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}
