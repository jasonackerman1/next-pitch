// Prints every line the app reads aloud, as JSON { cast, lines: [{ key, text, speaker }] },
// for tools/make_voice.py. Keys: <conceptId>:<variant>:q (the question),
// <conceptId>:<variant>:c<i> (choice i, original order), <conceptId>:why (the explanation),
// line:<name> for Skip's shared bits, and <speaker>|line:<name> for another character's copy.
import { IQ_UNITS } from '../js/iq-content.js';
import { VOICE_LINES } from '../js/voice.js';
import { CAST, CARD_LINES, speakerForUnit, lineKey } from '../js/cast.js';

const lines = [];
for (const [name, text] of Object.entries(VOICE_LINES)) lines.push({ key: `line:${name}`, text, speaker: 'skip' });
const speakers = new Set();
for (const u of IQ_UNITS) {
  const speaker = speakerForUnit(u.id);
  speakers.add(speaker);
  for (const c of u.concepts) {
    lines.push({ key: `${c.id}:why`, text: c.why, speaker });
    c.variants.forEach((v, i) => {
      lines.push({ key: `${c.id}:${i}:q`, text: v.prompt, speaker });
      const choices = v.ask ? v.targets.map((t) => t.label) : v.choices;
      if (typeof v.tf !== 'boolean') choices.forEach((ch, j) => lines.push({ key: `${c.id}:${i}:c${j}`, text: ch, speaker }));
    });
  }
}
for (const speaker of speakers) {
  if (speaker === 'skip') continue;
  for (const name of CARD_LINES) lines.push({ key: lineKey(speaker, name), text: VOICE_LINES[name], speaker });
}
console.log(JSON.stringify({ cast: CAST, lines }));
