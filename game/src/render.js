// render.js — all of Lantern Tide is drawn with Canvas code: a dusk harbour
// that deepens into night, a lantern-lit pier, the fisherman and his rod,
// glowing fish under the surface, and every species' body, fins and pattern.
// No images, no fonts, no network — shapes, gradients and light.

import { SPECIES } from './species.js';

export const VIEW = { w: 1280, h: 720 };
export const SURFACE_Y = 368;

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mixColor(hexA, hexB, t) {
  const a = hexRgb(hexA); const b = hexRgb(hexB);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}
export function withAlpha(hex, alpha) {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y); ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr); ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h); ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr); ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

export function drawPanel(ctx, x, y, w, h, fill = 'rgba(16,20,38,0.88)', stroke = 'rgba(255,196,110,0.55)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  roundRectPath(ctx, x, y, w, h, 18);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

export function drawLabel(ctx, text, x, y, size, color, align = 'left', weight = 700) {
  ctx.save();
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// Deterministic sparkle hash so the water shimmers the same way every frame
// for a given index — no stored state, no flicker between screenshots.
function hash01(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// ---------------------------------------------------------------- fish art

function fishBodyPath(ctx, species, length) {
  const L = length;
  const D = length * species.bodyDepth;
  ctx.beginPath();
  if (species.shape === 'eel') {
    // A long tapering ribbon; the wave is added by the caller via segments.
    ctx.moveTo(-L / 2, 0);
    ctx.quadraticCurveTo(-L * 0.1, -D * 0.9, L * 0.34, -D * 0.55);
    ctx.quadraticCurveTo(L / 2, -D * 0.2, L / 2, 0);
    ctx.quadraticCurveTo(L / 2, D * 0.2, L * 0.34, D * 0.55);
    ctx.quadraticCurveTo(-L * 0.1, D * 0.9, -L / 2, 0);
  } else if (species.shape === 'round' || species.shape === 'lantern') {
    ctx.moveTo(-L * 0.42, 0);
    ctx.bezierCurveTo(-L * 0.4, -D * 0.62, L * 0.05, -D * 0.72, L * 0.34, -D * 0.34);
    ctx.bezierCurveTo(L * 0.52, -D * 0.1, L * 0.52, D * 0.1, L * 0.34, D * 0.34);
    ctx.bezierCurveTo(L * 0.05, D * 0.72, -L * 0.4, D * 0.62, -L * 0.42, 0);
  } else {
    ctx.moveTo(-L / 2, 0);
    ctx.bezierCurveTo(-L * 0.28, -D * 0.62, L * 0.12, -D * 0.58, L * 0.38, -D * 0.22);
    ctx.quadraticCurveTo(L / 2, -D * 0.05, L / 2, 0);
    ctx.quadraticCurveTo(L / 2, D * 0.05, L * 0.38, D * 0.22);
    ctx.bezierCurveTo(L * 0.12, D * 0.58, -L * 0.28, D * 0.62, -L / 2, 0);
  }
  ctx.closePath();
}

function drawFishPattern(ctx, species, length, time) {
  const L = length;
  const D = length * species.bodyDepth;
  const c = species.colors;
  ctx.save();
  fishBodyPath(ctx, species, length);
  ctx.clip();
  if (species.pattern === 'stripes' || species.pattern === 'bands') {
    ctx.fillStyle = withAlpha(c.mark, species.pattern === 'bands' ? 0.55 : 0.4);
    const bands = species.pattern === 'bands' ? 4 : 5;
    for (let i = 0; i < bands; i++) {
      const bx = -L * 0.34 + i * (L * 0.17);
      ctx.save();
      ctx.translate(bx, 0);
      ctx.rotate(0.22);
      ctx.fillRect(-L * 0.035, -D * 0.75, L * 0.07, D * 1.5);
      ctx.restore();
    }
  } else if (species.pattern === 'spots' || species.pattern === 'speckle') {
    ctx.fillStyle = withAlpha(c.mark, species.pattern === 'speckle' ? 0.85 : 0.45);
    const n = species.pattern === 'speckle' ? 26 : 12;
    for (let i = 0; i < n; i++) {
      const px = -L * 0.42 + hash01(i * 3 + length) * L * 0.8;
      const py = (hash01(i * 7 + 1) - 0.5) * D * 0.95;
      const r = L * (species.pattern === 'speckle' ? 0.016 : 0.04) * (0.6 + hash01(i) * 0.9);
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'patches') {
    ctx.fillStyle = withAlpha(c.mark, 0.9);
    const patches = [[-0.28, -0.12, 0.16], [0.02, 0.16, 0.13], [0.26, -0.18, 0.11], [-0.05, -0.3, 0.09]];
    for (const [fx, fy, fr] of patches) {
      ctx.beginPath();
      ctx.ellipse(fx * L, fy * D * 1.6, fr * L, fr * L * 0.62, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'glowspots') {
    for (let i = 0; i < 7; i++) {
      const px = -L * 0.38 + i * L * 0.12;
      const pulse = 0.65 + 0.35 * Math.sin(time * 3 + i * 1.3);
      const grad = ctx.createRadialGradient(px, 0, 0, px, 0, L * 0.07);
      grad.addColorStop(0, withAlpha(c.mark, 0.95 * pulse));
      grad.addColorStop(1, withAlpha(c.mark, 0));
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(px, 0, L * 0.07, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Belly light: a soft pale wash along the underside.
  const belly = ctx.createLinearGradient(0, -D * 0.7, 0, D * 0.7);
  belly.addColorStop(0, 'rgba(255,255,255,0)');
  belly.addColorStop(1, withAlpha(c.belly, 0.55));
  ctx.fillStyle = belly;
  ctx.fillRect(-L / 2, -D * 0.75, L, D * 1.5);
  ctx.restore();
}

// Draw one fish centred at (x, y), head toward `dir` (1 right, -1 left).
export function drawFish(ctx, species, x, y, length, dir, time, opts = {}) {
  const c = species.colors;
  const wag = Math.sin(time * (opts.wagSpeed || 6) + (opts.phase || 0));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(opts.angle || 0);
  ctx.scale(dir, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

  const glowScale = opts.glowScale ?? (species.stars >= 4 ? 1 : species.stars === 3 ? 0.55 : 0.22);
  if (glowScale > 0.03 && !opts.silhouette) {
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, length * 0.85);
    halo.addColorStop(0, withAlpha(c.glow, 0.34 * glowScale));
    halo.addColorStop(1, withAlpha(c.glow, 0));
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, length * 0.85, 0, Math.PI * 2); ctx.fill();
  }

  const L = length;
  const D = length * species.bodyDepth;
  const tailSwing = wag * L * 0.07;

  // Tail fin, capped so round-bodied fish do not grow a sail.
  const tailHalf = Math.min(D * 0.62, L * 0.30);
  ctx.fillStyle = opts.silhouette ? 'rgba(10,18,34,0.85)' : withAlpha(c.fin, 0.92);
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.60, -tailHalf * 0.88 + tailSwing, -L * 0.66, -tailHalf + tailSwing);
  ctx.quadraticCurveTo(-L * 0.56, tailSwing * 0.6, -L * 0.66, tailHalf + tailSwing);
  ctx.quadraticCurveTo(-L * 0.60, tailHalf * 0.88 + tailSwing, -L * 0.42, 0);
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-L * 0.22, -D * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -Math.min(D * 0.85, L * 0.34), L * 0.24, -D * 0.34);
  ctx.quadraticCurveTo(0, -D * 0.5, -L * 0.22, -D * 0.42);
  ctx.fill();

  // Body.
  const bodyGrad = ctx.createLinearGradient(0, -D * 0.7, 0, D * 0.7);
  if (opts.silhouette) {
    bodyGrad.addColorStop(0, 'rgba(12,22,40,0.9)');
    bodyGrad.addColorStop(1, 'rgba(8,14,28,0.9)');
  } else {
    bodyGrad.addColorStop(0, c.back);
    bodyGrad.addColorStop(0.55, mixColor(c.back, c.belly, 0.45));
    bodyGrad.addColorStop(1, c.belly);
  }
  fishBodyPath(ctx, species, length);
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  if (!opts.silhouette) drawFishPattern(ctx, species, length, time);

  // The Old King carries his lantern on a stalk — the reef's lit window.
  if (species.shape === 'lantern' && !opts.silhouette) {
    ctx.strokeStyle = withAlpha(c.fin, 0.95);
    ctx.lineWidth = Math.max(2, L * 0.02);
    ctx.beginPath();
    ctx.moveTo(L * 0.3, -D * 0.4);
    ctx.quadraticCurveTo(L * 0.52, -D * 0.85, L * 0.62, -D * 0.55);
    ctx.stroke();
    const lampPulse = 0.8 + 0.2 * Math.sin(time * 2.6);
    const lamp = ctx.createRadialGradient(L * 0.63, -D * 0.52, 0, L * 0.63, -D * 0.52, L * 0.3);
    lamp.addColorStop(0, withAlpha('#ffe9a3', 0.95 * lampPulse));
    lamp.addColorStop(0.25, withAlpha('#ffd24d', 0.75 * lampPulse));
    lamp.addColorStop(1, withAlpha('#ffd24d', 0));
    ctx.fillStyle = lamp;
    ctx.beginPath(); ctx.arc(L * 0.63, -D * 0.52, L * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(L * 0.63, -D * 0.52, L * 0.045, 0, Math.PI * 2); ctx.fill();
  }

  // Pectoral fin, gill curve, eye, mouth.
  if (!opts.silhouette) {
    ctx.fillStyle = withAlpha(c.fin, 0.85);
    ctx.save();
    ctx.translate(L * 0.16, D * 0.22);
    ctx.rotate(0.7 + wag * 0.25);
    ctx.beginPath();
    ctx.ellipse(0, L * 0.07, L * 0.045, L * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(20,26,44,0.35)';
    ctx.lineWidth = Math.max(1.2, L * 0.012);
    ctx.beginPath();
    ctx.arc(L * 0.26, 0, D * 0.42, -1.1, 1.1);
    ctx.stroke();
    const eyeX = L * 0.36; const eyeY = -D * 0.14;
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath(); ctx.arc(eyeX, eyeY, L * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16203a';
    ctx.beginPath(); ctx.arc(eyeX + L * 0.012, eyeY, L * 0.026, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(eyeX + L * 0.02, eyeY - L * 0.012, L * 0.01, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,26,44,0.5)';
    ctx.beginPath();
    ctx.arc(L * 0.47, D * 0.08, L * 0.035, 0.4, 2.4);
    ctx.stroke();
  }
  ctx.restore();
}

// Ambient harbour fish: a fixed, seeded shoal so the water always lives.
export function createAmbientFish(rand) {
  const shoal = [];
  const picks = [0, 1, 2, 3, 0, 5, 1, 4, 2, 6, 3, 7, 8, 1, 0, 9];
  for (let i = 0; i < picks.length; i++) {
    const species = SPECIES[picks[i]];
    shoal.push({
      species,
      x: 478 + ((i + 0.15 + rand() * 0.7) / picks.length) * 692,
      y: SURFACE_Y + 66 + ((i * 5) % 7) / 6 * 218 + rand() * 26,
      length: species.stars >= 4 ? 78 + rand() * 30 : 46 + rand() * 36,
      dir: rand() > 0.5 ? 1 : -1,
      speed: 9 + rand() * 16,
      phase: rand() * Math.PI * 2,
      bob: 5 + rand() * 9,
    });
  }
  return shoal;
}

export function updateAmbientFish(shoal, dt, time) {
  for (const fish of shoal) {
    fish.x += fish.dir * fish.speed * dt;
    if (fish.x > 1185) fish.dir = -1;
    if (fish.x < 452) fish.dir = 1;
    fish.drawY = fish.y + Math.sin(time * 0.9 + fish.phase) * fish.bob;
  }
}

// ------------------------------------------------------------------- scene

function drawSky(ctx, night, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  sky.addColorStop(0, mixColor('#43306e', '#070d24', night));
  sky.addColorStop(0.42, mixColor('#a34a72', '#16204a', night));
  sky.addColorStop(0.74, mixColor('#e8734a', '#2c3568', night));
  sky.addColorStop(1, mixColor('#ffb36b', '#4a4478', night));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, SURFACE_Y);

  // Stars fade in with the dark.
  if (night > 0.08) {
    for (let i = 0; i < 110; i++) {
      const sx = hash01(i * 3) * VIEW.w;
      const sy = hash01(i * 7 + 2) * 250;
      const tw = 0.5 + 0.5 * Math.sin(time * 2 + i * 1.7);
      ctx.fillStyle = `rgba(255,244,214,${(night * (0.35 + 0.6 * tw)).toFixed(3)})`;
      const r = hash01(i * 11) > 0.85 ? 2 : 1.2;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
    // Crescent moon, top right.
    ctx.save();
    ctx.globalAlpha = clamp(night * 1.4, 0, 1);
    const moonGrad = ctx.createRadialGradient(1132, 84, 4, 1132, 84, 64);
    moonGrad.addColorStop(0, 'rgba(255,243,196,0.5)');
    moonGrad.addColorStop(1, 'rgba(255,243,196,0)');
    ctx.fillStyle = moonGrad;
    ctx.beginPath(); ctx.arc(1132, 84, 64, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fdf3d0';
    ctx.beginPath(); ctx.arc(1132, 84, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(214,196,150,0.55)';
    for (const [cx, cy, cr] of [[1122, 76, 5], [1140, 92, 4], [1134, 72, 3]]) {
      ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // The setting sun, sinking toward the deepwater, with a warm halo.
  const sunX = 1006;
  const sunY = lerp(302, 392, night);
  if (night < 0.92) {
    const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 260);
    halo.addColorStop(0, `rgba(255,176,92,${0.55 * (1 - night)})`);
    halo.addColorStop(0.4, `rgba(255,122,77,${0.28 * (1 - night)})`);
    halo.addColorStop(1, 'rgba(255,122,77,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
    const sunGrad = ctx.createLinearGradient(0, sunY - 52, 0, sunY + 52);
    sunGrad.addColorStop(0, '#ffe9a3');
    sunGrad.addColorStop(0.6, '#ffb36b');
    sunGrad.addColorStop(1, '#ff7a4d');
    ctx.fillStyle = sunGrad;
    ctx.beginPath(); ctx.arc(sunX, sunY, 50, 0, Math.PI * 2); ctx.fill();
  }

  // Layered headlands and a lighthouse keeping the reef.
  ctx.fillStyle = mixColor('#5c3a63', '#101736', night);
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  ctx.lineTo(0, 318); ctx.quadraticCurveTo(150, 262, 300, 316);
  ctx.quadraticCurveTo(430, 352, 560, SURFACE_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = mixColor('#4a2f58', '#0b1229', night);
  ctx.beginPath();
  ctx.moveTo(760, SURFACE_Y);
  ctx.quadraticCurveTo(900, 288, 1030, 330);
  ctx.quadraticCurveTo(1150, 300, 1280, 336);
  ctx.lineTo(1280, SURFACE_Y);
  ctx.closePath(); ctx.fill();

  // Lighthouse on the right rocks, beam sweeping as night falls.
  const lx = 1206; const ly = 336;
  ctx.fillStyle = mixColor('#3a2a4a', '#0a1024', night);
  ctx.beginPath();
  ctx.moveTo(lx - 52, SURFACE_Y + 6); ctx.lineTo(lx - 20, ly - 6);
  ctx.lineTo(lx + 34, ly - 2); ctx.lineTo(lx + 58, SURFACE_Y + 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8ddc8';
  ctx.beginPath();
  ctx.moveTo(lx - 11, ly); ctx.lineTo(lx - 8, ly - 64); ctx.lineTo(lx + 8, ly - 64); ctx.lineTo(lx + 11, ly);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c24a3a';
  ctx.fillRect(lx - 10, ly - 46, 20, 12);
  ctx.fillRect(lx - 9, ly - 24, 18, 11);
  ctx.fillStyle = '#2a2438';
  ctx.fillRect(lx - 10, ly - 76, 20, 13);
  ctx.beginPath();
  ctx.moveTo(lx - 13, ly - 76); ctx.lineTo(lx, ly - 90); ctx.lineTo(lx + 13, ly - 76);
  ctx.closePath(); ctx.fill();
  const lampGlow = 0.35 + night * 0.65;
  const lg = ctx.createRadialGradient(lx, ly - 70, 0, lx, ly - 70, 54);
  lg.addColorStop(0, `rgba(255,233,163,${0.9 * lampGlow})`);
  lg.addColorStop(1, 'rgba(255,233,163,0)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(lx, ly - 70, 54, 0, Math.PI * 2); ctx.fill();
  if (night > 0.25) {
    const beamAngle = Math.sin(time * 0.35) * 0.5 - 2.75;
    ctx.save();
    ctx.translate(lx, ly - 70);
    ctx.rotate(beamAngle);
    const beam = ctx.createLinearGradient(0, 0, 430, 0);
    beam.addColorStop(0, `rgba(255,233,163,${0.20 * night})`);
    beam.addColorStop(1, 'rgba(255,233,163,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(430, -34); ctx.lineTo(430, 34);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // A small sailboat heading home across the sunset.
  const boatX = 742 + Math.sin(time * 0.11) * 16;
  const boatY = SURFACE_Y - 4 + Math.sin(time * 1.3) * 2.4;
  ctx.save();
  ctx.translate(boatX, boatY);
  ctx.fillStyle = mixColor('#33244a', '#0a1024', night);
  ctx.beginPath();
  ctx.moveTo(-34, 0); ctx.lineTo(36, 0); ctx.lineTo(24, 11); ctx.lineTo(-22, 11);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = mixColor('#33244a', '#0a1024', night);
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -58); ctx.stroke();
  ctx.fillStyle = mixColor('#f2e3c8', '#8a90b8', night);
  ctx.beginPath();
  ctx.moveTo(3, -56); ctx.lineTo(3, -4); ctx.lineTo(30, -4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = mixColor('#e8b48a', '#6a7098', night);
  ctx.beginPath();
  ctx.moveTo(-3, -50); ctx.lineTo(-3, -4); ctx.lineTo(-24, -4);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  // Birds going home in a loose V.
  ctx.strokeStyle = `rgba(38,26,54,${0.75 - night * 0.4})`;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const bx = 300 + i * 46 + Math.sin(time * 0.4 + i) * 6;
    const by = 118 - Math.abs(i - 3) * -13 + Math.sin(time * 2.2 + i * 1.4) * 3;
    const flap = Math.sin(time * 6 + i * 1.1) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 3, bx + 9, by + flap);
    ctx.stroke();
  }
}

function drawSea(ctx, night, time, state) {
  const sea = ctx.createLinearGradient(0, SURFACE_Y, 0, VIEW.h);
  sea.addColorStop(0, mixColor('#2e7d8c', '#173a52', night));
  sea.addColorStop(0.35, mixColor('#1d5a74', '#0e2c44', night));
  sea.addColorStop(1, mixColor('#0d2f4a', '#050f20', night));
  ctx.fillStyle = sea;
  ctx.fillRect(0, SURFACE_Y, VIEW.w, VIEW.h - SURFACE_Y);

  // Sun / moon glitter path on the surface.
  const glitterX = night > 0.6 ? 1132 : 1006;
  for (let i = 0; i < 90; i++) {
    const row = hash01(i * 13);
    const gy = SURFACE_Y + 4 + row * 120;
    const spread = 26 + row * 150;
    const gx = glitterX + (hash01(i * 17 + 3) - 0.5) * spread * 2
      + Math.sin(time * 2.4 + i * 2.1) * 7;
    const w = 8 + hash01(i * 19) * 30 * (0.4 + row);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.8 + i * 2.7));
    ctx.fillStyle = night > 0.6
      ? `rgba(220,232,255,${0.28 * tw})`
      : `rgba(255,${170 + Math.floor(hash01(i) * 50)},92,${0.5 * tw * (1 - night * 0.5)})`;
    roundRectPath(ctx, gx - w / 2, gy, w, 2.6, 1.3);
    ctx.fill();
  }

  // God-rays slanting into the deepwater.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const rx = 640 + i * 130 + Math.sin(time * 0.3 + i) * 14;
    const ray = ctx.createLinearGradient(rx, SURFACE_Y, rx - 90, VIEW.h);
    ray.addColorStop(0, `rgba(255,196,110,${0.10 * (1 - night * 0.75)})`);
    ray.addColorStop(1, 'rgba(255,196,110,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(rx, SURFACE_Y);
    ctx.lineTo(rx + 56, SURFACE_Y);
    ctx.lineTo(rx - 30, VIEW.h);
    ctx.lineTo(rx - 130, VIEW.h);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Zone bands: a whisper of tint plus a named buoy line, so aiming a cast
  // at shallows / deepwater / reef is a readable choice.
  const zones = [
    { from: 462, to: 712, name: 'SHALLOWS · 2 m', tint: 'rgba(127,212,193,0.07)' },
    { from: 712, to: 986, name: 'DEEPWATER · 9 m', tint: 'rgba(90,140,240,0.07)' },
    { from: 986, to: 1224, name: 'REEF EDGE · 6 m', tint: 'rgba(255,176,92,0.08)' },
  ];
  for (const zone of zones) {
    ctx.fillStyle = zone.tint;
    ctx.fillRect(zone.from, SURFACE_Y, zone.to - zone.from, VIEW.h - SURFACE_Y);
    const active = state && state.aimZone === zone.name.split(' ')[0].toLowerCase()
      || (state && state.aimZone === 'reef' && zone.name.startsWith('REEF'));
    ctx.save();
    ctx.globalAlpha = active ? 1 : 0.62;
    const labelW = ctx.measureText(zone.name).width;
    drawLabel(ctx, zone.name, (zone.from + zone.to) / 2, SURFACE_Y + 24, 15,
      active ? '#ffe9a3' : 'rgba(232,242,248,0.85)', 'center', 800);
    ctx.restore();
    void labelW;
  }
  ctx.strokeStyle = 'rgba(232,242,248,0.20)';
  ctx.setLineDash([4, 7]);
  ctx.lineWidth = 1.6;
  for (const x of [712, 986]) {
    ctx.beginPath(); ctx.moveTo(x, SURFACE_Y + 8); ctx.lineTo(x, 660); ctx.stroke();
  }
  ctx.setLineDash([]);

  // Buoys marking the zone edges, bobbing on the swell.
  for (const bx of [712, 986]) {
    const by = SURFACE_Y + Math.sin(time * 1.7 + bx) * 3.4;
    ctx.fillStyle = '#c24a3a';
    ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2ede2';
    ctx.fillRect(bx - 9, by - 3, 18, 6);
    ctx.fillStyle = '#ffe9a3';
    ctx.beginPath(); ctx.arc(bx, by - 12, 3.4, 0, Math.PI * 2); ctx.fill();
  }

  // Surface wave line with a bright crest.
  ctx.beginPath();
  for (let x = 0; x <= VIEW.w; x += 16) {
    const y = SURFACE_Y + Math.sin(x * 0.02 + time * 2.1) * 2.6 + Math.sin(x * 0.005 - time * 1.2) * 2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = `rgba(255,217,160,${0.75 - night * 0.3})`;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.beginPath();
  for (let x = 0; x <= VIEW.w; x += 16) {
    const y = SURFACE_Y + 7 + Math.sin(x * 0.016 - time * 1.6) * 2.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = 'rgba(168,216,240,0.30)';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawSeabed(ctx, night, time);
}

function drawSeabed(ctx, night, time) {
  // Sandy floor falling away to the reef rocks on the right.
  ctx.fillStyle = mixColor('#8a6a4a', '#2c2a44', night);
  ctx.beginPath();
  ctx.moveTo(0, VIEW.h);
  ctx.lineTo(0, 692);
  ctx.quadraticCurveTo(420, 664, 760, 686);
  ctx.quadraticCurveTo(1040, 700, 1280, 678);
  ctx.lineTo(1280, VIEW.h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = mixColor('#6e5238', '#201e36', night);
  for (let i = 0; i < 26; i++) {
    const rx = hash01(i * 23) * VIEW.w;
    const ry = 688 + hash01(i * 29) * 24;
    ctx.beginPath();
    ctx.ellipse(rx, ry, 14 + hash01(i * 31) * 34, 6 + hash01(i * 37) * 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Reef rocks, coral fans and kelp on the right; kelp strands sway.
  const rock = mixColor('#4a3a5c', '#181430', night);
  ctx.fillStyle = rock;
  const rocks = [[1010, 700, 90, 54], [1110, 706, 120, 72], [1216, 698, 110, 88], [950, 712, 60, 34]];
  for (const [rx, ry, rw, rh] of rocks) {
    ctx.beginPath();
    ctx.moveTo(rx - rw / 2, VIEW.h);
    ctx.quadraticCurveTo(rx - rw * 0.3, ry - rh, rx + rw * 0.08, ry - rh * 0.86);
    ctx.quadraticCurveTo(rx + rw * 0.44, ry - rh * 0.5, rx + rw / 2, VIEW.h);
    ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 9; i++) {
    const kx = 972 + i * 36 + hash01(i * 41) * 16;
    const kh = 120 + hash01(i * 43) * 130;
    const sway = Math.sin(time * 0.9 + i * 1.3) * 13;
    ctx.strokeStyle = `rgba(${52 + i * 4},${140 + i * 3},84,0.85)`;
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(kx, VIEW.h - 6);
    ctx.quadraticCurveTo(kx + sway * 0.4, VIEW.h - kh * 0.55, kx + sway, VIEW.h - kh);
    ctx.stroke();
    ctx.fillStyle = 'rgba(110,190,100,0.8)';
    for (let j = 1; j <= 3; j++) {
      const t = j / 3.6;
      const lx2 = kx + sway * t * t;
      const ly2 = VIEW.h - kh * t;
      ctx.beginPath();
      ctx.ellipse(lx2 + (j % 2 ? 11 : -11), ly2, 13, 5.5, j % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Coral fans glowing faintly among the rocks.
  for (let i = 0; i < 6; i++) {
    const cx = 1004 + i * 46;
    const cy = 694 - hash01(i * 47) * 22;
    ctx.strokeStyle = i % 2 ? 'rgba(232,106,138,0.85)' : 'rgba(255,150,92,0.85)';
    ctx.lineWidth = 3.4;
    for (let b = -2; b <= 2; b++) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + 16);
      ctx.quadraticCurveTo(cx + b * 7, cy - 6, cx + b * 13, cy - 22 - Math.abs(b) * -3);
      ctx.stroke();
    }
  }
  // Bubbles rising through the light.
  for (let i = 0; i < 34; i++) {
    const speed = 14 + hash01(i * 53) * 22;
    const by = VIEW.h - ((time * speed + hash01(i * 59) * 340) % 340);
    const bx = 470 + hash01(i * 61) * 760 + Math.sin(time * 1.6 + i) * 5;
    ctx.strokeStyle = 'rgba(200,232,248,0.4)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(bx, by, 1.6 + hash01(i * 67) * 3.2, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawLanternPost(ctx, x, deckY, night, time, lanternTier) {
  const topY = deckY - 118;
  ctx.strokeStyle = '#3a2c22';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, deckY); ctx.lineTo(x, topY); ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x, topY); ctx.quadraticCurveTo(x + 26, topY - 8, x + 40, topY + 8); ctx.stroke();
  const lampX = x + 40;
  const lampY = topY + 30 + Math.sin(time * 1.8 + x) * 2;
  ctx.strokeStyle = '#3a2c22';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x + 40, topY + 8); ctx.lineTo(lampX, lampY - 16); ctx.stroke();
  // Warm halo — the namesake light. A better lantern throws it further.
  const haloR = 96 + lanternTier * 34 + night * 46;
  const halo = ctx.createRadialGradient(lampX, lampY, 2, lampX, lampY, haloR);
  halo.addColorStop(0, `rgba(255,196,110,${0.5 + night * 0.3})`);
  halo.addColorStop(0.35, `rgba(255,150,72,${0.20 + night * 0.14})`);
  halo.addColorStop(1, 'rgba(255,150,72,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(lampX, lampY, haloR, 0, Math.PI * 2); ctx.fill();
  // Lantern body: cap, glass, flame, base.
  ctx.fillStyle = '#2a2438';
  ctx.beginPath();
  ctx.moveTo(lampX - 15, lampY - 14); ctx.lineTo(lampX, lampY - 24); ctx.lineTo(lampX + 15, lampY - 14);
  ctx.closePath(); ctx.fill();
  const glass = ctx.createLinearGradient(0, lampY - 14, 0, lampY + 16);
  glass.addColorStop(0, '#fff3c4');
  glass.addColorStop(0.55, '#ffc46e');
  glass.addColorStop(1, '#ff8a4d');
  ctx.fillStyle = glass;
  roundRectPath(ctx, lampX - 12, lampY - 14, 24, 30, 6);
  ctx.fill();
  ctx.strokeStyle = '#2a2438';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lampX, lampY - 14); ctx.lineTo(lampX, lampY + 16); ctx.stroke();
  const flame = 1 + Math.sin(time * 9 + x) * 0.14;
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath();
  ctx.ellipse(lampX, lampY + 3, 4.4, 8.5 * flame, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a2438';
  ctx.fillRect(lampX - 13, lampY + 16, 26, 6);
  return { x: lampX, y: lampY };
}

function drawPier(ctx, night, time, state) {
  const deckY = 338;
  // Posts down into the water, with dark wet bands.
  for (const px of [44, 168, 292, 404]) {
    ctx.fillStyle = '#4a3626';
    ctx.fillRect(px - 10, deckY, 20, 238);
    ctx.fillStyle = 'rgba(16,34,52,0.55)';
    ctx.fillRect(px - 10, SURFACE_Y + 26, 20, 212);
    ctx.fillStyle = 'rgba(255,196,110,0.16)';
    ctx.fillRect(px + 5, deckY, 4, 60);
  }
  // Cross braces.
  ctx.strokeStyle = '#3d2c1f';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(52, 452); ctx.lineTo(160, 548); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(300, 452); ctx.lineTo(396, 540); ctx.stroke();
  // Deck planks with warm top light.
  const deck = ctx.createLinearGradient(0, deckY - 12, 0, deckY + 18);
  deck.addColorStop(0, mixColor('#9a6b42', '#4a3a52', night * 0.7));
  deck.addColorStop(1, mixColor('#6b482a', '#33263e', night * 0.7));
  ctx.fillStyle = deck;
  ctx.fillRect(-16, deckY - 12, 462, 30);
  ctx.strokeStyle = 'rgba(30,20,14,0.5)';
  ctx.lineWidth = 2;
  for (let x = 8; x < 446; x += 42) {
    ctx.beginPath(); ctx.moveTo(x, deckY - 12); ctx.lineTo(x - 5, deckY + 18); ctx.stroke();
  }
  ctx.fillStyle = `rgba(255,196,110,${0.35 - night * 0.12})`;
  ctx.fillRect(-16, deckY - 12, 462, 4);
  // Edge beam and rope rail on the left stretch.
  ctx.fillStyle = '#543c28';
  ctx.fillRect(-16, deckY + 14, 462, 9);
  ctx.strokeStyle = '#c9a876';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(6, deckY - 66);
  ctx.quadraticCurveTo(96, deckY - 44, 188, deckY - 66);
  ctx.stroke();
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(2, deckY - 72, 9, 62);
  ctx.fillRect(184, deckY - 72, 9, 62);

  drawLanternPost(ctx, 62, deckY - 10, night, time, state.gear.lantern);
  drawLanternPost(ctx, 238, deckY - 10, night, time + 2.1, state.gear.lantern);

  // Crates, a bucket and the creel basket waiting for the catch.
  ctx.fillStyle = '#7c5734';
  ctx.fillRect(96, deckY - 52, 52, 42);
  ctx.strokeStyle = '#543c28'; ctx.lineWidth = 3;
  ctx.strokeRect(96, deckY - 52, 52, 42);
  ctx.beginPath(); ctx.moveTo(96, deckY - 52); ctx.lineTo(148, deckY - 10); ctx.stroke();
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(112, deckY - 86, 42, 34);
  ctx.strokeRect(112, deckY - 86, 42, 34);
  // Bucket with a fish tail sticking out when the creel has fish.
  ctx.fillStyle = '#5c6e7e';
  ctx.beginPath();
  ctx.moveTo(176, deckY - 40); ctx.lineTo(214, deckY - 40); ctx.lineTo(208, deckY - 8); ctx.lineTo(182, deckY - 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8fd4e8';
  ctx.beginPath(); ctx.ellipse(195, deckY - 40, 19, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (state.creel.length > 0) {
    const tailWag = Math.sin(time * 7) * 5;
    ctx.fillStyle = '#e8763a';
    ctx.beginPath();
    ctx.moveTo(192, deckY - 40);
    ctx.quadraticCurveTo(182, deckY - 62 + tailWag, 174, deckY - 66 + tailWag);
    ctx.quadraticCurveTo(190, deckY - 56, 204, deckY - 64 - tailWag);
    ctx.quadraticCurveTo(200, deckY - 50, 198, deckY - 40);
    ctx.closePath(); ctx.fill();
  }
  // Coiled rope.
  ctx.strokeStyle = '#c9a876';
  ctx.lineWidth = 4.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(428, deckY - 12 - i * 3, 21 - i * 4, 7 - i * 1.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// The fisherman: hat, scarf, coat, boots — and a rod whose bend tells the
// story (drawn back to charge, whipped forward to cast, bowed in a fight).
// Returns the rod tip so the line can be strung from it.
function drawFisherman(ctx, state, time) {
  const feetX = 352;
  const deckY = 326;
  const pose = state.pose;
  const tension = state.fight ? state.fight.tension : 0;
  let lean = Math.sin(time * 1.4) * 0.02;
  let rodAngle = -0.62; // radians from horizontal, tip up-right
  let rodBend = 6;
  if (pose === 'charge') {
    const p = state.charge.power / 100;
    lean = -0.10 - p * 0.14;
    rodAngle = -0.62 - p * 0.85;
    rodBend = 10 + p * 34;
  } else if (pose === 'cast') {
    lean = 0.16;
    rodAngle = -0.44;
    rodBend = 26;
  } else if (pose === 'fight') {
    lean = -0.06 - tension / 100 * 0.20 + Math.sin(time * 9) * 0.012;
    rodAngle = -0.78 + tension / 100 * 0.30;
    rodBend = 14 + tension * 0.62;
  } else if (pose === 'caught') {
    lean = -0.05;
    rodAngle = -1.05;
    rodBend = 18;
  } else if (pose === 'wait') {
    rodAngle = -0.55 + Math.sin(time * 1.8) * 0.03;
    rodBend = 9;
  }

  ctx.save();
  ctx.translate(feetX, deckY);
  // Soft shadow on the planks.
  ctx.fillStyle = 'rgba(10,10,24,0.35)';
  ctx.beginPath(); ctx.ellipse(6, 4, 52, 9, 0, 0, Math.PI * 2); ctx.fill();

  // Legs and boots, braced when fighting.
  const brace = pose === 'fight' || pose === 'charge' ? 13 : 6;
  ctx.strokeStyle = '#2e3a52';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -62); ctx.lineTo(-16 - brace, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -62); ctx.lineTo(24 + brace * 0.6, -4); ctx.stroke();
  ctx.fillStyle = '#24304a';
  roundRectPath(ctx, -38 - brace, -12, 34, 12, 5); ctx.fill();
  roundRectPath(ctx, 12 + brace * 0.6, -12, 36, 12, 5); ctx.fill();

  ctx.save();
  ctx.rotate(lean);
  // Coat: a long teal shape with a warm rim from the lantern.
  const coat = ctx.createLinearGradient(-26, -150, 30, -50);
  coat.addColorStop(0, '#2e6e7e');
  coat.addColorStop(0.7, '#1f5064');
  coat.addColorStop(1, '#173d52');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-20, -56);
  ctx.quadraticCurveTo(-27, -118, -13, -146);
  ctx.quadraticCurveTo(2, -158, 17, -146);
  ctx.quadraticCurveTo(28, -112, 22, -56);
  ctx.quadraticCurveTo(0, -46, -20, -56);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,176,92,0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(17, -146);
  ctx.quadraticCurveTo(28, -112, 22, -58);
  ctx.stroke();
  // Belt and pocket.
  ctx.fillStyle = '#543c28';
  ctx.fillRect(-21, -88, 44, 9);
  ctx.fillStyle = '#ffc46e';
  ctx.fillRect(-3, -88, 10, 9);
  ctx.strokeStyle = 'rgba(255,217,160,0.4)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-16, -76, 16, 14);

  // Scarf flying in the harbour breeze.
  const scarfWave = Math.sin(time * 3.4) * 6;
  ctx.fillStyle = '#e8763a';
  ctx.beginPath();
  ctx.moveTo(-8, -142);
  ctx.quadraticCurveTo(-44, -138 + scarfWave, -62, -118 + scarfWave * 1.6);
  ctx.quadraticCurveTo(-40, -112 + scarfWave, -10, -126);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(1, -140, 17, 9, 0.15, 0, Math.PI * 2); ctx.fill();

  // Head in profile: skin, beard, wide-brim hat with a lantern-orange band.
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath(); ctx.arc(4, -162, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5c4632';
  ctx.beginPath();
  ctx.arc(10, -152, 12, 0.1, Math.PI * 0.95);
  ctx.quadraticCurveTo(2, -138, -4, -148);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#16203a';
  ctx.beginPath(); ctx.arc(13, -166, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath(); ctx.ellipse(20, -159, 5, 3.4, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6238';
  ctx.beginPath(); ctx.ellipse(2, -176, 30, 7.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a87848';
  ctx.beginPath();
  ctx.moveTo(-16, -176);
  ctx.quadraticCurveTo(-13, -198, 3, -199);
  ctx.quadraticCurveTo(19, -198, 20, -176);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8763a';
  ctx.fillRect(-15, -183, 35, 7);

  // Arms reaching to the rod grip; both hands on it while fighting.
  const gripX = 44; const gripY = -108;
  ctx.strokeStyle = '#1f5064';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(12, -136);
  ctx.quadraticCurveTo(34, -126, gripX, gripY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(6, -130);
  ctx.quadraticCurveTo(22, -104, gripX - 14, gripY + 12);
  ctx.stroke();
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath(); ctx.arc(gripX, gripY, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX - 14, gripY + 12, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore(); // un-lean
  ctx.restore(); // back to world coordinates for the rod

  // The rod itself: a tapered curve from grip to a bending tip.
  const gripWorld = {
    x: feetX + Math.cos(lean) * 44 - Math.sin(lean) * -108,
    y: deckY + Math.sin(lean) * 44 + Math.cos(lean) * -108,
  };
  const rodLength = 196;
  const tipX = gripWorld.x + Math.cos(rodAngle) * rodLength;
  const tipY = gripWorld.y + Math.sin(rodAngle) * rodLength + rodBend * 0.55;
  const midX = gripWorld.x + Math.cos(rodAngle) * rodLength * 0.55;
  const midY = gripWorld.y + Math.sin(rodAngle) * rodLength * 0.55 + rodBend * 0.22;
  ctx.strokeStyle = '#3a2c22';
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(gripWorld.x - Math.cos(rodAngle) * 34, gripWorld.y - Math.sin(rodAngle) * 34);
  ctx.lineTo(gripWorld.x, gripWorld.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9a876';
  ctx.beginPath(); ctx.arc(gripWorld.x + 4, gripWorld.y + 13, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6238';
  ctx.beginPath(); ctx.arc(gripWorld.x + 4, gripWorld.y + 13, 5.5, 0, Math.PI * 2); ctx.fill();
  const rodColors = ['#7c5734', '#8a6238', '#5c7d8c', '#c9a84c'];
  ctx.strokeStyle = rodColors[state.gear.rod] || rodColors[0];
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(gripWorld.x, gripWorld.y);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,160,0.55)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(gripWorld.x, gripWorld.y - 2);
  ctx.quadraticCurveTo(midX, midY - 2, tipX, tipY - 1);
  ctx.stroke();
  // Guide rings.
  ctx.fillStyle = '#e8ddc8';
  for (const t of [0.35, 0.62, 0.86]) {
    const gx = lerp(lerp(gripWorld.x, midX, t), lerp(midX, tipX, t), t);
    const gy = lerp(lerp(gripWorld.y, midY, t), lerp(midY, tipY, t), t);
    ctx.beginPath(); ctx.arc(gx, gy + 4, 3, 0, Math.PI * 2); ctx.fill();
  }
  return { x: tipX, y: tipY };
}

function drawLineAndBobber(ctx, state, rodTip, time) {
  const target = state.lineTarget;
  if (!target) return;
  const tension = state.fight ? state.fight.tension : 18;
  const sag = state.phase === 'fighting'
    ? clamp(64 - tension * 0.75, 3, 64)
    : state.phase === 'casting' || state.phase === 'cover' ? -56 : 58;
  const midX = (rodTip.x + target.x) / 2;
  const midY = (rodTip.y + target.y) / 2 + sag + Math.sin(time * 2) * 2;
  ctx.save();
  ctx.strokeStyle = tension > 86 && state.phase === 'fighting'
    ? 'rgba(255,120,100,0.95)' : 'rgba(255,244,214,0.88)';
  ctx.lineWidth = tension > 70 && state.phase === 'fighting' ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(rodTip.x, rodTip.y);
  ctx.quadraticCurveTo(midX, midY, target.x, target.y);
  ctx.stroke();
  ctx.restore();

  if (state.bobberVisible) {
    const dip = state.bobberDip || 0;
    const bx = target.x;
    const by = target.y + dip * 13 + Math.sin(time * 2.6) * 2.2;
    // Ripple rings spreading from the bobber.
    for (let i = 0; i < 3; i++) {
      const rr = 12 + ((time * 22 + i * 17) % 44);
      ctx.strokeStyle = `rgba(200,232,248,${0.4 * (1 - rr / 58)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(bx, SURFACE_Y + 5, rr, rr * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#f2ede2';
    ctx.beginPath(); ctx.arc(bx, by, 10, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#e84a3a';
    ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(22,32,58,0.6)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#2a2438';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(bx, by - 9); ctx.lineTo(bx, by - 24); ctx.stroke();
    ctx.fillStyle = dip > 1.4 ? '#ff5a4d' : '#ffd24d';
    ctx.beginPath(); ctx.arc(bx, by - 27, dip > 1.4 ? 6.5 : 4.6, 0, Math.PI * 2); ctx.fill();
    if (dip > 1.4) {
      const pulse = 1 + Math.sin(time * 14) * 0.25;
      ctx.strokeStyle = 'rgba(255,90,77,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(bx, by - 27, 13 * pulse, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const a = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color.replace('ALPHA', String((a * (p.alpha ?? 0.9)).toFixed(3)));
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawRipples(ctx, ripples) {
  for (const r of ripples) {
    ctx.strokeStyle = `rgba(220,240,252,${(r.alpha * 0.55).toFixed(3)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(r.x, SURFACE_Y + 5, r.radius, r.radius * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// The whole harbour, back to front. HUD and panels are main.js / shop.js.
export function drawHarbourScene(ctx, state, time) {
  const night = state.night;
  drawSky(ctx, night, time);
  drawSea(ctx, night, time, state);

  // The approaching fish is a dark shadow with a lit eye until it bites.
  if (state.approachFish) {
    const f = state.approachFish;
    drawFish(ctx, f.species, f.x, f.y, f.length, f.dir, time, {
      silhouette: !f.revealed, phase: f.phase, wagSpeed: 8,
      glowScale: f.revealed ? 0.8 : 0,
    });
  }
  for (const fish of state.ambientFish) {
    drawFish(ctx, fish.species, fish.x, fish.drawY || fish.y, fish.length, fish.dir, time, {
      phase: fish.phase, glowScale: (fish.species.stars >= 3 ? 0.75 : 0.3) * (0.55 + night * 0.8),
    });
  }

  drawPier(ctx, night, time, state);
  const rodTip = drawFisherman(ctx, state, time);
  state.rodTip = rodTip;

  // The hooked fish, thrashing or airborne at the end of the line.
  if (state.phase === 'fighting' && state.fightFish) {
    const f = state.fightFish;
    drawFish(ctx, state.fight.species, f.x, f.y, state.fightLength, f.x > 520 ? -1 : 1, time, {
      angle: f.angle, wagSpeed: 13, glowScale: 1,
    });
    // Hook glint at its mouth.
    ctx.fillStyle = '#ffe9a3';
    ctx.beginPath(); ctx.arc(f.x - state.fightLength * 0.42, f.y - 4, 3.6, 0, Math.PI * 2); ctx.fill();
  }

  drawLineAndBobber(ctx, state, rodTip, time);
  drawRipples(ctx, state.ripples);
  drawParticles(ctx, state.particles);

  // Fireflies / lantern motes drifting over the pier as it darkens.
  if (night > 0.15) {
    for (let i = 0; i < 22; i++) {
      const mx = 60 + hash01(i * 71) * 620 + Math.sin(time * 0.7 + i * 2.3) * 26;
      const my = 180 + hash01(i * 73) * 190 + Math.cos(time * 0.9 + i * 1.7) * 18;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.6 + i * 2.9));
      ctx.fillStyle = `rgba(255,217,130,${(night * 0.75 * tw).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(mx, my, 2.1, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Vignette to seat the scene.
  const vig = ctx.createRadialGradient(640, 350, 380, 640, 360, 860);
  vig.addColorStop(0, 'rgba(8,8,24,0)');
  vig.addColorStop(1, 'rgba(8,8,24,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}
