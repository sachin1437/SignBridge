import './setup.js';
import test from 'node:test';
import assert from 'node:assert/strict';

const { generateOtp, hashOtp, verifyOtpHash } = await import('../src/utils/otp.js');

test('generateOtp returns six digits', () => {
  for (let i = 0; i < 200; i++) assert.match(generateOtp(), /^\d{6}$/);
});
test('hash verifies only the right code and email', () => {
  const hash = hashOtp('123456', 'a@x.com');
  assert.ok(verifyOtpHash('123456', 'a@x.com', hash));
  assert.ok(!verifyOtpHash('654321', 'a@x.com', hash));
  assert.ok(!verifyOtpHash('123456', 'b@x.com', hash));
  assert.notEqual(hash, '123456');
});
