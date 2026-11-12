import './setup.js';
import test from 'node:test';
import assert from 'node:assert/strict';

const cm = await import('../src/webrtc/callManager.js');

test('relay refuses unknown calls and non-participants', () => {
  assert.equal(cm.relay('a'.repeat(24), 'u1', 'u2', 'webrtc:offer', {}), false);
  assert.equal(cm.isBusy('nobody'), false);
});
