// shop.js — what the day was worth: the catch log (every species, ticked
// when caught, with its best weight) beside the harbour shop, where the
// creel sells for coins and coins become a steadier rod, keener bait and
// a brighter lantern. Also the catch card that lands each fish.

import { SPECIES, starsText, formatKg } from './species.js';
import { drawFish, drawPanel, drawLabel, roundRectPath, withAlpha } from './render.js';

export const GEAR = {
  rod: {
    label: 'Rod',
    tiers: [
      { name: 'Driftwood Rod', price: 0, effect: 'the pier classic' },
      { name: 'Bamboo Rod', price: 60, effect: 'wider green band, softer surges' },
      { name: 'Carbon Rod', price: 160, effect: 'much steadier under strain' },
      { name: 'Lanternwood Rod', price: 380, effect: 'holds a kingfish, barely bends' },
    ],
  },
  bait: {
    label: 'Bait',
    tiers: [
      { name: 'Bread Crust', price: 0, effect: 'fish take their time' },
      { name: 'Glow Worms', price: 45, effect: 'faster bites, rarer fish' },
      { name: 'Moon Moths', price: 130, effect: 'quick bites, rare fish rise' },
      { name: 'Starfall Lure', price: 320, effect: 'the deep comes up to look' },
    ],
  },
  lantern: {
    label: 'Lantern',
    tiers: [
      { name: 'Tin Lantern', price: 0, effect: 'a modest pool of light' },
      { name: 'Brass Lantern', price: 50, effect: 'night fish gather closer' },
      { name: 'Harbour Lantern', price: 150, effect: 'rare glow-fish at night' },
      { name: 'Old King Lantern', price: 360, effect: 'the reef answers its own light' },
    ],
  },
};

export function creelValue(creel) {
  return creel.reduce((sum, fish) => sum + fish.price, 0);
}

export function dayWorth(state) {
  return state.soldToday + creelValue(state.creel);
}

// Sell everything in the creel. Returns the coins gained (0 if empty).
export function sellCreel(state) {
  const gained = creelValue(state.creel);
  if (gained <= 0) return 0;
  state.coins += gained;
  state.soldToday += gained;
  state.creel = [];
  return gained;
}

// Buy the next tier of a gear line. Returns 'bought' | 'maxed' | 'poor'.
export function buyNextGear(state, gearId) {
  const tier = state.gear[gearId];
  const next = GEAR[gearId].tiers[tier + 1];
  if (!next) return 'maxed';
  if (state.coins < next.price) return 'poor';
  state.coins -= next.price;
  state.gear[gearId] = tier + 1;
  return 'bought';
}

function drawButton(ctx, state, x, y, w, h, label, action, opts = {}) {
  const enabled = opts.enabled !== false;
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 11);
  ctx.fillStyle = enabled ? (opts.fill || '#e8763a') : 'rgba(90,100,130,0.5)';
  ctx.fill();
  ctx.strokeStyle = enabled ? 'rgba(255,217,160,0.8)' : 'rgba(160,170,200,0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  drawLabel(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 17,
    enabled ? '#fff7e8' : 'rgba(220,228,245,0.6)', 'center', 800);
  ctx.restore();
  if (enabled) state.buttons.push({ x, y, w, h, action });
}

function drawSpeciesCard(ctx, species, record, x, y, w, h, time) {
  const caught = record && record.count > 0;
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 14);
  ctx.fillStyle = caught ? 'rgba(38,48,84,0.92)' : 'rgba(22,28,52,0.85)';
  ctx.fill();
  ctx.strokeStyle = caught && species.stars >= 4
    ? 'rgba(255,210,77,0.9)' : 'rgba(140,160,210,0.35)';
  ctx.lineWidth = caught && species.stars >= 4 ? 2.4 : 1.4;
  ctx.stroke();
  drawFish(ctx, species, x + w / 2, y + 52,
    Math.min(w * 0.78, 118, 92 / species.bodyDepth), 1, time, {
    silhouette: !caught, glowScale: caught ? 0.7 : 0, wagSpeed: 4,
  });
  drawLabel(ctx, caught ? species.name : '· · ·', x + w / 2, y + 102, 16.5,
    caught ? '#fff3d6' : 'rgba(180,195,230,0.55)', 'center', 800);
  drawLabel(ctx, starsText(species.stars), x + w / 2, y + 124, 15,
    caught ? '#ffd24d' : 'rgba(180,195,230,0.4)', 'center', 700);
  if (caught) {
    drawLabel(ctx, `best ${formatKg(record.bestKg)}  ·  ×${record.count}`,
      x + w / 2, y + 146, 14.5, '#a8d8c8', 'center', 700);
    // The tick: this one is in the log for good.
    ctx.fillStyle = '#5ec46e';
    ctx.beginPath(); ctx.arc(x + w - 18, y + 18, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff7e8';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + w - 24, y + 18);
    ctx.lineTo(x + w - 20, y + 23);
    ctx.lineTo(x + w - 12, y + 12);
    ctx.stroke();
  } else {
    drawLabel(ctx, 'not yet caught', x + w / 2, y + 146, 14,
      'rgba(180,195,230,0.5)', 'center', 600);
  }
  ctx.restore();
}

function drawGearRow(ctx, state, gearId, x, y, w) {
  const gear = GEAR[gearId];
  const tier = state.gear[gearId];
  const current = gear.tiers[tier];
  const next = gear.tiers[tier + 1];
  ctx.save();
  roundRectPath(ctx, x, y, w, 86, 14);
  ctx.fillStyle = 'rgba(30,40,72,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,160,210,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  drawLabel(ctx, gear.label.toUpperCase(), x + 16, y + 20, 13, '#8fd4c1', 'left', 800);
  drawLabel(ctx, current.name, x + 16, y + 44, 19, '#fff3d6', 'left', 800);
  // Tier pips.
  for (let i = 0; i < gear.tiers.length; i++) {
    ctx.fillStyle = i <= tier ? '#ffd24d' : 'rgba(160,175,215,0.35)';
    ctx.beginPath(); ctx.arc(x + 20 + i * 18, y + 68, 5.5, 0, Math.PI * 2); ctx.fill();
  }
  if (next) {
    drawLabel(ctx, next.effect, x + w - 16, y + 20, 13.5, 'rgba(200,214,242,0.85)', 'right', 600);
    drawButton(ctx, state, x + w - 138, y + 36, 122, 38,
      `Buy · ${next.price}c`, `buy:${gearId}`,
      { enabled: state.coins >= next.price, size: 16 });
  } else {
    drawLabel(ctx, 'finest on the pier', x + w - 16, y + 48, 15, '#ffd24d', 'right', 700);
  }
  ctx.restore();
}

// The combined log & shop: species grid on the left, the day's money and
// the gear shelf on the right — one glance says what the day was worth.
export function drawLogShopPanel(ctx, state, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,8,22,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  drawPanel(ctx, 74, 44, 1132, 632, 'rgba(14,18,38,0.96)');
  drawLabel(ctx, 'Harbour Log & Shop', 112, 92, 34, '#fff3d6', 'left', 800);
  drawLabel(ctx, `${state.caughtToday} caught today · day worth ${dayWorth(state)}c · purse ${state.coins}c`,
    112, 126, 18, '#a8d8c8', 'left', 700);
  drawButton(ctx, state, 1128, 66, 46, 42, '✕', 'close-panel', { fill: '#3a4468', size: 19 });

  const gridX = 112; const gridY = 152;
  const cardW = 132; const cardH = 164; const gap = 12;
  SPECIES.forEach((species, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    drawSpeciesCard(ctx, species, state.records[species.id],
      gridX + col * (cardW + gap), gridY + row * (cardH + gap), cardW, cardH, time);
  });
  const found = SPECIES.filter((s) => state.records[s.id]?.count > 0).length;
  drawLabel(ctx, `Log complete: ${found} / ${SPECIES.length} species — the reef keeps its secrets after dark.`,
    gridX, gridY + 2 * cardH + gap + 26, 16, 'rgba(200,214,242,0.9)', 'left', 600);

  const shopX = 856; const shopW = 318;
  drawLabel(ctx, `CREEL · ${state.creel.length} fish · ${creelValue(state.creel)}c`,
    shopX, 166, 16, '#8fd4c1', 'left', 800);
  drawButton(ctx, state, shopX, 184, shopW, 48,
    state.creel.length ? `Sell the creel · +${creelValue(state.creel)}c` : 'Creel is empty',
    'sell-creel', { enabled: state.creel.length > 0, fill: '#3e9e57', size: 18 });
  drawGearRow(ctx, state, 'rod', shopX, 248, shopW);
  drawGearRow(ctx, state, 'bait', shopX, 346, shopW);
  drawGearRow(ctx, state, 'lantern', shopX, 444, shopW);
  drawLabel(ctx, 'L / B or ✕ to return to the pier', shopX + shopW / 2, 560, 15,
    'rgba(200,214,242,0.75)', 'center', 600);
  drawLabel(ctx, `Sold today: ${state.soldToday}c`, shopX + shopW / 2, 588, 16,
    '#ffd24d', 'center', 700);
  ctx.restore();
}

// The landed-fish card: big portrait, name, stars, weight, price, and the
// running creel count so every catch visibly counts.
export function drawCatchCard(ctx, state, time) {
  const catchInfo = state.lastCatch;
  if (!catchInfo) return;
  const species = catchInfo.species;
  const w = 600; const h = 438;
  const x = (1280 - w) / 2 + 120;
  const y = 128;
  ctx.save();
  if (species.stars >= 4) {
    const halo = ctx.createRadialGradient(x + w / 2, y + h / 2, 60, x + w / 2, y + h / 2, 460);
    halo.addColorStop(0, withAlpha(species.colors.glow, 0.30));
    halo.addColorStop(1, withAlpha(species.colors.glow, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(x - 180, y - 120, w + 360, h + 240);
  }
  drawPanel(ctx, x, y, w, h, 'rgba(14,20,42,0.94)',
    species.stars >= 4 ? 'rgba(255,210,77,0.95)' : 'rgba(255,196,110,0.6)');
  drawLabel(ctx, catchInfo.isRecord ? '★ NEW RECORD ★' : 'LANDED!',
    x + w / 2, y + 40, 21, species.stars >= 4 ? '#ffd24d' : '#8fd4c1', 'center', 800);
  drawFish(ctx, species, x + w / 2, y + 148, species.stars >= 5 ? 262 : 244, 1, time, {
    glowScale: 1, wagSpeed: 5,
  });
  drawLabel(ctx, species.name, x + w / 2, y + 248, 40, '#fff3d6', 'center', 800);
  drawLabel(ctx, starsText(species.stars), x + w / 2, y + 286, 26, '#ffd24d', 'center', 700);
  const stats = [
    ['WEIGHT', formatKg(catchInfo.kg)],
    ['SELLS FOR', `${catchInfo.price}c`],
    ['CREEL', `${state.creel.length} fish · ${creelValue(state.creel)}c`],
  ];
  stats.forEach(([label, value], i) => {
    const sx = x + 108 + i * 192;
    drawLabel(ctx, label, sx, y + 330, 14, '#8fd4c1', 'center', 800);
    drawLabel(ctx, value, sx, y + 360, 25, '#fff7e8', 'center', 800);
  });
  drawLabel(ctx, species.blurb, x + w / 2, y + 400, 16.5,
    'rgba(210,222,248,0.92)', 'center', 600);
  ctx.restore();
}
