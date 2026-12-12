process.env.MONGO_URI ??= 'mongodb://127.0.0.1:27017/signbridge-test';
process.env.JWT_ACCESS_SECRET ??= 'a'.repeat(48);
process.env.OTP_HMAC_SECRET ??= 'b'.repeat(48);
process.env.NODE_ENV = 'test';
