// The screenshot scenes behind ?shot=title|play|hazard|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (jump the oven and fence in time, slide under the knife, hide
// in a haystack when the farmer is close, chase the corn), so the frame is what a
// short game really looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, KIND_FENCE, KIND_HAYSTACK, KIND_KNIFE, KIND_OVEN } from './state.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = 1 / 30;
const TITLE_SECONDS = 6;
const PLAY_SECONDS = 24;
const HAZARD_LIMIT_SECONDS = 120;
const END_LIMIT_SECONDS = 600;

/** The nearest threatening entity of a kind ahead of the turkey, or null. A knife
 * counts until it has fully passed the turkey (its tail is still overhead). */
function nearestThreat(state, kinds, maxDist) {
  const p = state.player;
  let best = null;
  for (const e of state.entities) {
    if (!e.active || !kinds.includes(e.kind)) continue;
    const dist = e.x - (p.x + p.width);
    const minDist = kinds.includes(KIND_KNIFE) ? -170 : -20;
    if (dist < minDist || dist > maxDist) continue;
    if (!best || e.x < best.x) best = e;
  }
  return best;
}

/** The autopilot: one decision per step, in plain sight. */
export function autopilot(state, skill) {
  const p = state.player;
  const speed = state.speed;
  const oven = nearestThreat(state, [KIND_OVEN, KIND_FENCE], 320);
  const knife = nearestThreat(state, [KIND_KNIFE], 340);
  const hay = nearestThreat(state, [KIND_HAYSTACK], 160);
  const input = { jump: false, slide: false, hide: false };
  // A clumsy pilot (skill 0) reacts late and never hides; a sharp one (skill 1)
  // jumps early, slides under knives and ducks into haystacks.
  const jumpAt = 100 + skill * 20;
  const slideAt = 150 + skill * 60;
  for (const e of state.entities) {
    if (!e.active) continue;
    const d = e.x - (p.x + p.width);
    // A knife overhead rules out jumping: slide under it first, jump after.
    if (e.kind === KIND_KNIFE && d > -20 && d < 360) input.slide = true;
  }
  if (!input.slide) {
    for (const e of state.entities) {
      if (!e.active) continue;
      const d = e.x - (p.x + p.width);
      if ((e.kind === KIND_OVEN || e.kind === KIND_FENCE) && d > -20 && d < jumpAt && p.grounded) input.jump = true;
    }
  }
  if (hay && state.farmerGap < 170 + skill * 60) input.hide = true;
  return input;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show. title: attract mode behind the title. play: a clean run
 * with corn eaten and hazards dodged. hazard: a run that takes a hit, frozen
 * on the stumble with the farmer lunging in. end: a clumsy run that gets caught.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'hazard' && name !== 'end') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) world.step(STEP, { jump: false, slide: false, hide: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      if (world.step(STEP, autopilot(world.state, 1), false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'hazard') {
    // Sharp pilot, but the knives get faster than it: play until the first hit.
    let hitAt = -1;
    for (let i = 0; i < HAZARD_LIMIT_SECONDS / STEP; i += 1) {
      const events = world.step(STEP, autopilot(world.state, 0.45), false);
      if (events & EVENT_OVER) break;
      if (hitAt < 0 && world.state.player.hitFlash > 0) hitAt = i;
      if (hitAt >= 0 && i - hitAt > 12) break; // a few frames into the stumble
    }
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  // end: the clumsy pilot gets caught.
  for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
    if (world.step(STEP, autopilot(world.state, 0), false) & EVENT_OVER) break;
  }
  return { screen: SCREEN_OVER, best: Math.floor(world.state.score) };
}
