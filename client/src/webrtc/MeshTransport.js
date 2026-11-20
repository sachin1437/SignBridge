/**
 * Full-mesh WebRTC transport (one RTCPeerConnection per remote participant).
 *
 * Uses the "perfect negotiation" pattern so simultaneous offers (glare) and ICE restarts
 * resolve without duplicate connections. Media never touches the server; Socket.IO only
 * carries the SDP/ICE messages passed in through `send`.
 *
 * Interface (keep this when swapping in an SFU such as LiveKit):
 *   connectTo(userId), handleSignal(event, payload), replaceTrack(kind, track),
 *   closePeer(userId), closeAll()
 */
export class MeshTransport {
  constructor({ selfId, iceServers, getLocalStream, send, onRemoteStream, onPeerState, maxVideoBitrate = 2_500_000 }) {
    this.selfId = String(selfId);
    this.iceServers = iceServers;
    this.getLocalStream = getLocalStream;
    this.send = send;
    this.onRemoteStream = onRemoteStream;
    this.onPeerState = onPeerState;
    this.maxVideoBitrate = maxVideoBitrate;
    this.peers = new Map();
  }

  has(userId) { return this.peers.has(String(userId)); }

  _create(userId) {
    if (this.peers.has(userId)) return this.peers.get(userId);
    const pc = new RTCPeerConnection({ iceServers: this.iceServers });
    const peer = { pc, userId, polite: this.selfId < userId, makingOffer: false, ignoreOffer: false, queued: [], tracksAdded: false, stream: null, restartTimer: null };
    this.peers.set(userId, peer);

    pc.onicecandidate = ({ candidate }) => {
      if (candidate) this.send('webrtc:ice-candidate', { to: userId, candidate: candidate.toJSON() });
    };
    pc.ontrack = ({ streams, track }) => {
      let stream = streams[0];
      if (!stream) { peer.stream ??= new MediaStream(); stream = peer.stream; stream.addTrack(track); }
      this.onRemoteStream(userId, stream);
    };
    pc.onnegotiationneeded = async () => {
      try {
        peer.makingOffer = true;
        await pc.setLocalDescription();
        this.send('webrtc:offer', { to: userId, sdp: pc.localDescription.sdp });
      } catch (err) {
        console.warn('negotiation failed', err);
      } finally {
        peer.makingOffer = false;
      }
    };
    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      clearTimeout(peer.restartTimer);
      if (state === 'connected') this.onPeerState(userId, 'connected');
      else if (state === 'connecting' || state === 'new') this.onPeerState(userId, 'connecting');
      else if (state === 'disconnected') {
        this.onPeerState(userId, 'reconnecting');
        peer.restartTimer = setTimeout(() => { if (pc.connectionState === 'disconnected') pc.restartIce(); }, 4000);
      } else if (state === 'failed') {
        this.onPeerState(userId, 'reconnecting');
        pc.restartIce(); // triggers renegotiation with fresh ICE credentials
        peer.restartTimer = setTimeout(() => { if (pc.connectionState === 'failed') this.onPeerState(userId, 'failed'); }, 12000);
      } else if (state === 'closed') this.onPeerState(userId, 'closed');
    };
    return peer;
  }

  _addLocalTracks(peer) {
    if (peer.tracksAdded) return;
    peer.tracksAdded = true;
    const stream = this.getLocalStream();
    stream?.getTracks().forEach((track) => peer.pc.addTrack(track, stream));
    this.tuneBitrate();
  }

  /** Called by the participant who joins: offers to someone already in the call. */
  connectTo(userId) {
    userId = String(userId);
    if (this.peers.has(userId)) return; // never create a duplicate connection for the same pair
    this.onPeerState(userId, 'connecting');
    this._addLocalTracks(this._create(userId)); // adding tracks fires negotiationneeded -> offer
  }

  async handleSignal(event, { from, sdp, candidate }) {
    from = String(from);
    if (event === 'webrtc:offer') return this._onOffer(from, sdp);
    const peer = this.peers.get(from);
    if (!peer) return undefined;
    if (event === 'webrtc:answer') {
      await peer.pc.setRemoteDescription({ type: 'answer', sdp });
      return this._flush(peer);
    }
    if (event === 'webrtc:ice-candidate') {
      if (!peer.pc.remoteDescription) { peer.queued.push(candidate); return undefined; }
      try { await peer.pc.addIceCandidate(candidate); } catch (err) { if (!peer.ignoreOffer) console.warn('ICE candidate rejected', err); }
    }
    return undefined;
  }

  async _onOffer(from, sdp) {
    const peer = this._create(from);
    const { pc } = peer;
    const collision = peer.makingOffer || pc.signalingState !== 'stable';
    peer.ignoreOffer = !peer.polite && collision;
    if (peer.ignoreOffer) return;
    this.onPeerState(from, 'connecting');
    await pc.setRemoteDescription({ type: 'offer', sdp });
    this._addLocalTracks(peer);
    await pc.setLocalDescription();
    this.send('webrtc:answer', { to: from, sdp: pc.localDescription.sdp });
    await this._flush(peer);
  }

  async _flush(peer) {
    const queued = peer.queued.splice(0);
    for (const c of queued) { try { await peer.pc.addIceCandidate(c); } catch { /* stale candidate */ } }
  }

  /** Mesh multiplies upload cost by the number of peers, so cap per-peer bitrate as the call grows. */
  tuneBitrate() {
    const n = this.peers.size;
    const maxBitrate = n <= 1 ? this.maxVideoBitrate : n === 2 ? 1_200_000 : 800_000;
    for (const { pc } of this.peers.values()) {
      for (const sender of pc.getSenders()) {
        if (sender.track?.kind !== 'video') continue;
        const params = sender.getParameters();
        if (!params.encodings?.length) params.encodings = [{}];
        params.encodings[0].maxBitrate = maxBitrate;
        sender.setParameters(params).catch(() => {});
      }
    }
  }

  async replaceTrack(kind, track) {
    await Promise.all([...this.peers.values()].map(async ({ pc }) => {
      const sender = pc.getSenders().find((s) => s.track?.kind === kind);
      if (sender) await sender.replaceTrack(track);
    }));
  }

  closePeer(userId) {
    const peer = this.peers.get(String(userId));
    if (!peer) return;
    clearTimeout(peer.restartTimer);
    peer.pc.onicecandidate = peer.pc.ontrack = peer.pc.onnegotiationneeded = peer.pc.onconnectionstatechange = null;
    peer.pc.close();
    this.peers.delete(String(userId));
    this.tuneBitrate();
  }

  closeAll() { [...this.peers.keys()].forEach((id) => this.closePeer(id)); }
}
