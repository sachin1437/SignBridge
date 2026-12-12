import './setup.js';
import test from 'node:test';
import assert from 'node:assert/strict';

const S = await import('../src/validators/schemas.js');
const good = { name: 'Asha Rao', username: 'Asha_R', email: 'ASHA@Example.com', password: 'Sign1234', confirmPassword: 'Sign1234' };

test('register normalises username and email', () => {
  const r = S.registerSchema.parse(good);
  assert.equal(r.username, 'asha_r');
  assert.equal(r.email, 'asha@example.com');
});
test('register rejects weak passwords and mismatches', () => {
  assert.ok(!S.registerSchema.safeParse({ ...good, password: 'short', confirmPassword: 'short' }).success);
  assert.ok(!S.registerSchema.safeParse({ ...good, confirmPassword: 'Different1' }).success);
});
test('username rejects unsafe characters', () => {
  assert.ok(!S.username.safeParse('bad name!').success);
  assert.ok(!S.username.safeParse('$ne').success);
});
test('search query rejects objects (NoSQL operator injection)', () => {
  assert.ok(!S.searchSchema.safeParse({ q: { $gt: '' } }).success);
});
test('socket payloads reject bad ids and oversized sdp', () => {
  assert.ok(!S.sockCall.safeParse({ callId: 'nope' }).success);
  assert.ok(!S.sockSdp.safeParse({ callId: 'a'.repeat(24), to: 'b'.repeat(24), sdp: 'x'.repeat(31000) }).success);
});
