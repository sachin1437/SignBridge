import { RecognitionProvider } from './RecognitionProvider.js';
import { IslClassifier } from './classifier.js';
import { frameFeatures } from './features.js';

const WASM_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm';

const defaults = {
  modelUrl: '/models/isl-model.json',
  handModelUrl: '/models/hand_landmarker.task',
  wasmBase: WASM_BASE,
  fps: 15,
  minConfidence: 0.7, // below this a frame counts as "unsure" and is ignored
  windowSize: 8, // frames looked at for the vote
  minVotes: 6, // votes needed inside the window to accept a gesture
  holdMs: 400, // gesture must stay stable this long before it is reported
  clearMs: 900, // no hands for this long resets the gesture so it can be repeated
  silentLabels: ['No_Gesture'], // recognised, but reported as idle instead of a caption
};

export const prettyLabel = (l) => l.replace(/_/g, ' ');

/**
 * Runs MediaPipe hand landmarks and the exported classifier in the browser on the local stream.
 * Emits RecognitionResult objects (see docs/ai-integration.md). Video never leaves the device.
 */
export class MediaPipeIslProvider extends RecognitionProvider {
  constructor(options = {}) {
    super();
    this.opt = { ...defaults, ...options };
    this.running = false;
  }

  async start({ stream, sessionId, participantId, onResult }) {
    await this.stop();
    const emit = (status, extra = {}) =>
      onResult({ status, timestamp: Date.now(), sessionId, participantId, text: '', ...extra });
    try {
      emit('processing');
      const [{ FilesetResolver, HandLandmarker }, model] = await Promise.all([
        import('@mediapipe/tasks-vision'),
        fetch(this.opt.modelUrl).then((r) => {
          if (!r.ok) throw new Error(`Gesture model not found at ${this.opt.modelUrl}`);
          return r.json();
        }),
      ]);
      this.clf = new IslClassifier(model);
      const fileset = await FilesetResolver.forVisionTasks(this.opt.wasmBase);
      this.landmarker = await HandLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: this.opt.handModelUrl },
        runningMode: 'VIDEO',
        numHands: 2,
      });
      this.video = document.createElement('video');
      this.video.muted = true;
      this.video.playsInline = true;
      this.video.srcObject = new MediaStream(stream.getVideoTracks());
      await this.video.play();
    } catch (err) {
      emit('error', { text: err.message });
      await this.stop();
      return;
    }

    this.running = true;
    const o = this.opt;
    const win = [];
    let current = null;
    let candidate = null;
    let candidateSince = 0;
    let lastHands = performance.now();
    let lastRun = 0;
    let lastTs = -1;
    emit('idle');

    const tick = (now) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(tick);
      if (now - lastRun < 1000 / o.fps || this.video.readyState < 2) return;
      lastRun = now;
      const ts = Math.max(now, lastTs + 1);
      lastTs = ts;
      const res = this.landmarker.detectForVideo(this.video, ts);
      const hands = res.landmarks || [];
      // Left/Right label per hand, used to pick the feature slot exactly as in training.
      const sides = (res.handedness ?? res.handednesses ?? []).map((c) => c?.[0]?.categoryName ?? '');

      if (!hands.length) {
        o.onDebug?.({ nHands: 0 });
        win.length = 0;
        candidate = null;
        if (current && now - lastHands > o.clearMs) {
          current = null;
          emit('idle');
        }
        return;
      }
      lastHands = now;
      const { label, confidence } = this.clf.predict(frameFeatures(hands, sides));
      o.onDebug?.({ nHands: hands.length, sides, label, confidence });
      win.push(confidence >= o.minConfidence ? label : null);
      if (win.length > o.windowSize) win.shift();

      const votes = {};
      win.forEach((l) => { if (l) votes[l] = (votes[l] || 0) + 1; });
      const top = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
      if (!top || top[1] < o.minVotes) {
        candidate = null;
        return;
      }
      const [stable] = top;
      if (stable !== candidate) {
        candidate = stable;
        candidateSince = now;
      }
      if (now - candidateSince >= o.holdMs && stable !== current) {
        current = stable;
        if (o.silentLabels.includes(stable)) emit('idle');
        else emit('result', { text: prettyLabel(stable), confidence });
      }
    };
    this.raf = requestAnimationFrame(tick);
  }

  async stop() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
    this.landmarker?.close?.();
    this.landmarker = null;
    if (this.video) {
      this.video.pause();
      this.video.srcObject = null;
      this.video = null;
    }
  }
}