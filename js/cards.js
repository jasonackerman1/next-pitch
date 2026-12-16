// Player cards: one collectible card per character (Modern Chrome style, mockup in
// _brand/mockups/player-card-rally.html). Pure functions over the gameIq state, so the
// results screen can compare before and after a lesson the same way badges do.
//
// Tiers, lowest to highest (Jay's order, 2026-12-16):
//   locked  — learn UNLOCK_AT of the character's situations (box 1+) to unlock it
//   base    — unlocked
//   gold    — he played that character's cards while on a GOLD_STREAK-day streak (saved in
//             gameIq.cards, so it stays gold if the streak later breaks)
//   holo    — every situation in the character's units mastered (the top card)
// Skip is the free starter card: always unlocked, and he counts every unit.
//
// IQ on the card = 80 at zero progress, up to 150 when everything is mastered (steps / max steps).

import { IQ_UNITS } from './iq-content.js';
import { UNIT_SPEAKER } from './cast.js';

export const UNLOCK_AT = 5;
export const GOLD_STREAK = 7;
const MASTERED_BOX = 4;
const IQ_MIN = 80;
const IQ_MAX = 150;

/** Characters whose full stadium scene is drawn (img/cards/<id>.webp). The rest show their
 *  pose on the chrome card until their scene is added. */
export const HAS_SCENE = new Set(['rally', 'skip', 'sunny', 'bomber', 'moss', 'stretch', 'pop', 'frank']);

// Card order, numbers, colors and the back-of-card scouting report.
// Scouting reports approved by Jay (2026-12-16).
export const CARDS = [
  { id: 'skip', name: 'Skip', no: 1, color: '#1e40af', sub: 'Team Captain', starter: true,
    scout: 'The captain. Always knows the count, the outs and where the next play goes. First one to say "Heads up!"' },
  { id: 'sunny', name: 'Sunny', no: 2, color: '#e6392d', sub: 'Awareness · Reset',
    scout: 'Cool as a sunflower seed. Takes a breath before every pitch and never lets one bad play turn into two.' },
  { id: 'bomber', name: 'Bomber', no: 3, color: '#f08a24', sub: 'Count Smarts · Hitter\'s IQ',
    scout: 'Hunts his pitch on 2-0 and 3-1. Knows when to swing big and when to just put it in play.' },
  { id: 'moss', name: 'Moss', no: 4, color: '#2fa84f', sub: 'Outfield',
    scout: 'Lives at the wall. Hits the cutoff man every time and has robbed more homers than anyone in the league.' },
  { id: 'stretch', name: 'Stretch', no: 5, color: '#12a594', sub: 'First Base',
    scout: 'Longest reach on the team. Gets to the bag first, waits to see the throw, then stretches.' },
  { id: 'pop', name: 'Pop', no: 6, color: '#0ea5e9', sub: 'Up the Middle · Around the Diamond',
    scout: 'Bouncy and quick. Always knows who covers second, and never misses the cutoff call.' },
  { id: 'rally', name: 'Rally', no: 7, color: '#2f6fe0', sub: 'Baserunning · Leads & Steals',
    scout: 'Reads the outfielder\'s feet before he takes off. Never gets doubled off on a line drive.' },
  { id: 'frank', name: 'Frank', no: 8, color: '#8b5cf6', sub: 'Know the Rules',
    scout: 'Knows the rulebook cold. Infield fly, dropped third strike, obstruction: ask Frank.' },
];

const TIER_RANK = { locked: 0, base: 1, gold: 2, holo: 3 };

function unitsFor(cardId) {
  if (cardId === 'skip') return IQ_UNITS;
  return IQ_UNITS.filter((u) => UNIT_SPEAKER[u.id] === cardId);
}

function box(iq, id) {
  return Math.min(MASTERED_BOX, iq.concepts?.[id]?.box || 0);
}

/** Everything the app shows for one card. */
export function cardState(iq, card) {
  const concepts = unitsFor(card.id).flatMap((u) => u.concepts);
  const total = concepts.length;
  const learned = concepts.filter((c) => box(iq, c.id) >= 1).length;
  const mastered = concepts.filter((c) => box(iq, c.id) >= MASTERED_BOX).length;
  const steps = concepts.reduce((sum, c) => sum + box(iq, c.id), 0);
  const maxSteps = total * MASTERED_BOX;
  const unlocked = !!card.starter || learned >= UNLOCK_AT;
  let tier = 'locked';
  if (unlocked) tier = total > 0 && mastered === total ? 'holo' : iq.cards?.[card.id]?.gold ? 'gold' : 'base';
  const progress = maxSteps ? steps / maxSteps : 0;
  return {
    ...card,
    total,
    learned,
    mastered,
    unlocked,
    tier,
    progress,
    iq: Math.round(IQ_MIN + (IQ_MAX - IQ_MIN) * progress),
  };
}

export function allCards(iq) {
  return CARDS.map((c) => cardState(iq, c));
}

/** Cards that moved up a tier between two gameIq states (locked→base, →gold, →holo). */
export function cardUpgrades(before, after) {
  const was = Object.fromEntries(allCards(before).map((c) => [c.id, c.tier]));
  return allCards(after).filter((c) => TIER_RANK[c.tier] > TIER_RANK[was[c.id]]);
}

/** Call right after applyLesson: if he's on a GOLD_STREAK-day streak, every unlocked card
 *  whose cards he just played goes gold for good. Mutates and returns iq. */
export function awardGold(iq, answers, today) {
  if ((iq.streak || 0) < GOLD_STREAK || iq.lastPlayed !== today || !answers.length) return iq;
  const played = new Set(answers.map((a) => a.conceptId));
  iq.cards = { ...(iq.cards || {}) };
  for (const card of CARDS) {
    const s = cardState(iq, card);
    if (!s.unlocked || iq.cards[card.id]?.gold) continue;
    const ids = unitsFor(card.id).flatMap((u) => u.concepts.map((c) => c.id));
    if (ids.some((id) => played.has(id))) iq.cards[card.id] = { gold: today };
  }
  return iq;
}

/** Art for a card: the full scene, or the character's pose on the chrome background. */
export function cardArt(cardId) {
  if (HAS_SCENE.has(cardId)) return { scene: `img/cards/${cardId}.webp` };
  if (cardId === 'skip') return { pose: 'img/skip/pose-primary.webp' };
  return { pose: `img/cards/${cardId}-pose.webp` };
}

/** Face for the back of the card. */
export function cardFace(cardId) {
  return cardId === 'skip' ? 'img/skip/head-happy.webp' : `img/cast/${cardId}/head-talk.webp`;
}
