// Gobble Run — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast one),
// and the renderer paints what is there. The game moves between four screens:
// title, play, paused and end (caught or escaped).
//
// ?seed=N fixes the spawn pattern. ?shot=title|play|hazard|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_DISTANCE_KEY, BEST_KEY, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CAUGHT, EVENT_ESCAPED, EVENT_HIDE, EVENT_HIT, EVENT_OVER, EVENT_PICKUP } from './state.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readNumber(key) {
  try {
    return Number.parseInt(window.localStorage.getItem(key) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveNumber(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readNumber(BEST_KEY);
  let bestDistance = readNumber(BEST_DISTANCE_KEY);
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    audio.click();
    audio.gobble();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.startMusic();
    announce(`Playing. ${LIVES} lives. Run 1200 metres to the forest.`);
  }

  function endGame(escaped) {
    screen = SCREEN_OVER;
    audio.stopMusic();
    if (escaped) audio.escape();
    else audio.caught();
    if (Math.floor(world.state.score) > best) {
      best = Math.floor(world.state.score);
      saveNumber(BEST_KEY, best);
    }
    if (Math.floor(world.state.distance) > bestDistance) {
      bestDistance = Math.floor(world.state.distance);
      saveNumber(BEST_DISTANCE_KEY, bestDistance);
    }
    announce(escaped
      ? `Escaped! Score ${Math.floor(world.state.score)}. The turkey is free.`
      : `Caught. Score ${Math.floor(world.state.score)}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.stopMusic();
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      audio.startMusic();
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { jump: false, slide: false, hide: false }, true);
      return;
    }
    const held = input.read();
    held.hide = input.takeHide();
    const before = world.state.player;
    const wasGrounded = before.grounded;
    const events = world.step(STEP, held, false);
    if (held.jump && wasGrounded) audio.jump();
    if (held.slide && wasGrounded) audio.slide();
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_HIDE) { audio.hide(); announce('Hidden in the haystack!'); }
    if (events & EVENT_HIT) {
      audio.hit();
      audio.shout();
      announce(world.state.lives === 1 ? 'Hit. 1 life left — the farmer is right behind you!' : `Hit. ${world.state.lives} lives left.`);
    }
    if (events & EVENT_OVER) endGame((events & EVENT_ESCAPED) !== 0);
    else if (events & EVENT_CAUGHT) { audio.shout(); announce('Caught by the farmer!'); }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, bestDistance);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
