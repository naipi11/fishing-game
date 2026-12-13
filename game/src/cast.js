// cast.js — the throw and the wait: charge power decides where the bobber
// lands (shallows, deepwater or reef edge), then a fish drifts in, nibbles
// to test your nerve, and only the true bite — bobber dragged under —
// rewards a strike. Too early spooks it; too late and it is gone.

export const SURFACE_Y = 368;
export const ROD_TIP_HOME = { x: 492, y: 228 };

// Power 0..100 maps to a landing spot across the harbour. The three zones
// are painted on the water so a player learns to aim, not just to throw.
export function landingXForPower(power) {
  return 486 + (power / 100) * 712; // 486 .. 1198
}

export function zoneForLandingX(x) {
  if (x < 712) return 'shallows';
  if (x < 986) return 'deepwater';
  return 'reef';
}

export function zoneBand(zoneId) {
  if (zoneId === 'shallows') return { from: 470, to: 712 };
  if (zoneId === 'deepwater') return { from: 712, to: 986 };
  return { from: 986, to: 1216 };
}

// Charge ping-pongs so holding forever is not a strategy: you release on
// the power you want, and overshooting into the reef is a real risk.
export function advanceCharge(charge, dt) {
  charge.power += charge.direction * dt * 78;
  if (charge.power >= 100) { charge.power = 100; charge.direction = -1; }
  if (charge.power <= 0) { charge.power = 0; charge.direction = 1; }
  return charge;
}

// A cast in flight: bobber follows a parabola from rod tip to landing spot.
export function makeCastFlight(power) {
  const toX = landingXForPower(power);
  return {
    t: 0,
    duration: 0.55 + power / 160,
    fromX: ROD_TIP_HOME.x,
    fromY: ROD_TIP_HOME.y,
    toX,
    toY: SURFACE_Y + 4,
    peakY: 120 - power * 0.35,
    zone: zoneForLandingX(toX),
  };
}

export function castFlightPoint(flight) {
  const t = Math.min(1, flight.t / flight.duration);
  const x = flight.fromX + (flight.toX - flight.fromX) * t;
  const arc = Math.sin(t * Math.PI);
  const y = flight.fromY + (flight.toY - flight.fromY) * t - arc * (flight.fromY - flight.peakY);
  return { x, y, t };
}

// The waiting game. A shadow approaches, nibbles `nibblesLeft` times
// (bobber dips, a tick of sound), then commits. Bait shortens the wait;
// darkness makes the approach slower but the fish better.
export function makeBitePlan(baitTier, nightFactor, rand) {
  return {
    approachSeconds: Math.max(1.1, 3.4 - baitTier * 0.7 + nightFactor * 0.6) * (0.75 + rand() * 0.7),
    nibblesLeft: 1 + Math.floor(rand() * 3),
    nibbleTimer: 0,
    nibbleDip: 0,
    elapsed: 0,
    biting: false,
    biteWindow: 0.9 + baitTier * 0.08,
  };
}

// Returns an event string for main.js to react to: 'nibble' | 'bite' | null.
export function advanceBitePlan(plan, dt, rand) {
  plan.elapsed += dt;
  plan.nibbleDip = Math.max(0, plan.nibbleDip - dt * 3.2);
  if (plan.biting) return null;
  if (plan.elapsed < plan.approachSeconds) return null;
  plan.nibbleTimer -= dt;
  if (plan.nibbleTimer > 0) return null;
  if (plan.nibblesLeft > 0) {
    plan.nibblesLeft -= 1;
    plan.nibbleDip = 1;
    plan.nibbleTimer = 0.55 + rand() * 0.9;
    return 'nibble';
  }
  plan.biting = true;
  plan.nibbleDip = 2.4;
  return 'bite';
}

export function strikeVerdict(plan) {
  if (!plan) return 'spooked';
  return plan.biting ? 'hooked' : 'spooked';
}
