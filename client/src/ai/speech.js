import { useCallback, useEffect, useState } from 'react';

/**
 * Text to speech using the voices installed on the device that is playing it.
 * Picks the most natural English voice it can find and remembers the choice on this browser.
 */
const STORE_KEY = 'signbridge.voice';
const FEMALE = /\b(female|aria|jenny|zira|samantha|susan|hazel|libby|sonia|neerja|heera|veena|karen|moira|tessa|serena|ava|emma|allison)\b|google us english/i;
const MALE = /\b(male|guy|ryan|davis|david|mark|george|prabhat|ravi|hemant|rishi|daniel|alex|fred|james|thomas|eric)\b/i;

export const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

const genderOf = (v) => (FEMALE.test(v.name) ? 'female' : MALE.test(v.name) ? 'male' : 'unknown');

function readPrefs() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    return { gender: saved.gender === 'male' ? 'male' : 'female', voiceURI: typeof saved.voiceURI === 'string' ? saved.voiceURI : '' };
  } catch {
    return { gender: 'female', voiceURI: '' };
  }
}
let prefs = readPrefs();
const savePrefs = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(prefs)); } catch { /* storage can be blocked */ } };

function score(v, gender) {
  let s = 0;
  if (/natural|neural|online/i.test(v.name)) s += 60; // the smooth, human-sounding voices
  if (/google/i.test(v.name)) s += 30;
  if (/^en-(IN|US|GB)/i.test(v.lang)) s += 10;
  if (genderOf(v) === gender) s += 40;
  if (/espeak|compact|novelty/i.test(v.name)) s -= 50;
  return s;
}

export function pickVoice(voices, { gender, voiceURI }) {
  const english = voices.filter((v) => /^en/i.test(v.lang));
  const pool = english.length ? english : voices;
  const chosen = voiceURI && pool.find((v) => v.voiceURI === voiceURI);
  if (chosen) return chosen;
  return [...pool].sort((a, b) => score(b, gender) - score(a, gender))[0];
}

export function speakText(text) {
  if (!supported || !text) return;
  const synth = window.speechSynthesis;
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = pickVoice(synth.getVoices(), prefs);
  if (voice) { utterance.voice = voice; utterance.lang = voice.lang; }
  utterance.rate = 0.95; // a little slower than default, which sounds less rushed
  utterance.pitch = 1;
  synth.cancel();
  synth.speak(utterance);
}

/** State for the voice settings panel. */
export function useVoicePrefs() {
  const [voices, setVoices] = useState([]);
  const [state, setState] = useState(prefs);

  useEffect(() => {
    if (!supported) return undefined;
    const synth = window.speechSynthesis;
    const load = () => setVoices(synth.getVoices().filter((v) => /^en/i.test(v.lang)));
    load();
    synth.addEventListener('voiceschanged', load); // Chrome fills the list in after the page loads
    return () => synth.removeEventListener('voiceschanged', load);
  }, []);

  const update = useCallback((patch) => {
    prefs = { ...prefs, ...patch };
    savePrefs();
    setState(prefs);
  }, []);

  const current = pickVoice(voices, state);
  return {
    supported,
    voices,
    gender: state.gender,
    voiceURI: current?.voiceURI ?? '',
    setGender: (g) => update({ gender: g, voiceURI: '' }),
    setVoice: (uri) => update({ voiceURI: uri }),
    test: () => speakText('Hello, this is SignBridge. I am happy to talk with you.'),
  };
}