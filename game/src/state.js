// Gobble Run — the world: a side-scrolling escape. The turkey auto-runs to the
// right while the world scrolls left; the farmer chases from behind and closes in
// whenever the turkey stumbles. Jump the oven and the fence, slide under the flying
// carving knife, duck into a haystack to shake the farmer off, and eat corn on the
// way. Reach 1200 m and the turkey is free; lose all 3 lives and it is dinner.
// Pure logic: no DOM, no audio, so Node can drive a full playthrough headlessly.
import {
  ESCAPE_DISTANCE, FARMER, FIELD, LIVES, PLAYER, POOL_SIZE, PX_PER_METRE,
  SCORES, SPEED, SPAWN, STAGES,
} from './config.js';

export const KIND_CORN = 'corn';
export const KIND_FEATHER = 'feather';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_FENCE = 'fence';
export const KIND_HAYSTACK = 'haystack';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_CAUGHT = 8;
export const EVENT_OVER = 16;
export const EVENT_HIDE = 32;

const GRAVITY = PLAYER.gravity;

/** Stage index (0 farmyard, 1 barn, 2 kitchen) for a distance in metres. */
export function stageFor(distance) {
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distance < STAGES[i].until) return i;
  }
  return STAGES.length - 1;
}

export function stageName(distance) {
  return STAGES[stageFor(distance)].name;
}

/** Current scroll speed in px/s: faster the deeper into the escape. */
export function runSpeed(distance) {
  return Math.min(SPEED.max, SPEED.base + SPEED.perStage * stageFor(distance));
}

function makeEntity() {
  return { kind: KIND_CORN, x: 0, y: 0, width: 0, height: 0, speed: 0, active: false, passed: false, bob: 0 };
}

export function createWorld(random) {
  const state = {
    score: 0,
    distance: 0,
    lives: LIVES,
    time: 0,
    speed: SPEED.base,
    farmerGap: FARMER.startGap,
    player: {
      x: PLAYER.x, y: FIELD.groundY - PLAYER.height,
      width: PLAYER.width, height: PLAYER.height,
      vy: 0, grounded: true, sliding: false, hiding: false,
      invulnerable: 0, runPhase: 0, hitFlash: 0,
    },
    entities: [],
    spawnTimer: 0.6,
    scroll: 0,
    stage: 0,
    message: '',
    messageTimer: 0,
    over: false,
    escaped: false,
  };
  for (let i = 0; i < POOL_SIZE; i += 1) state.entities.push(makeEntity());

  function reset() {
    state.score = 0;
    state.distance = 0;
    state.lives = LIVES;
    state.time = 0;
    state.speed = SPEED.base;
    state.farmerGap = FARMER.startGap;
    state.player.x = PLAYER.x;
    state.player.y = FIELD.groundY - PLAYER.height;
    state.player.vy = 0;
    state.player.grounded = true;
    state.player.sliding = false;
    state.player.hiding = false;
    state.player.invulnerable = 0;
    state.player.runPhase = 0;
    state.player.hitFlash = 0;
    for (const e of state.entities) e.active = false;
    state.spawnTimer = 0.6;
    state.scroll = 0;
    state.stage = 0;
    state.message = '';
    state.messageTimer = 0;
    state.over = false;
    state.escaped = false;
    state.lastHit = '';
  }

  function spawn(kind, x) {
    for (const e of state.entities) {
      if (e.active) continue;
      e.kind = kind;
      e.x = x;
      e.active = true;
      e.passed = false;
      e.bob = random.next() * Math.PI * 2;
      if (kind === KIND_OVEN) { e.width = 72; e.height = 78; e.y = FIELD.groundY - e.height; }
      else if (kind === KIND_FENCE) { e.width = 46; e.height = 56; e.y = FIELD.groundY - e.height; }
      else if (kind === KIND_KNIFE) {
        e.width = 84; e.height = 26;
        e.y = FIELD.groundY - 118 - random.range(0, 26);
        e.speed = runSpeed(state.distance) * 1.55;
      } else if (kind === KIND_HAYSTACK) { e.width = 96; e.height = 74; e.y = FIELD.groundY - e.height; }
      else if (kind === KIND_CORN) { e.width = 30; e.height = 34; e.y = FIELD.groundY - 40; }
      else if (kind === KIND_FEATHER) { e.width = 34; e.height = 30; e.y = FIELD.groundY - 150 - random.range(0, 60); }
      else if (kind === KIND_PUMPKIN) { e.width = 40; e.height = 36; e.y = FIELD.groundY - 42; }
      return e;
    }
    return null;
  }

  function spawnPattern() {
    const x = FIELD.width + 60;
    const roll = random.next();
    const stage = state.stage;
    if (roll < SPAWN.ovenChance + stage * 0.03) {
      spawn(KIND_OVEN, x);
      if (random.next() < 0.5) spawn(KIND_CORN, x + 150);
    } else if (roll < SPAWN.ovenChance + SPAWN.knifeChance) {
      spawn(KIND_KNIFE, x);
      if (random.next() < 0.4) spawn(KIND_CORN, x + 190);
    } else if (roll < SPAWN.ovenChance + SPAWN.knifeChance + SPAWN.fenceChance) {
      spawn(KIND_FENCE, x);
      if (random.next() < 0.5) spawn(KIND_FEATHER, x + 65);
    } else if (roll < SPAWN.ovenChance + SPAWN.knifeChance + SPAWN.fenceChance + SPAWN.haystackChance) {
      spawn(KIND_HAYSTACK, x);
      spawn(KIND_CORN, x + 140);
    } else if (random.next() < SPAWN.cornChance) {
      // A little trail of corn, sometimes arced so the turkey has to jump for it.
      const arc = random.next() < 0.35;
      for (let i = 0; i < 3; i += 1) {
        const c = spawn(KIND_CORN, x + i * 52);
        if (c && arc) c.y = FIELD.groundY - 40 - Math.sin((i / 2) * Math.PI) * 110;
      }
    } else if (random.next() < SPAWN.featherChance + 0.1) {
      spawn(KIND_FEATHER, x);
    } else {
      spawn(KIND_PUMPKIN, x);
    }
  }

  function overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  function playerBox() {
    const p = state.player;
    const height = p.sliding ? PLAYER.slideHeight : PLAYER.height;
    return { x: p.x + 6, y: p.y + (PLAYER.height - height), width: p.width - 12, height };
  }

  function loseLife(events) {
    state.lives -= 1;
    state.player.invulnerable = PLAYER.invulnerable;
    state.player.hitFlash = 0.6;
    state.farmerGap = FARMER.catchGap;
    state.message = state.lives > 0 ? 'CAUGHT! The farmer nearly has you — RUN!' : '';
    state.messageTimer = 1.6;
    if (state.lives <= 0) {
      state.over = true;
      return events | EVENT_OVER | EVENT_CAUGHT;
    }
    return events | EVENT_HIT;
  }

  /**
   * Advance the world one fixed step. `input` is { jump, slide, hide } booleans
   * for this step; `attract` runs the farm scrolling behind the title screen
   * with no hazards, no farmer and no score. Returns an event bitmask.
   */
  function step(dt, input, attract) {
    if (state.over) return EVENT_OVER;
    state.time += dt;
    const p = state.player;
    if (p.invulnerable > 0) p.invulnerable -= dt;
    if (p.hitFlash > 0) p.hitFlash -= dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;

    // The turkey keeps running; the world scrolls past it.
    state.speed = runSpeed(state.distance);
    const scrollDelta = state.speed * dt;
    state.scroll += scrollDelta;
    if (!attract) {
      state.distance += scrollDelta / PX_PER_METRE;
      state.score += (scrollDelta / PX_PER_METRE) * 0.1; // 1 point per 10 metres run
    }
    state.stage = stageFor(state.distance);

    // Vertical motion: jump, gravity, landing.
    if (!attract && input.jump && p.grounded && !p.sliding) {
      p.vy = PLAYER.jumpVelocity;
      p.grounded = false;
    }
    if (!p.grounded) {
      p.vy += GRAVITY * dt;
      p.y += p.vy * dt;
      if (p.y >= FIELD.groundY - PLAYER.height) {
        p.y = FIELD.groundY - PLAYER.height;
        p.vy = 0;
        p.grounded = true;
      }
    }
    p.sliding = !attract && !!input.slide && p.grounded;
    p.runPhase += dt * (state.speed / 28);

    // The farmer: he is relentless and always closing in, a little faster when
    // he is already close; every hazard cleanly dodged and every bite of corn
    // buys a little room back, and hiding buys a lot.
    if (!attract) {
      state.farmerGap -= FARMER.closeRate * dt;
      if (state.farmerGap < 140) state.farmerGap -= 4 * dt;
      state.farmerGap = Math.max(0, Math.min(420, state.farmerGap));
    }

    // Hiding: duck into a haystack while the farmer is close.
    let events = EVENT_NONE;
    if (!attract && input.hide && p.grounded && !p.hiding) {
      for (const e of state.entities) {
        if (e.active && e.kind === KIND_HAYSTACK && Math.abs(e.x - p.x) < 120) {
          p.hiding = true;
          state.farmerGap = Math.min(420, state.farmerGap + FARMER.hideBonus);
          state.message = 'HIDDEN! The farmer runs right past…';
          state.messageTimer = 1.8;
          events |= EVENT_HIDE;
          break;
        }
      }
    }
    if (p.hiding) {
      p.hiding = false; // hiding lasts a single step's freeze; the bonus is the point
    }

    // Spawning.
    if (!attract) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnPattern();
        const interval = Math.max(
          SPAWN.minInterval,
          SPAWN.interval * Math.pow(SPAWN.intervalScale, state.stage),
        );
        state.spawnTimer = interval * random.range(0.8, 1.25);
      }
    }

    // Move entities, collect pickups, dodge hazards, take hits.
    const box = playerBox();
    for (const e of state.entities) {
      if (!e.active) continue;
      const move = e.kind === KIND_KNIFE ? e.speed * dt + scrollDelta : scrollDelta;
      e.x -= move;
      e.bob += dt * 3;
      if (e.x + e.width < -80) { e.active = false; continue; }
      if (attract) continue;
      if (!e.passed && e.x + e.width < p.x) {
        e.passed = true;
        if (e.kind === KIND_OVEN || e.kind === KIND_KNIFE || e.kind === KIND_FENCE) {
          state.score += SCORES.dodge;
          state.farmerGap = Math.min(420, state.farmerGap + 6); // dodged clean: room to breathe
        }
      }
      if (p.invulnerable > 0) continue;
      if (!overlaps(box, e)) continue;
      if (e.kind === KIND_CORN) {
        e.active = false;
        state.score += SCORES.corn;
        state.farmerGap = Math.min(420, state.farmerGap + 2);
        events |= EVENT_PICKUP;
      } else if (e.kind === KIND_FEATHER) {
        e.active = false;
        state.score += SCORES.feather;
        state.message = 'GOLDEN FEATHER! +50';
        state.messageTimer = 1.2;
        events |= EVENT_PICKUP;
      } else if (e.kind === KIND_PUMPKIN) {
        e.active = false;
        state.score += SCORES.pumpkin;
        events |= EVENT_PICKUP;
      } else if (e.kind === KIND_HAYSTACK) {
        // Haystacks are soft: running through one slows the turkey, no life lost.
        e.active = false;
        state.farmerGap = Math.min(420, state.farmerGap + 40);
        state.message = 'Through the haystack!';
        state.messageTimer = 1;
      } else {
        // Oven, knife or fence: a stumble — the farmer lunges closer.
        e.active = false;
        state.lastHit = e.kind;
        state.farmerGap = Math.max(0, state.farmerGap - FARMER.hitLunge);
        events = loseLife(events);
        if (state.over) return events;
      }
    }

    // Caught: the farmer finally closes the gap.
    if (!attract && state.farmerGap <= 0) {
      events = loseLife(events);
      if (state.over) return events;
    }

    // Escaped: the forest at the end of the kitchen.
    if (!attract && state.distance >= ESCAPE_DISTANCE) {
      state.escaped = true;
      state.over = true;
      state.score += 200;
      return events | EVENT_OVER | EVENT_ESCAPED;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
