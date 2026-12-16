/**
 * Turns recognised gesture labels into a short, natural sentence.
 * This is a fixed phrase table, so the same signs always give the same sentence.
 */
const SKIP = new Set(['No_Gesture']);

const ALONE = {
  Hello: 'Hello!',
  Greetings: 'Greetings!',
  Happy: 'I am happy.',
  Help: 'I need help.',
  Hurts: 'It hurts.',
  Call_me: 'Please call me.',
  I_Love_You: 'I love you.',
  I_Hate_You: 'I hate you.',
  Me: 'Me.',
  You: 'You.',
  Yes: 'Yes.',
  No: 'No.',
  Perfect: 'Perfect!',
  Please: 'Please.',
  Sit: 'Please sit down.',
  Stand_Up: 'Please stand up.',
  Stop: 'Please stop.',
};

const AFTER_ME = {
  Happy: 'I am happy.',
  Help: 'I need help.',
  Hurts: 'I am in pain.',
  Sit: 'I will sit down.',
  Stand_Up: 'I will stand up.',
  Stop: 'I want to stop.',
  Yes: 'Yes, I do.',
  No: "No, I don't.",
};

const AFTER_YOU = {
  Happy: 'You look happy.',
  Help: 'Can you help me?',
  Hurts: 'Are you in pain?',
  Sit: 'Please sit down.',
  Stand_Up: 'Please stand up.',
  Stop: 'Please stop.',
  Yes: 'Yes, you are.',
  No: 'No, you are not.',
  Perfect: 'You are perfect.',
  Call_me: 'Please call me.',
};

const AFTER_PLEASE = {
  Help: 'Please help me.',
  Sit: 'Please sit down.',
  Stand_Up: 'Please stand up.',
  Stop: 'Please stop.',
  Call_me: 'Please call me.',
};

const normalise = (label) => String(label).trim().replace(/\s+/g, '_');

/** @param {string[]} labels gesture names in the order they were signed ("Stand Up" and "Stand_Up" both work) */
export function buildSentence(labels) {
  const seq = [];
  for (const raw of labels) {
    const l = normalise(raw);
    if (SKIP.has(l) || !Object.hasOwn(ALONE, l)) continue;
    if (seq[seq.length - 1] !== l) seq.push(l);
  }
  const out = [];
  for (let i = 0; i < seq.length; i += 1) {
    const a = seq[i];
    const b = seq[i + 1];
    let phrase;
    if (b) {
      if (a === 'Me') phrase = AFTER_ME[b];
      else if (a === 'You') phrase = AFTER_YOU[b];
      else if (a === 'Please') phrase = AFTER_PLEASE[b];
    }
    if (phrase) i += 1;
    out.push(phrase ?? ALONE[a]);
  }
  return out.filter((s, i) => s !== out[i - 1]).join(' ');
}