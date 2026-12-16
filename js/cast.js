// Who reads which cards. Each unit has a character who reads its questions, reacts to the
// answer and explains it; Skip hosts everything else (home, results, rank-ups) and reads any
// unit not listed here. Voices are free Microsoft neural voices (tools/make_voice.py).
//
// To add a character: art in img/cast/<id>/ (tools/process_art.py), an entry in CAST, and
// its units in UNIT_SPEAKER. Then run tools/make_voice.py.

export const CAST = {
  skip: { name: 'Skip', voice: 'en-US-AndrewNeural', rate: '+6%', pitch: '+0Hz' },
  moonshot: { name: 'Moonshot', voice: 'en-US-RogerNeural', rate: '+8%', pitch: '+0Hz' },
  rally: { name: 'Rally', voice: 'en-US-GuyNeural', rate: '+15%', pitch: '+20Hz' },
  frank: { name: 'Frank', voice: 'en-US-SteffanNeural', rate: '+0%', pitch: '+0Hz' },
  moss: { name: 'Moss', voice: 'en-US-ChristopherNeural', rate: '-6%', pitch: '-12Hz' },
  pop: { name: 'Pop', voice: 'en-US-BrianNeural', rate: '+12%', pitch: '+10Hz' },
  stretch: { name: 'Stretch', voice: 'en-IE-ConnorNeural', rate: '+6%', pitch: '+0Hz' },
  sunny: { name: 'Sunny', voice: 'en-US-AvaNeural', rate: '+0%', pitch: '+0Hz' },
};

/** Unit id → character id. Units not listed are Skip's. */
export const UNIT_SPEAKER = {
  u2: 'moonshot', // Count Smarts
  u11: 'moonshot', // Hitter's IQ
  u7: 'rally', // Baserunning
  u8: 'rally', // Leads & Steals
  u3: 'moss', // Outfield
  u9: 'frank', // Know the Rules
  u5: 'pop', // Up the Middle
  u6: 'pop', // Around the Diamond
  u4: 'stretch', // First Base
  u1: 'sunny', // Awareness
  u10: 'sunny', // Reset
};

/** Shared lines a character says during a card, so each one records its own copy. */
export const CARD_LINES = ['A', 'B', 'C', 'D', 'E', 'F', 'true', 'false', 'right-0', 'right-1', 'right-2', 'right-3', 'right-4', 'out', 'inning', 'notQuite', 'answerIs'];

export function speakerForUnit(unitId) {
  return UNIT_SPEAKER[unitId] || 'skip';
}

/** Manifest key for a shared line in a given character's voice. Skip's keep their old keys. */
export function lineKey(speaker, name) {
  return !speaker || speaker === 'skip' ? `line:${name}` : `${speaker}|line:${name}`;
}
