import { useEffect } from 'react';

/** Soft two-tone ring generated with WebAudio (no audio files needed). Browsers may block it until the page has had a click. */
export function useRingtone(active) {
  useEffect(() => {
    if (!active) return undefined;
    let ctx;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return undefined; }
    const beep = (freq, start, dur) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + dur + 0.05);
    };
    const ring = () => { ctx.resume?.().catch(() => {}); beep(440, 0, 0.35); beep(554, 0.4, 0.35); };
    ring();
    const timer = setInterval(ring, 2500);
    return () => { clearInterval(timer); ctx.close().catch(() => {}); };
  }, [active]);
}
