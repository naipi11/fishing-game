// main.js — Lantern Tide's game loop and state machine. One press does
// everything: hold to charge the cast, release to throw, press on the true
// bite to strike, hold and release against the tension band to land the
// fish. The harbour darkens from dusk to night as you fish, and the log &
// shop (L / B) turn the creel into better gear.

import { SPECIES, speciesById, pickSpecies, rollCatch, ZONES } from './species.js';
import {
  advanceCharge, makeCastFlight, castFlightPoint, makeBitePlan,
  advanceBitePlan, strikeVerdict, zoneForLandingX, landingXForPower, SURFACE_Y,
} from './cast.js';
import {
  makeFight, advanceFight, greenBandForRod, tensionZoneLabel, fightFishPosition,
} from './tension.js';
import { LanternAudio } from './audio.js';
import {
  VIEW, drawHarbourScene, createAmbientFish, updateAmbientFish,
  drawPanel, drawLabel, roundRectPath, clamp, lerp,
} from './render.js';
import { drawLogShopPanel, drawCatchCard, sellCreel, buyNextGear, creelValue, GEAR } from './shop.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = new LanternAudio();

const params = new URLSearchParams(location.search);
const sceneParam = params.get('scene') || params.get('shot') || '';
let seed = Number(params.get('seed') || 7) >>> 0;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
if (!sceneParam) seed = (Date.now() % 2147483647) >>> 0;

const state = {
  phase: 'cover', // cover | ready | charging | casting | waiting | fighting | caught | message
  pose: 'idle',
  overlay: null, // 'log' when the log & shop panel is open
  sceneMode: sceneParam || null,
  night: 0.22,
  clockMinutes: 18 * 60 + 24,
  coins: 40,
  creel: [],
  caughtToday: 0,
  soldToday: 0,
  records: {},
  gear: { rod: 0, bait: 0, lantern: 0 },
  charge: { power: 0, direction: 1 },
  flight: null,
  bobberVisible: false,
  bobberDip: 0,
  bobberX: 0,
  lineTarget: null,
  aimZone: null,
  pendingSpecies: null,
  bitePlan: null,
  biteTimer: 0,
  approachFish: null,
  fight: null,
  fightFish: null,
  fightLength: 130,
  hookX: 0,
  holding: false,
  lastCatch: null,
  caughtAt: 0,
  message: null,
  messageTimer: 0,
  toast: null,
  ambientFish: createAmbientFish(rand),
  particles: [],
  ripples: [],
  buttons: [],
  rodTip: { x: 492, y: 228 },
  time: 0,
};

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function showToast(text, sub = '', seconds = 2.6) {
  state.toast = { text, sub, until: state.time + seconds };
}

function spawnSplash(x, y, count, color = 'rgba(220,240,252,ALPHA)', spread = 130) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: x + (rand() - 0.5) * 26,
      y,
      vx: (rand() - 0.5) * spread * 2,
      vy: -(60 + rand() * 190),
      life: 0.55 + rand() * 0.6,
      maxLife: 1.1,
      size: 2 + rand() * 3.6,
      color,
      grav: 520,
    });
  }
  state.ripples.push({ x, radius: 10, alpha: 1 });
}

function spawnSparkles(x, y, count, color = 'rgba(255,217,130,ALPHA)') {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: x + (rand() - 0.5) * 180,
      y: y + (rand() - 0.5) * 90,
      vx: (rand() - 0.5) * 46,
      vy: -(24 + rand() * 70),
      life: 0.9 + rand() * 0.9,
      maxLife: 1.8,
      size: 2 + rand() * 3.4,
      color,
      grav: -26,
    });
  }
}

function updateParticles(dt) {
  for (const p of state.particles) {
    p.life -= dt;
    p.vy += (p.grav || 0) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const r of state.ripples) {
    r.radius += dt * 62;
    r.alpha -= dt * 0.75;
  }
  state.ripples = state.ripples.filter((r) => r.alpha > 0);
}

// ------------------------------------------------------------- day & night

function advanceClock(dt) {
  if (state.sceneMode) return;
  state.clockMinutes += dt * 0.5; // an evening of fishing in ~6 minutes
  if (state.clockMinutes >= 23 * 60) {
    state.clockMinutes = 18 * 60 + 10;
    state.caughtToday = 0;
    state.soldToday = 0;
    showToast('A new evening on the pier', 'The lanterns are lit again.', 3.4);
  }
  state.night = clamp((state.clockMinutes - (18 * 60 + 38)) / 122, 0, 1);
}

function clockText() {
  const h = Math.floor(state.clockMinutes / 60);
  const m = Math.floor(state.clockMinutes % 60);
  const label = state.night < 0.35 ? 'Dusk' : state.night < 0.8 ? 'Nightfall' : 'Night';
  return `${label} ${h}:${String(m).padStart(2, '0')}`;
}

// ------------------------------------------------------------ cast & bite

function beginCharge() {
  state.phase = 'charging';
  state.pose = 'charge';
  state.charge = { power: 0, direction: 1 };
  state.lineTarget = null;
  state.bobberVisible = false;
  setStatus('Charging the cast. Release to throw.');
}

function releaseCast() {
  state.flight = makeCastFlight(state.charge.power);
  state.phase = 'casting';
  state.pose = 'cast';
  state.aimZone = null;
  state.clockMinutes += 5;
  audio.castWhoosh();
  setStatus('Cast away.');
}

function landBobber() {
  const flight = state.flight;
  state.flight = null;
  state.phase = 'waiting';
  state.pose = 'wait';
  state.bobberX = flight.toX;
  state.bobberVisible = true;
  state.bobberDip = 0;
  state.lineTarget = { x: flight.toX, y: SURFACE_Y + 2 };
  state.pendingSpecies = pickSpecies(
    flight.zone, state.night, state.gear.bait, state.gear.lantern, rand);
  state.bitePlan = makeBitePlan(state.gear.bait, state.night, rand);
  state.biteTimer = 0;
  const fromLeft = rand() > 0.42;
  state.approachFish = {
    species: state.pendingSpecies,
    x: clamp(flight.toX + (fromLeft ? -230 : 230), 470, 1220),
    y: SURFACE_Y + 78 + rand() * 46,
    length: 84 + state.pendingSpecies.stars * 15,
    dir: fromLeft ? 1 : -1,
    phase: rand() * 6,
    revealed: false,
    fleeing: 0,
  };
  spawnSplash(flight.toX, SURFACE_Y + 2, 22);
  audio.bobberPlop();
  const zone = ZONES[flight.zone];
  showToast(`${zone.name} · ${zone.depth}`, zone.hint, 2.2);
  setStatus(`Bobber down in the ${zone.name}. Wait for the plunge.`);
}

function strike() {
  const verdict = strikeVerdict(state.bitePlan);
  if (verdict === 'hooked') {
    hookFish();
  } else {
    audio.fishEscaped();
    spawnSplash(state.bobberX, SURFACE_Y + 2, 26);
    if (state.approachFish) state.approachFish.fleeing = 1;
    endAttempt('Too soon!', 'That was only a nibble — it spooked and fled.');
  }
}

function hookFish() {
  const species = state.pendingSpecies;
  const rolled = rollCatch(species, rand);
  state.hookedCatch = rolled;
  state.fight = makeFight(species, state.gear.rod);
  state.fightLength = clamp(96 + rolled.kg * 17 + species.stars * 7, 104, 218);
  state.hookX = state.bobberX;
  state.phase = 'fighting';
  state.pose = 'fight';
  state.bitePlan = null;
  state.bobberVisible = false;
  state.bobberDip = 0;
  if (state.approachFish) state.approachFish.revealed = true;
  state.approachFish = null;
  spawnSplash(state.bobberX, SURFACE_Y + 2, 44);
  audio.hookSet();
  showToast(`Hooked — ${species.name}!`, 'Hold to reel. Release when it surges.', 2.4);
  setStatus(`Hooked a ${species.name}. Keep the tension in the green.`);
}

function endAttempt(title, sub) {
  state.phase = 'message';
  state.pose = 'idle';
  state.message = { title, sub };
  state.messageTimer = 2.1;
  state.bobberVisible = false;
  state.bobberDip = 0;
  state.lineTarget = null;
  state.fight = null;
  state.fightFish = null;
  state.holding = false;
  setStatus(`${title} ${sub}`);
}

function landFish() {
  const species = state.fight.species;
  const rolled = state.hookedCatch;
  const record = state.records[species.id] || { count: 0, bestKg: 0 };
  const isRecord = rolled.kg > record.bestKg && record.count > 0;
  record.count += 1;
  record.bestKg = Math.max(record.bestKg, rolled.kg);
  state.records[species.id] = record;
  state.creel.push(rolled);
  state.caughtToday += 1;
  state.lastCatch = { species, kg: rolled.kg, price: rolled.price, isRecord };
  state.phase = 'caught';
  state.pose = 'caught';
  state.caughtAt = state.time;
  state.fight = null;
  state.fightFish = null;
  state.lineTarget = null;
  state.holding = false;
  spawnSplash(462, SURFACE_Y + 2, 52);
  spawnSparkles(560, 300, species.stars >= 4 ? 46 : 22);
  audio.catchFanfare(species.stars);
  setStatus(`Landed a ${species.name}, ${rolled.kg} kilograms, worth ${rolled.price} coins.`);
}

// ------------------------------------------------------------------ update

function update(dt) {
  state.time += dt;
  const time = state.time;
  advanceClock(dt);
  updateAmbientFish(state.ambientFish, dt, time);
  updateParticles(dt);

  if (state.approachFish && state.approachFish.fleeing) {
    const f = state.approachFish;
    f.x += f.dir * -1 * 330 * dt;
    f.y += 46 * dt;
    if (f.x < 430 || f.x > 1260) state.approachFish = null;
  }

  if (state.sceneMode) {
    updateScenePose(dt);
    return;
  }
  if (state.overlay) return;

  if (state.phase === 'charging') {
    advanceCharge(state.charge, dt);
    state.aimZone = zoneForLandingX(landingXForPower(state.charge.power));
  } else if (state.phase === 'casting' && state.flight) {
    state.flight.t += dt;
    const point = castFlightPoint(state.flight);
    state.lineTarget = { x: point.x, y: point.y };
    state.bobberVisible = true;
    state.bobberDip = -0.4;
    if (point.t >= 1) landBobber();
  } else if (state.phase === 'waiting' && state.bitePlan) {
    const plan = state.bitePlan;
    const event = advanceBitePlan(plan, dt, rand);
    state.bobberDip = plan.biting ? 2.4 : plan.nibbleDip;
    if (state.approachFish) {
      const f = state.approachFish;
      const targetX = state.bobberX - f.dir * 56;
      f.x += clamp(targetX - f.x, -dt * 74, dt * 74);
      f.y += ((SURFACE_Y + 52) - f.y) * dt * 0.8;
      if (plan.biting) f.revealed = true;
    }
    if (event === 'nibble') {
      audio.nibbleTick();
      state.ripples.push({ x: state.bobberX, radius: 8, alpha: 0.8 });
    } else if (event === 'bite') {
      audio.biteBell();
      spawnSplash(state.bobberX, SURFACE_Y + 2, 30);
      setStatus('It bites! Strike now!');
    }
    if (plan.biting) {
      state.biteTimer += dt;
      if (state.biteTimer > plan.biteWindow) {
        audio.fishEscaped();
        if (state.approachFish) state.approachFish.fleeing = 1;
        endAttempt('Too late…', 'It felt the hook and was gone into the dark.');
      }
    }
  } else if (state.phase === 'fighting' && state.fight) {
    const fight = state.fight;
    const event = advanceFight(fight, state.holding, dt, rand);
    const pos = fightFishPosition(fight, state.hookX, SURFACE_Y, time);
    state.fightFish = pos;
    state.lineTarget = { x: pos.x - state.fightLength * 0.42, y: pos.y - 4 };
    if (state.holding) {
      fight.reelClickTimer -= dt;
      if (fight.reelClickTimer <= 0) {
        fight.reelClickTimer = 0.09;
        audio.reelClick();
      }
    }
    if (event === 'surge') {
      audio.surgeStrain();
      spawnSplash(pos.x, SURFACE_Y + 2, 26);
      showToast('It surges!', 'Ease off — let the tension fall.', 1.4);
    } else if (event === 'jump') {
      spawnSplash(pos.x, SURFACE_Y + 2, 34);
    } else if (event === 'landed') {
      landFish();
    } else if (event === 'snapped') {
      audio.lineSnap();
      spawnSplash(pos.x, SURFACE_Y + 2, 40);
      endAttempt('The line snapped!', 'Red tension for too long. A better rod forgives more.');
    } else if (event === 'dropped') {
      audio.fishEscaped();
      endAttempt('It slipped the hook…', 'A slack line lets them shake free. Keep some tension on.');
    }
    if (state.phase === 'fighting' && fight.jumpT >= 0 && fight.jumpT < dt / 0.85 + 0.02) {
      // splash on re-entry is handled by the next jump cycle
    }
  } else if (state.phase === 'message') {
    state.messageTimer -= dt;
    if (state.messageTimer <= 0) {
      state.phase = 'ready';
      state.pose = 'idle';
      state.message = null;
      state.pendingSpecies = null;
      state.bitePlan = null;
    }
  }
}

// Screenshot scenes pin the action at its most readable instant while the
// harbour keeps breathing around it — real renders, held poses.
function updateScenePose(dt) {
  const time = state.time;
  if (state.sceneMode === 'fight' && state.fight) {
    state.fight.tension = 57 + Math.sin(time * 2.2) * 5;
    state.fight.progress = 0.55;
    state.fightFish = {
      x: 836 + Math.sin(time * 1.4) * 8,
      y: SURFACE_Y - 106 + Math.sin(time * 2.6) * 7,
      angle: -0.12 + Math.sin(time * 2.6) * 0.05,
      airborne: true,
    };
    state.lineTarget = { x: state.fightFish.x - state.fightLength * 0.42, y: state.fightFish.y - 6 };
    if (rand() > 0.55) spawnSplash(state.fightFish.x - 30 + rand() * 70, SURFACE_Y + 2, 3);
  } else if (state.sceneMode === 'cover') {
    state.lineTarget = { x: 958, y: 256 + Math.sin(time * 1.8) * 5 };
    state.bobberVisible = true;
    state.bobberDip = -0.4;
    if (rand() > 0.8) spawnSparkles(958, 256, 1);
  } else if (state.sceneMode === 'catch') {
    if (rand() > 0.82) spawnSparkles(760, 280, 2);
  }
  void dt;
}

// ------------------------------------------------------------------- input

function pressStart() {
  audio.ensureStarted();
  if (state.overlay || state.sceneMode) return;
  if (state.phase === 'cover') {
    state.phase = 'ready';
    state.pose = 'idle';
    setStatus('Hold to charge your cast, release to throw.');
  } else if (state.phase === 'ready') {
    beginCharge();
  } else if (state.phase === 'waiting') {
    strike();
  } else if (state.phase === 'fighting') {
    state.holding = true;
  } else if (state.phase === 'caught') {
    if (state.time - state.caughtAt > 0.55) {
      state.phase = 'ready';
      state.pose = 'idle';
      state.lastCatch = null;
    }
  } else if (state.phase === 'message') {
    state.messageTimer = Math.min(state.messageTimer, 0.05);
  }
}

function pressEnd() {
  if (state.overlay || state.sceneMode) return;
  if (state.phase === 'charging') releaseCast();
  if (state.phase === 'fighting') state.holding = false;
}

function activateButton(action) {
  audio.ensureStarted();
  audio.uiTap();
  if (action === 'open-log' || action === 'open-shop') {
    state.overlay = 'log';
    state.holding = false;
  } else if (action === 'close-panel') {
    state.overlay = null;
  } else if (action === 'sell-creel') {
    const gained = sellCreel(state);
    if (gained > 0) {
      audio.coinChime();
      showToast(`Sold for ${gained}c`, 'The harbour thanks you.', 2.2);
    }
  } else if (action.startsWith('buy:')) {
    const gearId = action.slice(4);
    const result = buyNextGear(state, gearId);
    if (result === 'bought') {
      audio.buyThunk();
      showToast(GEAR[gearId].tiers[state.gear[gearId]].name, GEAR[gearId].tiers[state.gear[gearId]].effect, 2.6);
    }
  } else if (action === 'mute') {
    const muted = audio.toggleMuted();
    showToast(muted ? 'Sound off' : 'Sound on', '', 1.2);
  }
}

function pointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * VIEW.w,
    y: (event.clientY - rect.top) / rect.height * VIEW.h,
  };
}

let pointerConsumedByButton = false;
canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  const pos = pointerPosition(event);
  const button = [...state.buttons].reverse().find(
    (b) => pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h);
  pointerConsumedByButton = Boolean(button);
  if (button) activateButton(button.action);
  else pressStart();
});
canvas.addEventListener('pointerup', (event) => {
  event.preventDefault();
  if (!pointerConsumedByButton) pressEnd();
  pointerConsumedByButton = false;
});
canvas.addEventListener('pointercancel', () => { pressEnd(); });

let spaceHeld = false;
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    if (!spaceHeld && !event.repeat) {
      spaceHeld = true;
      pressStart();
    }
  } else if (event.code === 'KeyL' || event.code === 'KeyB') {
    if (!state.sceneMode) {
      state.overlay = state.overlay ? null : 'log';
      state.holding = false;
      audio.ensureStarted();
      audio.uiTap();
    }
  } else if (event.code === 'Escape') {
    state.overlay = null;
  } else if (event.code === 'KeyM') {
    audio.ensureStarted();
    audio.toggleMuted();
  } else if (event.code === 'Enter' && state.phase === 'caught') {
    pressStart();
  }
});
window.addEventListener('keyup', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    spaceHeld = false;
    pressEnd();
  }
});

// --------------------------------------------------------------------- HUD

function drawHudButton(x, y, w, label, action) {
  roundRectPath(ctx, x, y, w, 40, 12);
  ctx.fillStyle = 'rgba(16,22,44,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,110,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawLabel(ctx, label, x + w / 2, y + 21, 16.5, '#fff3d6', 'center', 800);
  state.buttons.push({ x, y, w, h: 40, action });
}

function drawHud() {
  // Purse, creel and the day's count — top left, out of the water.
  drawPanel(ctx, 22, 20, 356, 64, 'rgba(14,18,38,0.72)', 'rgba(255,196,110,0.4)');
  drawLabel(ctx, `◉ ${state.coins}c`, 42, 42, 21, '#ffd24d', 'left', 800);
  drawLabel(ctx, `Creel ${state.creel.length} fish · ${creelValue(state.creel)}c`,
    42, 68, 16.5, '#d8ecf4', 'left', 700);
  drawLabel(ctx, `Today ${state.caughtToday} caught`, 356, 42, 16.5, '#a8d8c8', 'right', 700);
  drawLabel(ctx, clockText(), 356, 68, 16.5,
    state.night > 0.55 ? '#c9d4ff' : '#ffb36b', 'right', 800);

  drawHudButton(902, 20, 112, '📖 Log · L', 'open-log');
  drawHudButton(1026, 20, 112, '⚖ Shop · B', 'open-shop');
  drawHudButton(1150, 20, 108, audio.muted ? '🔇 Muted' : '🔊 Sound', 'mute');
}

function drawPromptPill(text, accent = '#ffe9a3') {
  ctx.save();
  ctx.font = '700 19px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  const w = Math.min(920, ctx.measureText(text).width + 56);
  const x = (VIEW.w - w) / 2;
  const y = VIEW.h - 58;
  roundRectPath(ctx, x, y, w, 42, 21);
  ctx.fillStyle = 'rgba(12,16,34,0.82)';
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  drawLabel(ctx, text, VIEW.w / 2, y + 22, 19, '#fff7e8', 'center', 700);
  ctx.restore();
}

function promptForPhase() {
  switch (state.phase) {
    case 'cover': return 'Hold SPACE or press & hold to begin — then release to cast';
    case 'ready': return 'Hold SPACE / press & hold to charge your cast · L log · B shop';
    case 'charging': return 'Release over the water you want — shallows, deepwater or reef';
    case 'casting': return 'Away it goes…';
    case 'waiting':
      return state.bitePlan?.biting
        ? 'STRIKE! Press SPACE / tap NOW!'
        : 'Wait for the bobber to plunge — nibbles are lies';
    case 'fighting': return 'Hold to reel · release when it surges · keep tension in the green';
    case 'caught': return 'Press SPACE / tap to cast again · L for log & shop';
    case 'message': return 'Press SPACE / tap to try again';
    default: return '';
  }
}

function drawPowerMeter() {
  const w = 560; const x = (VIEW.w - w) / 2; const y = VIEW.h - 118;
  drawPanel(ctx, x - 18, y - 34, w + 36, 86, 'rgba(14,18,38,0.82)', 'rgba(255,196,110,0.45)');
  drawLabel(ctx, 'CAST POWER', x, y - 14, 14, '#8fd4c1', 'left', 800);
  const zone = state.aimZone ? ZONES[state.aimZone] : null;
  if (zone) {
    drawLabel(ctx, `${zone.name} · ${zone.depth}`, x + w, y - 14, 16, '#ffe9a3', 'right', 800);
  }
  // Zone segments proportional to where the bobber lands.
  const segments = [
    { to: 31.7, color: '#3e9e8c', name: 'SHALLOWS' },
    { to: 70.2, color: '#3a6ec9', name: 'DEEPWATER' },
    { to: 100, color: '#c96a3a', name: 'REEF' },
  ];
  let from = 0;
  for (const seg of segments) {
    const sx = x + (from / 100) * w;
    const sw = ((seg.to - from) / 100) * w;
    ctx.fillStyle = seg.color;
    roundRectPath(ctx, sx + 1, y, sw - 2, 22, 6);
    ctx.fill();
    drawLabel(ctx, seg.name, sx + sw / 2, y + 12, 13, 'rgba(255,247,232,0.95)', 'center', 800);
    from = seg.to;
  }
  const needleX = x + (state.charge.power / 100) * w;
  ctx.fillStyle = '#fff7e8';
  ctx.beginPath();
  ctx.moveTo(needleX, y - 6);
  ctx.lineTo(needleX - 8, y - 18);
  ctx.lineTo(needleX + 8, y - 18);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(needleX - 2, y - 4, 4, 30);
}

function drawTensionBar() {
  const fight = state.fight;
  if (!fight) return;
  const w = 660; const x = (VIEW.w - w) / 2; const y = VIEW.h - 122;
  drawPanel(ctx, x - 20, y - 58, w + 40, 112, 'rgba(14,18,38,0.85)', 'rgba(255,196,110,0.5)');
  const label = tensionZoneLabel(fight);
  drawLabel(ctx, label.text, VIEW.w / 2, y - 36, 20, label.color, 'center', 800);
  // Fish-to-pier progress.
  ctx.fillStyle = 'rgba(90,110,160,0.45)';
  roundRectPath(ctx, x, y - 22, w, 10, 5); ctx.fill();
  ctx.fillStyle = '#8fd4c1';
  roundRectPath(ctx, x, y - 22, w * clamp(fight.progress, 0, 1), 10, 5); ctx.fill();
  drawLabel(ctx, 'PIER', x + w, y - 36, 12.5, 'rgba(200,214,242,0.8)', 'right', 800);

  const band = greenBandForRod(fight.rodTier);
  const zones = [
    { from: 0, to: 14, color: '#3a8cc9', name: 'SLACK' },
    { from: 14, to: band.low, color: '#c9a83a', name: '' },
    { from: band.low, to: band.high, color: '#3e9e57', name: 'PERFECT' },
    { from: band.high, to: 86, color: '#c9a83a', name: '' },
    { from: 86, to: 100, color: '#c93a2e', name: 'SNAP' },
  ];
  for (const z of zones) {
    const sx = x + (z.from / 100) * w;
    const sw = ((z.to - z.from) / 100) * w;
    ctx.fillStyle = z.color;
    roundRectPath(ctx, sx + 1, y, Math.max(4, sw - 2), 26, 6);
    ctx.fill();
    if (z.name && sw > 56) {
      drawLabel(ctx, z.name, sx + sw / 2, y + 14, 13.5, 'rgba(255,247,232,0.97)', 'center', 800);
    }
  }
  const needleX = x + (fight.tension / 100) * w;
  ctx.fillStyle = '#fff7e8';
  ctx.beginPath();
  ctx.moveTo(needleX, y - 5);
  ctx.lineTo(needleX - 9, y - 18);
  ctx.lineTo(needleX + 9, y - 18);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(needleX - 2.5, y - 3, 5, 34);
  if (fight.strain > 0.03) {
    drawLabel(ctx, `line strain ${Math.round(fight.strain * 100)}%`,
      x, y + 42, 14.5, '#ff8a7a', 'left', 800);
  }
  if (fight.slack > 0.03) {
    drawLabel(ctx, `hook slipping ${Math.round(fight.slack * 100)}%`,
      x + w, y + 42, 14.5, '#7fd4f0', 'right', 800);
  }
}

function drawCoverTitle() {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(20,10,40,0.65)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  const grad = ctx.createLinearGradient(0, 64, 0, 176);
  grad.addColorStop(0, '#fff3c4');
  grad.addColorStop(0.55, '#ffb36b');
  grad.addColorStop(1, '#ff7a4d');
  ctx.fillStyle = grad;
  ctx.font = '800 104px Georgia, "Times New Roman", serif';
  ctx.fillText('Lantern Tide', VIEW.w / 2 + 130, 128);
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ffe9d6';
  ctx.font = 'italic 600 27px Georgia, serif';
  ctx.fillText('fish the dusk harbour — the rare ones glow after dark', VIEW.w / 2 + 130, 196);
  ctx.restore();
}

function drawToast() {
  if (!state.toast || state.time > state.toast.until) return;
  const remain = state.toast.until - state.time;
  ctx.save();
  ctx.globalAlpha = clamp(remain / 0.5, 0, 1);
  drawPanel(ctx, VIEW.w / 2 - 240, 96, 480, state.toast.sub ? 76 : 54,
    'rgba(14,18,38,0.85)', 'rgba(255,196,110,0.55)');
  drawLabel(ctx, state.toast.text, VIEW.w / 2, state.toast.sub ? 122 : 124, 24, '#ffe9a3', 'center', 800);
  if (state.toast.sub) {
    drawLabel(ctx, state.toast.sub, VIEW.w / 2, 150, 16, '#d8ecf4', 'center', 600);
  }
  ctx.restore();
}

function drawMessage() {
  if (state.phase !== 'message' || !state.message) return;
  drawPanel(ctx, VIEW.w / 2 - 280, 150, 560, 118, 'rgba(14,18,38,0.9)', 'rgba(255,150,110,0.6)');
  drawLabel(ctx, state.message.title, VIEW.w / 2, 192, 34, '#ffb36b', 'center', 800);
  drawLabel(ctx, state.message.sub, VIEW.w / 2, 232, 17.5, '#d8ecf4', 'center', 600);
}

function drawBiteMark() {
  if (state.phase !== 'waiting' || !state.bitePlan?.biting) return;
  const bounce = Math.abs(Math.sin(state.time * 10)) * 12;
  ctx.save();
  ctx.shadowColor = 'rgba(255,90,77,0.8)';
  ctx.shadowBlur = 16;
  drawLabel(ctx, '!', state.bobberX, SURFACE_Y - 84 - bounce, 64, '#ff5a4d', 'center', 800);
  ctx.restore();
}

function draw() {
  state.buttons = [];
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  drawHarbourScene(ctx, state, state.time);
  if (state.phase === 'cover') drawCoverTitle();
  drawHud();
  drawToast();
  drawMessage();
  drawBiteMark();
  if (state.phase === 'charging') drawPowerMeter();
  if (state.phase === 'fighting') drawTensionBar();
  if (state.phase === 'caught') drawCatchCard(ctx, state, state.time);
  if (state.overlay === 'log') drawLogShopPanel(ctx, state, state.time);
  else drawPromptPill(promptForPhase(),
    state.bitePlan?.biting && state.phase === 'waiting' ? '#ff5a4d' : '#ffe9a3');
}

// ---------------------------------------------------------- shot scenes
// ?scene=cover|fight|catch|log holds the game at a readable instant for
// screenshots. These are the game's own states and rendering, seeded.

function seedCreelAndRecords() {
  const sample = [
    ['ember-minnow', 0.32, 6], ['brine-perch', 1.1, 24], ['copper-bream', 2.2, 52],
    ['kelp-dancer', 0.8, 21], ['cinder-koi', 2.6, 128], ['gloam-eel', 1.9, 102],
    ['starfall-trout', 3.1, 238],
  ];
  state.creel = sample.map(([speciesId, kg, price]) => ({ speciesId, kg, price }));
  state.records = {
    'ember-minnow': { count: 4, bestKg: 0.41 },
    'brine-perch': { count: 3, bestKg: 1.44 },
    'kelp-dancer': { count: 2, bestKg: 0.96 },
    'copper-bream': { count: 2, bestKg: 2.61 },
    'indigo-gurnard': { count: 1, bestKg: 1.87 },
    'cinder-koi': { count: 1, bestKg: 2.6 },
    'gloam-eel': { count: 1, bestKg: 1.9 },
    'starfall-trout': { count: 1, bestKg: 3.1 },
    'gilded-sunfish': { count: 1, bestKg: 4.8 },
  };
  state.caughtToday = 9;
  state.soldToday = 186;
  state.coins = 214;
  state.gear = { rod: 1, bait: 1, lantern: 1 };
}

function setupScene(name) {
  if (name === 'cover') {
    state.phase = 'cover';
    state.pose = 'cast';
    state.night = 0.24;
    state.clockMinutes = 18 * 60 + 52;
    state.creel = [{ speciesId: 'brine-perch', kg: 1.1, price: 24 }];
    state.caughtToday = 3;
    state.coins = 86;
    // The ambient shoal already glows where the cast will land.
  } else if (name === 'fight') {
    seedCreelAndRecords();
    state.phase = 'fighting';
    state.pose = 'fight';
    state.night = 0.42;
    state.clockMinutes = 19 * 60 + 34;
    const species = speciesById('gilded-sunfish');
    state.fight = makeFight(species, 1);
    state.fight.tension = 57;
    state.fight.progress = 0.55;
    state.fightLength = 174;
    state.hookX = 1010;
    state.holding = true;
    spawnSplash(836, SURFACE_Y + 2, 46);
    showToast('It surges!', 'Ease off — let the tension fall.', 999);
  } else if (name === 'catch') {
    seedCreelAndRecords();
    state.phase = 'caught';
    state.pose = 'caught';
    state.night = 0.78;
    state.clockMinutes = 20 * 60 + 26;
    const species = speciesById('old-king-lantern');
    state.records['old-king-lantern'] = { count: 1, bestKg: 8.42 };
    state.creel.push({ speciesId: species.id, kg: 8.42, price: 1516 });
    state.caughtToday = 10;
    state.lastCatch = { species, kg: 8.42, price: 1516, isRecord: true };
    state.caughtAt = -10;
    spawnSparkles(760, 280, 40);
  } else if (name === 'log') {
    seedCreelAndRecords();
    state.phase = 'ready';
    state.pose = 'idle';
    state.overlay = 'log';
    state.night = 0.6;
    state.clockMinutes = 20 * 60 + 4;
  }
  if (name) setStatus(`Lantern Tide — ${name} scene.`);
}

// -------------------------------------------------------------------- boot

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(VIEW.w * scale * dpr);
  canvas.height = Math.round(VIEW.h * scale * dpr);
  canvas.style.width = `${Math.round(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.round(VIEW.h * scale)}px`;
  ctx.setTransform(canvas.width / VIEW.w, 0, 0, canvas.height / VIEW.h, 0, 0);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
setupScene(sceneParam);
setStatus('Lantern Tide. Hold space or press and hold to charge your cast.');

let lastTimestamp = performance.now();
function frame(now) {
  const dt = clamp((now - lastTimestamp) / 1000, 0, 0.05);
  lastTimestamp = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small, honest handle for automated playtests: read the state, and
// hurry a bite along instead of waiting out the harbour's patience.
window.__lanternTide = {
  version: '1.0.0',
  speciesCount: SPECIES.length,
  getState() {
    return {
      phase: state.phase,
      overlay: state.overlay,
      night: state.night,
      coins: state.coins,
      creel: state.creel.length,
      creelValue: creelValue(state.creel),
      caughtToday: state.caughtToday,
      gear: { ...state.gear },
      biting: Boolean(state.bitePlan?.biting),
      tension: state.fight ? state.fight.tension : null,
      progress: state.fight ? state.fight.progress : null,
      lastCatch: state.lastCatch
        ? { name: state.lastCatch.species.name, kg: state.lastCatch.kg, price: state.lastCatch.price }
        : null,
    };
  },
  forceBite() {
    if (state.phase === 'waiting' && state.bitePlan && !state.bitePlan.biting) {
      state.bitePlan.nibblesLeft = 0;
      state.bitePlan.elapsed = state.bitePlan.approachSeconds + 1;
      state.bitePlan.nibbleTimer = 0;
    }
  },
};
