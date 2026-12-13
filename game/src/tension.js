// tension.js — the fight: hold to reel, release to give line. Tension must
// live in the green band. The fish surges without much warning (rarer fish
// surge harder), red tension strains the line toward a snap, and a slack
// line lets the hook fall out. A better rod widens the green and softens
// every surge, so gear genuinely changes the fight.

export function greenBandForRod(rodTier) {
  const half = 17 + rodTier * 4.5; // tier 0: 33..67, tier 3: ~20..80
  return { low: 50 - half, high: 50 + half };
}

export function makeFight(species, rodTier) {
  return {
    species,
    tension: 46,
    progress: 0.08, // 0 = far out, 1 = at the pier
    strain: 0, // accumulated red-zone damage, 0..1 snaps
    slack: 0, // accumulated slack-line time, 0..1 drops the hook
    surgeTimer: 1.4,
    surging: 0,
    surgeWarned: false,
    jumpTimer: 1.1,
    jumpT: -1, // >=0 while the fish is airborne
    fishX: 0,
    fishY: 0,
    rodTier,
    reelClickTimer: 0,
  };
}

// Advance one frame. `holding` is the player's hand on the reel.
// Returns 'landed' | 'snapped' | 'dropped' | 'surge' | 'jump' | null.
export function advanceFight(fight, holding, dt, rand) {
  const band = greenBandForRod(fight.rodTier);
  const strength = fight.species.fight;
  let event = null;

  // Surge scheduling: a short shiver of warning, then the dash.
  fight.surgeTimer -= dt;
  if (fight.surgeTimer <= 0.45 && fight.surgeTimer > 0 && !fight.surgeWarned) {
    fight.surgeWarned = true;
    event = 'surge-warning';
  }
  if (fight.surgeTimer <= 0) {
    fight.surging = 0.55 + rand() * 0.45;
    fight.surgeTimer = Math.max(1.15, 2.9 - strength * 0.55) * (0.8 + rand() * 0.6);
    fight.surgeWarned = false;
    event = 'surge';
  }
  fight.surging = Math.max(0, fight.surging - dt);

  // Leaps: the fish breaks the surface, most often mid-surge.
  fight.jumpTimer -= dt;
  if (fight.jumpT < 0 && fight.jumpTimer <= 0) {
    fight.jumpT = 0;
    fight.jumpTimer = 1.6 + rand() * 2.2;
    if (!event) event = 'jump';
  }
  if (fight.jumpT >= 0) {
    fight.jumpT += dt / 0.85;
    if (fight.jumpT >= 1) fight.jumpT = -1;
  }

  const rodSoftening = 1 - fight.rodTier * 0.13;
  if (holding) {
    fight.tension += (30 + strength * 7) * rodSoftening * dt;
  } else {
    fight.tension -= 52 * dt;
  }
  if (fight.surging > 0) {
    fight.tension += strength * 46 * rodSoftening * dt * (holding ? 1 : 0.45);
    fight.progress = Math.max(0.02, fight.progress - 0.045 * strength * dt);
  }
  fight.tension = Math.max(0, Math.min(100, fight.tension));

  const inGreen = fight.tension >= band.low && fight.tension <= band.high;
  const inRed = fight.tension > 86;
  const isSlack = fight.tension < 14;

  if (holding && inGreen) {
    fight.progress += (0.16 / Math.sqrt(strength)) * dt;
    fight.strain = Math.max(0, fight.strain - dt * 0.25);
    fight.slack = Math.max(0, fight.slack - dt * 0.8);
  } else if (holding && fight.tension > band.high && !inRed) {
    fight.progress += (0.055 / Math.sqrt(strength)) * dt; // grinding, risky
  } else if (!holding && !isSlack) {
    fight.slack = Math.max(0, fight.slack - dt * 0.5);
  }

  if (inRed) {
    fight.strain += dt * (0.55 + strength * 0.22);
    if (fight.strain >= 1) return 'snapped';
  } else {
    fight.strain = Math.max(0, fight.strain - dt * 0.18);
  }
  if (isSlack) {
    fight.slack += dt * 0.85;
    if (fight.slack >= 1) return 'dropped';
  }

  if (fight.progress >= 1) return 'landed';
  return event;
}

export function tensionZoneLabel(fight) {
  const band = greenBandForRod(fight.rodTier);
  if (fight.tension > 86) return { text: 'LINE STRAINING!', color: '#ff5a4d' };
  if (fight.tension < 14) return { text: 'TOO SLACK — REEL!', color: '#7fd4f0' };
  if (fight.tension >= band.low && fight.tension <= band.high) return { text: 'PERFECT TENSION', color: '#8fe388' };
  if (fight.tension > band.high) return { text: 'EASE OFF…', color: '#ffd24d' };
  return { text: 'KEEP REELING', color: '#ffd24d' };
}

// Fish position during the fight: it is hauled from its landing spot toward
// the pier, thrashing near the surface and leaping in an arc.
export function fightFishPosition(fight, hookX, surfaceY, time) {
  const pierX = 452;
  const x = hookX + (pierX - hookX) * fight.progress
    + Math.sin(time * 2.1) * 14 * (fight.surging > 0 ? 1.8 : 1);
  let y = surfaceY + 46 + Math.sin(time * 3.3) * 12;
  let angle = Math.sin(time * 5) * 0.25;
  if (fight.jumpT >= 0) {
    const t = fight.jumpT;
    y = surfaceY + 30 - Math.sin(t * Math.PI) * 168;
    angle = -0.9 + t * 1.9; // nose up, over, nose down
  }
  return { x, y, angle, airborne: fight.jumpT >= 0 };
}
