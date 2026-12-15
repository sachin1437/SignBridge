import { describe, it, expect } from 'vitest';
import fixture from './__fixtures__/parity.json';
import { frameFeatures, FEATURE_DIM, HAND_DIM } from './features.js';
import { IslClassifier } from './classifier.js';
import model from './__fixtures__/parity-model.json';

describe('JS matches the Python pipeline', () => {
  const clf = new IslClassifier(model);
  fixture.cases.forEach((c, i) => {
    it(`case ${i}: features and probabilities agree`, () => {
      const f = frameFeatures(c.hands, c.sides);
      f.forEach((v, j) => expect(v).toBeCloseTo(c.features[j], 4));
      const { probs } = clf.predict(f);
      probs.forEach((p, j) => expect(p).toBeCloseTo(c.probs[j], 3));
    });
  });
  it('returns zeros for no hands', () => {
    expect(frameFeatures([]).every((v) => v === 0)).toBe(true);
  });

  const hand = (dx) => Array.from({ length: 21 }, (_, i) => ({ x: 0.5 + dx + i * 0.01, y: 0.5 + i * 0.02, z: 0 }));
  const slotUsed = (f, slot) => f.slice(slot * HAND_DIM, (slot + 1) * HAND_DIM).some((v) => v !== 0);

  it('puts a Right hand in slot 0 and a Left hand in slot 1', () => {
    const right = frameFeatures([hand(0)], ['Right']);
    const left = frameFeatures([hand(0)], ['Left']);
    expect([slotUsed(right, 0), slotUsed(right, 1)]).toEqual([true, false]);
    expect([slotUsed(left, 0), slotUsed(left, 1)]).toEqual([false, true]);
    expect(right.length).toBe(FEATURE_DIM);
  });

  it('orders two hands by label, not by detection order', () => {
    const a = frameFeatures([hand(0.2), hand(-0.2)], ['Left', 'Right']);
    const b = frameFeatures([hand(-0.2), hand(0.2)], ['Right', 'Left']);
    a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 6));
  });

  it('falls back to left-to-right when labels match or are missing', () => {
    const a = frameFeatures([hand(0.2), hand(-0.2)], ['Right', 'Right']);
    const b = frameFeatures([hand(-0.2), hand(0.2)]);
    a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 6));
  });
});