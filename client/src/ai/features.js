// Port of ml/features.py. Keep the two identical: tests compare their outputs.
export const N_LM = 21;
export const HAND_DIM = N_LM * 3;
export const FEATURE_DIM = 2 * HAND_DIM;

function handVector(lm) {
  const [wx, wy, wz] = [lm[0].x, lm[0].y, lm[0].z ?? 0];
  // Same scaling as the study: 3D distance from the wrist to the middle-finger base (landmark 9).
  const scale = Math.hypot(lm[9].x - wx, lm[9].y - wy, (lm[9].z ?? 0) - wz);
  if (scale < 1e-6) return null;
  const v = new Float32Array(HAND_DIM);
  lm.forEach((p, i) => {
    v[i * 3] = (p.x - wx) / scale;
    v[i * 3 + 1] = (p.y - wy) / scale;
    v[i * 3 + 2] = ((p.z ?? 0) - wz) / scale;
  });
  return v;
}

// The study put the hand MediaPipe labels Right in slot 0 and the one labelled Left in slot 1.
const SLOT_OF_SIDE = { Right: 0, Left: 1 };

/** Picks the feature slot for each of at most two hands. Ties and missing labels fall back to wrist x. */
export function assignSlots(hands, sides = []) {
  const hs = hands.slice(0, 2);
  const pref = hs.map((_, i) => SLOT_OF_SIDE[sides[i]]);
  if (hs.length === 1) return [[pref[0] ?? 0, hs[0]]];
  if (hs.length === 2 && pref[0] !== undefined && pref[1] !== undefined && pref[0] !== pref[1]) {
    return [[pref[0], hs[0]], [pref[1], hs[1]]];
  }
  const order = hs.map((_, i) => i).sort((a, b) => hs[a][0].x - hs[b][0].x);
  return order.map((i, slot) => [slot, hs[i]]);
}

/**
 * hands: array of landmark lists ([{x,y,z} x 21]), 0 to 2 items.
 * sides: MediaPipe handedness label for each hand ("Left" or "Right"), in the same order.
 */
export function frameFeatures(hands, sides = []) {
  const out = new Float32Array(FEATURE_DIM);
  assignSlots(hands, sides).forEach(([slot, h]) => {
    const v = handVector(h);
    if (v) out.set(v, slot * HAND_DIM);
  });
  return out;
}