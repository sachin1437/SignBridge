import { MeshTransport } from './MeshTransport.js';

class FakePC {
  static instances = [];
  constructor() { this.signalingState = 'stable'; this.connectionState = 'new'; this.senders = []; this.added = []; FakePC.instances.push(this); }
  // Browsers coalesce several addTrack calls into a single negotiationneeded event.
  addTrack(track) { this.added.push(track); if (!this.pending) { this.pending = true; queueMicrotask(() => { this.pending = false; this.onnegotiationneeded?.(); }); } return {}; }
  async setLocalDescription() { this.localDescription = { type: 'x', sdp: 'sdp-from-local' }; }
  async setRemoteDescription(d) { this.remoteDescription = d; }
  async addIceCandidate(c) { (this.candidates ??= []).push(c); }
  getSenders() { return this.senders; }
  close() { this.closed = true; }
  restartIce() { this.restarted = true; }
}
const flush = () => new Promise((r) => setTimeout(r, 0));

function make(selfId = 'b') {
  FakePC.instances = [];
  globalThis.RTCPeerConnection = FakePC;
  const sent = [];
  const states = [];
  const t = new MeshTransport({
    selfId, iceServers: [], getLocalStream: () => ({ getTracks: () => [{ kind: 'video' }, { kind: 'audio' }] }),
    send: (event, payload) => sent.push([event, payload]), onRemoteStream: () => {}, onPeerState: (id, s) => states.push([id, s]),
  });
  return { t, sent, states };
}

test('connectTo sends exactly one offer per peer and never duplicates the connection', async () => {
  const { t, sent } = make();
  t.connectTo('a'); t.connectTo('a');
  await flush();
  expect(FakePC.instances).toHaveLength(1);
  expect(sent.filter(([e]) => e === 'webrtc:offer')).toHaveLength(1);
  expect(sent[0][1]).toMatchObject({ to: 'a', sdp: 'sdp-from-local' });
});

test('an incoming offer is answered and local tracks are attached', async () => {
  const { t, sent } = make('a');
  await t.handleSignal('webrtc:offer', { from: 'b', sdp: 'remote-offer' });
  expect(sent.find(([e]) => e === 'webrtc:answer')[1]).toMatchObject({ to: 'b' });
  expect(FakePC.instances[0].added).toHaveLength(2);
});

test('ICE candidates that arrive before the offer are queued then applied', async () => {
  const { t } = make('a');
  t.connectTo('b'); // creates the peer but remote description is not set yet
  await t.handleSignal('webrtc:ice-candidate', { from: 'b', candidate: { candidate: 'c1' } });
  expect(FakePC.instances[0].candidates).toBeUndefined();
  await t.handleSignal('webrtc:answer', { from: 'b', sdp: 'answer' });
  expect(FakePC.instances[0].candidates).toEqual([{ candidate: 'c1' }]);
});

test('impolite peer ignores a colliding offer (glare)', async () => {
  const { t, sent } = make('z'); // 'z' > 'a' so this side is impolite toward 'a'
  t.connectTo('a');
  const pc = FakePC.instances[0];
  pc.signalingState = 'have-local-offer';
  await t.handleSignal('webrtc:offer', { from: 'a', sdp: 'their-offer' });
  expect(sent.filter(([e]) => e === 'webrtc:answer')).toHaveLength(0);
});

test('closePeer releases the connection', () => {
  const { t } = make();
  t.connectTo('a');
  t.closePeer('a');
  expect(FakePC.instances[0].closed).toBe(true);
  expect(t.has('a')).toBe(false);
});
