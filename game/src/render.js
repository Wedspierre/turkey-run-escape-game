// Gobble Run — everything the player sees, drawn on one canvas in code: the
// autumn farmyard, the barn and the kitchen scrolling past, the turkey, the
// farmer on its tail, the oven, the knives, the corn — and every screen.
import { ESCAPE_DISTANCE, FIELD, PALETTE, STAGES } from './config.js';
import { KIND_CORN, KIND_FEATHER, KIND_FENCE, KIND_HAYSTACK, KIND_KNIFE, KIND_OVEN, KIND_PUMPKIN, stageFor } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function shadowed(ctx, str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x + 3, y + 3);
  text(ctx, str, x, y, size, color, align, weight);
}

/** The turkey: fanned tail, brown body, pale head, red wattle, running legs. */
export function drawTurkey(ctx, x, y, w, h, phase, sliding, flash) {
  ctx.save();
  if (flash > 0 && Math.floor(flash * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  const legSwing = Math.sin(phase) * 8;
  const bodyY = y + h * 0.42;
  // Tail fan.
  for (let i = 0; i < 5; i += 1) {
    const angle = -Math.PI / 2 + (i - 2) * 0.42;
    ctx.save();
    ctx.translate(x + w * 0.18, bodyY);
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.turkeyTail[i % PALETTE.turkeyTail.length];
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.52, w * 0.11, h * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Legs.
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.45, y + h * 0.82);
  ctx.lineTo(x + w * 0.45 + legSwing, y + h);
  ctx.moveTo(x + w * 0.62, y + h * 0.82);
  ctx.lineTo(x + w * 0.62 - legSwing, y + h);
  ctx.stroke();
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, bodyY, w * 0.36, h * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a86a3e';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.52, bodyY + h * 0.08, w * 0.24, h * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!sliding) {
    // Neck and head, held high and looking ahead.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.fillRect(x + w * 0.72, y + h * 0.02, w * 0.1, h * 0.3);
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.beginPath();
    ctx.arc(x + w * 0.8, y + h * 0.06, w * 0.16, 0, Math.PI * 2);
    ctx.fill();
    // Beak, wattle and a wide, worried eye.
    ctx.fillStyle = '#e8a33c';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.92, y + h * 0.02);
    ctx.lineTo(x + w * 1.06, y + h * 0.08);
    ctx.lineTo(x + w * 0.92, y + h * 0.13);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(x + w * 0.88, y + h * 0.18, w * 0.05, h * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(x + w * 0.84, y + h * 0.03, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Sliding: head tucked low, beak forward.
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.beginPath();
    ctx.arc(x + w * 0.86, y + h * 0.45, w * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a33c';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.96, y + h * 0.42);
    ctx.lineTo(x + w * 1.08, y + h * 0.47);
    ctx.lineTo(x + w * 0.96, y + h * 0.52);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** The farmer: straw hat, red face, blue overalls, pitchfork, closing in. */
function drawFarmer(ctx, x, y, phase) {
  const w = 78, h = 108;
  const bob = Math.sin(phase * 1.4) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  const legSwing = Math.sin(phase * 1.4) * 10;
  ctx.strokeStyle = '#2a2a2a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(30, 78); ctx.lineTo(30 + legSwing, 106);
  ctx.moveTo(50, 78); ctx.lineTo(50 - legSwing, 106);
  ctx.stroke();
  // Overalls and shirt.
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.fillRect(18, 42, 44, 40);
  ctx.fillStyle = '#c94f3d';
  ctx.fillRect(18, 42, 44, 14);
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.fillRect(26, 22, 28, 22);
  // Angry eyes and moustache.
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(30, 30, 7, 4);
  ctx.fillRect(44, 30, 7, 4);
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(30, 38, 20, 5);
  // Straw hat.
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(40, 24, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(26, 6, 28, 18);
  // Pitchfork, raised.
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(66, 96); ctx.lineTo(78, 6);
  ctx.moveTo(72, 6); ctx.lineTo(84, 6);
  ctx.moveTo(78, 6); ctx.lineTo(78, 20);
  ctx.stroke();
  ctx.restore();
}

function drawOven(ctx, e, time) {
  ctx.fillStyle = PALETTE.ovenBody;
  roundRect(ctx, e.x, e.y, e.width, e.height, 8);
  ctx.fill();
  ctx.fillStyle = '#2a2a30';
  roundRect(ctx, e.x + 8, e.y + 10, e.width - 16, 34, 5);
  ctx.fill();
  // Fire glowing in the oven window, flickering.
  const flick = 0.7 + Math.sin(time * 9 + e.x) * 0.3;
  ctx.fillStyle = PALETTE.ovenFire[Math.floor(time * 6 + e.x) % 3];
  ctx.globalAlpha = flick;
  ctx.beginPath();
  ctx.moveTo(e.x + 22, e.y + 40);
  ctx.quadraticCurveTo(e.x + 34, e.y + 14, e.x + 46, e.y + 40);
  ctx.quadraticCurveTo(e.x + 58, e.y + 18, e.x + 70, e.y + 40);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#c9ced6';
  ctx.fillRect(e.x + 12, e.y + 52, e.width - 24, 6);
  text(ctx, 'OVEN', e.x + e.width / 2, e.y + 68, 13, '#ffb347');
}

function drawKnife(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x + e.width / 2, e.y + e.height / 2);
  ctx.rotate(Math.sin(time * 5 + e.x * 0.01) * 0.35);
  // Blade.
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-42, -8);
  ctx.lineTo(18, -8);
  ctx.lineTo(42, 0);
  ctx.lineTo(18, 8);
  ctx.lineTo(-42, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#9aa1ad';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-38, 0); ctx.lineTo(20, 0); ctx.stroke();
  // Handle.
  ctx.fillStyle = PALETTE.knifeHandle;
  roundRect(ctx, -42, -11, 22, 22, 5);
  ctx.fill();
  ctx.restore();
  text(ctx, '!', e.x + e.width / 2, e.y - 16, 22, PALETTE.danger);
}

function drawCorn(ctx, e) {
  const bobY = Math.sin(e.bob) * 3;
  ctx.save();
  ctx.translate(e.x + e.width / 2, e.y + e.height / 2 + bobY);
  ctx.rotate(-0.5);
  ctx.fillStyle = '#7a8c3a';
  ctx.beginPath();
  ctx.ellipse(-8, -14, 6, 12, 0.6, 0, Math.PI * 2);
  ctx.ellipse(8, -14, 6, 12, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.corn;
  roundRect(ctx, -9, -12, 18, 26, 9);
  ctx.fill();
  ctx.fillStyle = '#d9a91e';
  for (let r = -1; r <= 1; r += 1) ctx.fillRect(-9, r * 8, 18, 2);
  ctx.restore();
}

function drawFeather(ctx, e) {
  const bobY = Math.sin(e.bob) * 4;
  ctx.save();
  ctx.translate(e.x + e.width / 2, e.y + e.height / 2 + bobY);
  ctx.rotate(Math.sin(e.bob * 0.5) * 0.3);
  ctx.fillStyle = '#ffd700';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.ellipse(0, 0, 5, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 18); ctx.stroke();
  ctx.restore();
}

function drawPumpkin(ctx, e) {
  ctx.fillStyle = '#e8722a';
  ctx.beginPath();
  ctx.ellipse(e.x + e.width / 2, e.y + e.height / 2, e.width / 2, e.height / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8541a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(e.x + e.width / 2, e.y + e.height / 2, e.width / 4, e.height / 2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#5e8c3a';
  ctx.fillRect(e.x + e.width / 2 - 3, e.y - 6, 6, 10);
}

function drawHaystack(ctx, e) {
  ctx.fillStyle = PALETTE.hay;
  ctx.beginPath();
  ctx.moveTo(e.x, e.y + e.height);
  ctx.quadraticCurveTo(e.x + e.width / 2, e.y - 14, e.x + e.width, e.y + e.height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b8933a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(e.x + 12 + i * 16, e.y + e.height - 8);
    ctx.quadraticCurveTo(e.x + 16 + i * 16, e.y + 22, e.x + 20 + i * 16, e.y + e.height - 8);
    ctx.stroke();
  }
  text(ctx, 'HIDE! (H)', e.x + e.width / 2, e.y - 14, 14, '#fff6e0');
}

function drawFence(ctx, e) {
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(e.x, e.y + 8, 8, e.height - 8);
  ctx.fillRect(e.x + e.width - 8, e.y + 8, 8, e.height - 8);
  ctx.fillRect(e.x - 6, e.y + 12, e.width + 12, 9);
  ctx.fillRect(e.x - 6, e.y + 32, e.width + 12, 9);
}

function drawBackground(ctx, stage, scroll, time) {
  const tops = [PALETTE.farmSkyTop, PALETTE.barnSkyTop, PALETTE.kitchenSkyTop];
  const bottoms = [PALETTE.farmSkyBottom, PALETTE.barnSkyBottom, PALETTE.kitchenSkyBottom];
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  grad.addColorStop(0, tops[stage]);
  grad.addColorStop(1, bottoms[stage]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
  // Sun.
  ctx.fillStyle = 'rgba(255, 240, 180, 0.9)';
  ctx.beginPath();
  ctx.arc(1080, 110, 52, 0, Math.PI * 2);
  ctx.fill();
  // Clouds drift slowly.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((i * 430 - scroll * 0.08 + time * 6) % 1500 + 1500) % 1500 - 110;
    ctx.beginPath();
    ctx.ellipse(cx, 90 + i * 46, 62, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, 96 + i * 46, 44, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 0) {
    // Farmyard: fence posts, a red barn in the distance, pumpkins.
    ctx.fillStyle = '#a83226';
    ctx.fillRect(760 - ((scroll * 0.25) % 1400), 300, 180, 120);
    ctx.fillStyle = '#7a241a';
    ctx.beginPath();
    ctx.moveTo(740 - ((scroll * 0.25) % 1400), 300);
    ctx.lineTo(850 - ((scroll * 0.25) % 1400), 240);
    ctx.lineTo(960 - ((scroll * 0.25) % 1400), 300);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wood;
    for (let x = -((scroll * 0.5) % 90); x < FIELD.width; x += 90) {
      ctx.fillRect(x, FIELD.groundY - 66, 8, 66);
    }
    ctx.fillRect(0, FIELD.groundY - 58, FIELD.width, 7);
    ctx.fillRect(0, FIELD.groundY - 34, FIELD.width, 7);
  } else if (stage === 1) {
    // Barn interior: wooden beams and hanging lanterns.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, 0, FIELD.width, 60);
    ctx.fillStyle = '#6b4423';
    for (let x = -((scroll * 0.4) % 220); x < FIELD.width; x += 220) {
      ctx.fillRect(x, 0, 26, FIELD.groundY);
    }
    ctx.fillStyle = '#ffd23e';
    for (let i = 0; i < 4; i += 1) {
      const lx = ((i * 320 - scroll * 0.4) % 1400 + 1400) % 1400 - 60;
      ctx.beginPath();
      ctx.arc(lx, 120, 16 + Math.sin(time * 3 + i) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Kitchen: chequered tiles and a window with the forest beyond.
    ctx.fillStyle = '#3a2a33';
    for (let y = 0; y < 4; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        if ((x + y) % 2 === 0) {
          ctx.fillRect(x * 80, 60 + y * 80, 80, 80);
        }
      }
    }
    ctx.fillStyle = '#7ee081';
    roundRect(ctx, 60, 90, 220, 150, 10);
    ctx.fill();
    ctx.fillStyle = '#2a5a2a';
    ctx.beginPath();
    ctx.moveTo(90, 240); ctx.lineTo(130, 140); ctx.lineTo(170, 240); ctx.closePath();
    ctx.moveTo(170, 240); ctx.lineTo(210, 140); ctx.lineTo(250, 240); ctx.closePath();
    ctx.fill();
    text(ctx, 'THE FOREST IS CLOSE!', 170, 265, 16, '#fff6e0');
  }
  // Ground.
  ctx.fillStyle = stage === 0 ? PALETTE.grass : PALETTE.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
  // Ground texture scrolling past.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = -((scroll) % 130); x < FIELD.width; x += 130) {
    ctx.beginPath();
    ctx.ellipse(x, FIELD.groundY + 46, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Slow parallax props: pumpkins in the farmyard, sacks in the barn, pots in the kitchen.
  for (let i = 0; i < 4; i += 1) {
    const px = ((i * 360 - scroll * 0.5) % 1500 + 1500) % 1500 - 110;
    if (stage === 0) drawPumpkin(ctx, { x: px, y: FIELD.groundY - 36, width: 40, height: 36 });
    else if (stage === 1) {
      ctx.fillStyle = '#b8933a';
      roundRect(ctx, px, FIELD.groundY - 52, 52, 52, 8);
      ctx.fill();
      ctx.fillStyle = '#8a6a2a';
      ctx.fillRect(px, FIELD.groundY - 30, 52, 5);
    } else {
      ctx.fillStyle = '#7a7a88';
      ctx.beginPath();
      ctx.ellipse(px + 26, FIELD.groundY - 18, 30, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a4a52';
      ctx.fillRect(px + 6, FIELD.groundY - 44, 40, 10);
    }
  }
}

function drawHud(ctx, state, best) {
  const score = Math.floor(state.score);
  const remaining = Math.max(0, ESCAPE_DISTANCE - state.distance);
  // Top bar.
  ctx.fillStyle = 'rgba(20,12,8,0.72)';
  roundRect(ctx, 16, 12, 1248, 64, 12);
  ctx.fill();
  text(ctx, `SCORE ${score}`, 40, 44, 30, PALETTE.text, 'left');
  text(ctx, `BEST ${Math.max(best, score)}`, 300, 44, 22, PALETTE.muted, 'left');
  // Distance bar with stage markers.
  const barX = 470, barW = 420;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, barX, 30, barW, 16, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.good;
  roundRect(ctx, barX, 30, barW * Math.min(1, state.distance / ESCAPE_DISTANCE), 16, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(barX + barW * (400 / ESCAPE_DISTANCE) - 1, 26, 2, 24);
  ctx.fillRect(barX + barW * (800 / ESCAPE_DISTANCE) - 1, 26, 2, 24);
  text(ctx, `${STAGES[state.stage].name}  •  ${Math.ceil(remaining)} m TO THE FOREST`, barX + barW / 2, 62, 17, PALETTE.text);
  // Lives as little turkeys.
  for (let i = 0; i < 3; i += 1) {
    if (i < state.lives) drawTurkey(ctx, 936 + i * 52, 24, 36, 38, 0, false, 0);
    else {
      ctx.globalAlpha = 0.3;
      drawTurkey(ctx, 936 + i * 52, 24, 36, 38, 0, false, 0);
      ctx.globalAlpha = 1;
    }
  }
  // Farmer proximity: how close he is behind the turkey.
  const danger = 1 - state.farmerGap / 420;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 1110, 30, 130, 16, 8);
  ctx.fill();
  ctx.fillStyle = danger > 0.66 ? PALETTE.danger : '#e8a33c';
  roundRect(ctx, 1110, 30, 130 * danger, 16, 8);
  ctx.fill();
  text(ctx, 'FARMER', 1175, 62, 15, danger > 0.66 ? PALETTE.danger : PALETTE.text);
  if (state.messageTimer > 0 && state.message) {
    ctx.font = 'bold 20px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    const w = ctx.measureText(state.message).width + 40;
    ctx.fillStyle = 'rgba(20,12,8,0.8)';
    roundRect(ctx, FIELD.width / 2 - w / 2, 92, w, 40, 10);
    ctx.fill();
    text(ctx, state.message, FIELD.width / 2, 112, 20, '#ffd23e');
  }
}

function drawTitle(ctx, best, bestDistance) {
  ctx.fillStyle = 'rgba(20,10,4,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  shadowed(ctx, 'GOBBLE RUN', FIELD.width / 2, 150, 96, '#ffd23e');
  shadowed(ctx, "THE TURKEY'S GREAT ESCAPE", FIELD.width / 2, 218, 30, PALETTE.text);
  text(ctx, 'Thanksgiving is coming. The farmer is coming faster.', FIELD.width / 2, 262, 22, PALETTE.muted);
  ctx.fillStyle = 'rgba(20,12,8,0.72)';
  roundRect(ctx, 300, 300, 680, 190, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, 300, 300, 680, 190, 14);
  ctx.stroke();
  text(ctx, 'HOW TO ESCAPE', FIELD.width / 2, 330, 24, '#ffd23e');
  text(ctx, 'SPACE / ↑ / CLICK  —  jump the oven and the fence', FIELD.width / 2, 366, 20, PALETTE.text);
  text(ctx, '↓ / S  —  slide under the flying carving knife', FIELD.width / 2, 394, 20, PALETTE.text);
  text(ctx, 'H near a haystack  —  hide and shake the farmer off', FIELD.width / 2, 422, 20, PALETTE.text);
  text(ctx, 'Eat corn (+10) and feathers (+50)  •  Reach the forest, 1,200 m away', FIELD.width / 2, 450, 20, PALETTE.text);
  if (Math.floor(performance.now() / 500) % 2 === 0) {
    shadowed(ctx, 'PRESS ENTER OR CLICK TO RUN', FIELD.width / 2, 540, 30, '#7ee081');
  }
  text(ctx, `Best score ${best}   •   Best escape ${Math.floor(bestDistance)} m   •   P pause   •   M sound`, FIELD.width / 2, 600, 18, PALETTE.muted);
  text(ctx, 'An original game — no dinner was harmed in the making of this turkey.', FIELD.width / 2, 660, 16, PALETTE.muted);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,10,4,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  shadowed(ctx, 'PAUSED', FIELD.width / 2, 320, 64, PALETTE.text);
  text(ctx, 'Press P or Enter to keep running — the farmer waits for no turkey.', FIELD.width / 2, 390, 22, PALETTE.muted);
}

function drawOver(ctx, state, best) {
  ctx.fillStyle = 'rgba(20,10,4,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  if (state.escaped) {
    shadowed(ctx, 'ESCAPED!', FIELD.width / 2, 170, 88, '#7ee081');
    shadowed(ctx, 'The turkey made it to the forest — free, fat and fabulous.', FIELD.width / 2, 240, 26, PALETTE.text);
    drawTurkey(ctx, FIELD.width / 2 - 90, 300, 180, 190, 1.2, false, 0);
    text(ctx, 'No Thanksgiving dinner this year. The farmer is still looking in the haystacks.', FIELD.width / 2, 530, 20, PALETTE.muted);
  } else {
    shadowed(ctx, 'CAUGHT!', FIELD.width / 2, 170, 88, PALETTE.danger);
    shadowed(ctx, 'Dinner is served… and it is you.', FIELD.width / 2, 240, 26, PALETTE.text);
    // A dinner table with a very empty plate where the turkey used to be.
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(340, 330, 600, 16);
    ctx.fillRect(380, 346, 14, 90);
    ctx.fillRect(886, 346, 14, 90);
    ctx.fillStyle = '#f5f5f0';
    ctx.beginPath();
    ctx.ellipse(640, 322, 130, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a33c';
    ctx.beginPath();
    ctx.ellipse(640, 318, 90, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'The farmer carves. The turkey plots its revenge. Run again!', FIELD.width / 2, 500, 20, PALETTE.muted);
  }
  text(ctx, `SCORE ${Math.floor(state.score)}   •   DISTANCE ${Math.floor(state.distance)} m   •   BEST ${Math.max(best, Math.floor(state.score))}`, FIELD.width / 2, 560, 24, PALETTE.text);
  if (Math.floor(performance.now() / 500) % 2 === 0) {
    shadowed(ctx, 'PRESS ENTER OR CLICK TO RUN AGAIN  (R)', FIELD.width / 2, 620, 26, '#7ee081');
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);

  function resize() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
  }
  resize();
  window.addEventListener('resize', resize);

  function draw(state, screen, best, bestDistance = 0) {
    const scaleX = canvas.width / FIELD.width;
    const scaleY = canvas.height / FIELD.height;
    const scale = Math.min(scaleX, scaleY);
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawBackground(ctx, state.stage, state.scroll, state.time);
    const p = state.player;
    // Farmer: drawn at his gap behind the turkey, only when close enough to see.
    const farmerX = p.x - state.farmerGap - 40;
    if (screen === SCREEN_PLAY && farmerX > -120) {
      drawFarmer(ctx, farmerX, FIELD.groundY - 108, p.runPhase);
      if (state.farmerGap < 120) {
        text(ctx, 'HEY! GET BACK HERE!', farmerX + 40, FIELD.groundY - 140, 18, '#fff', 'center');
      }
    }
    for (const e of state.entities) {
      if (!e.active) continue;
      if (e.kind === KIND_OVEN) drawOven(ctx, e, state.time);
      else if (e.kind === KIND_KNIFE) drawKnife(ctx, e, state.time);
      else if (e.kind === KIND_FENCE) drawFence(ctx, e);
      else if (e.kind === KIND_HAYSTACK) drawHaystack(ctx, e);
      else if (e.kind === KIND_CORN) drawCorn(ctx, e);
      else if (e.kind === KIND_FEATHER) drawFeather(ctx, e);
      else if (e.kind === KIND_PUMPKIN) drawPumpkin(ctx, e);
    }
    const height = p.sliding ? 34 : p.height;
    drawTurkey(ctx, p.x, p.y + (p.height - height), p.width, height, p.runPhase, p.sliding, p.hitFlash);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(ctx, state, best);
    if (screen === SCREEN_TITLE) drawTitle(ctx, best, bestDistance);
    else if (screen === SCREEN_PAUSED) drawPaused(ctx);
    else if (screen === SCREEN_OVER) drawOver(ctx, state, best);
  }

  return { draw, resize };
}
