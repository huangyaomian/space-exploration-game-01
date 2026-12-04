// ship.js — the survey ship "Kestrel": thrust with inertia and drift, fuel burn,
// storm drain, and the scan action. Pure physics and state, no drawing.
export const SHIP = {
  ACCEL: 170, // px per second^2 while thrusting
  DRAG: 0.55, // velocity damping per second
  MAX_SPEED: 300,
  FUEL_BURN: 5.5, // fuel per second of thrust
  SCAN_TIME: 1.6, // seconds a scan takes
  SCAN_RANGE: 150, // px from a site's edge
  STORM_DRAIN: 9, // extra fuel per second inside the tempest
};

export function makeShip(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2, // facing up
    fuel: 100,
    thrusting: false,
    thrustDir: { x: 0, y: -1 },
    scanning: null, // { site, t } while a scan is running
    scanFlash: 0, // visual feedback timer after a scan lands
    trail: [], // recent positions for the engine trail
  };
}

// dir: {x, y} unit vector from input, or null when no thrust key is held.
export function updateShip(ship, dir, dt, inStorm) {
  ship.thrusting = false;
  if (dir && ship.fuel > 0) {
    ship.vx += dir.x * SHIP.ACCEL * dt;
    ship.vy += dir.y * SHIP.ACCEL * dt;
    ship.thrustDir = dir;
    ship.thrusting = true;
    ship.fuel = Math.max(0, ship.fuel - SHIP.FUEL_BURN * dt);
    // Face the thrust direction.
    const target = Math.atan2(dir.y, dir.x);
    ship.angle = turnToward(ship.angle, target, dt * 9);
  } else if (ship.vx !== 0 || ship.vy !== 0) {
    // Drift: no thrust, the ship keeps gliding and slowly turns to its motion.
    const target = Math.atan2(ship.vy, ship.vx);
    ship.angle = turnToward(ship.angle, target, dt * 3);
  }

  // Drag, so drift decays instead of sliding forever.
  const damp = Math.max(0, 1 - SHIP.DRAG * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP.MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP.MAX_SPEED;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Storm drinks fuel.
  if (inStorm && ship.fuel > 0) {
    ship.fuel = Math.max(0, ship.fuel - SHIP.STORM_DRAIN * dt);
  }

  // Bounce softly off the sector edge so the ship can never leave the map.
  const M = 40;
  if (ship.x < M) { ship.x = M; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > 4200 - M) { ship.x = 4200 - M; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < M) { ship.y = M; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > 3200 - M) { ship.y = 3200 - M; ship.vy = -Math.abs(ship.vy) * 0.5; }

  if (ship.scanFlash > 0) ship.scanFlash -= dt;
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 26) ship.trail.shift();
  return ship;
}

function turnToward(angle, target, maxStep) {
  let d = target - angle;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  if (Math.abs(d) <= maxStep) return target;
  return angle + Math.sign(d) * maxStep;
}

// Distance from the ship to a site's edge.
export function distToSite(ship, site) {
  return Math.hypot(ship.x - site.x, ship.y - site.y) - site.radius;
}

export function inScanRange(ship, site) {
  return distToSite(ship, site) <= SHIP.SCAN_RANGE;
}

export function insideStorm(ship, storm) {
  if (!storm) return false;
  return Math.hypot(ship.x - storm.x, ship.y - storm.y) < storm.radius;
}
