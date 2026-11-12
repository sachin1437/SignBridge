import './setup.js';
import test from 'node:test';
import assert from 'node:assert/strict';

const { publicUser, pairKey, escapeRegex } = await import('../src/utils/serialize.js');

test('publicUser never leaks email or password', () => {
  const out = publicUser({ _id: '1', name: 'A', username: 'a', email: 'a@x.com', password: 'h', lastSeen: new Date() }, { online: true });
  assert.equal(out.email, undefined);
  assert.equal(out.password, undefined);
  assert.equal(out.online, true);
});
test('privacy settings hide presence', () => {
  const out = publicUser({ _id: '1', name: 'A', username: 'a', lastSeen: new Date(), settings: { showOnlineStatus: false, showLastSeen: false } }, { online: true });
  assert.equal(out.online, false);
  assert.equal(out.lastSeen, null);
});
test('pairKey is order independent', () => assert.equal(pairKey('b', 'a'), pairKey('a', 'b')));
test('escapeRegex neutralises metacharacters', () => assert.equal(new RegExp(`^${escapeRegex('a.*')}`).test('abc'), false));
