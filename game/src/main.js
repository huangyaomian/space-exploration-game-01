// main.js — Lumen Drift: the game loop. Wires input, ship physics, world,
// HUD and rendering together; owns the mission clock, scanning, win/lose,
// and the ?shot= presets used for screenshots.
import { buildWorld, addHiddenSite, surveyTargets, surveyedCount, allSurveyed } from './world.js';
import { makeShip, updateShip, inScanRange, insideStorm, SHIP } from './ship.js';
import { makeInput, thrustDir, wasPressed, consumeClick } from './input.js';
import { makeAudio } from './audio.js';
import { makeGame, addLog, applyDiscovery, drawHud, MISSION_TIME } from './hud.js';
import { makeCamera, updateCamera, drawWorld, drawTitle, drawEnd } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot') || '';

const world = buildWorld(seed);
const ship = makeShip(2100, 2900); // launch from the south edge of the sector
const game = makeGame(seed);
const cam = makeCamera();
const input = makeInput(canvas);
const audio = makeAudio();

// Exposed for automated play-testing (headless Chrome / CDP).
window.__lumen = { game, ship, world };

addLog(game, 'Kestrel launched. Survey every site before the clock runs out.');
addLog(game, 'Fuel is finite — the Waystation Halo cache can top you up.');

function startGame() {
  game.phase = 'play';
  audio.unlock();
}

function endGame(won, reason) {
  game.phase = won ? 'win' : 'lose';
  game.endReason = reason;
  game.endStats = {
    surveyed: surveyedCount(world),
    total: surveyTargets(world).length,
    fuel: ship.fuel,
    timeLeft: Math.max(0, Math.round(game.timeLeft)),
  };
  audio.stopThrust();
  if (won) audio.win();
  else audio.alarm();
}

function restart() {
  const fresh = buildWorld(seed);
  world.sites = fresh.sites;
  world.stars = fresh.stars;
  world.nebulae = fresh.nebulae;
  Object.assign(ship, makeShip(2100, 2900));
  const g = makeGame(seed);
  Object.assign(game, g);
  addLog(game, 'Kestrel launched. Survey every site before the clock runs out.');
  game.phase = 'play';
}

function nearestSite(wx, wy, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const s of world.sites) {
    const d = Math.hypot(s.x - wx, s.y - wy);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

function tryStartScan() {
  if (ship.scanning) return;
  for (const site of world.sites) {
    if (site.surveyed || site.kind === 'hazard') continue;
    if (inScanRange(ship, site)) {
      ship.scanning = { site, t: 0 };
      audio.scanTick();
      return;
    }
  }
}

function finishScan(site) {
  ship.scanning = null;
  ship.scanFlash = 1;
  audio.scanDone();
  if (site.kind === 'depot') {
    ship.fuel = Math.min(100, ship.fuel + site.yield);
    site.surveyed = true;
    addLog(game, `✦ ${site.name}: fuel cache tapped (+${site.yield} fuel)`);
    addLog(game, `  ${site.blurb}`);
    audio.refuel();
  } else {
    applyDiscovery(game, site);
    if (site.reveals) {
      const hidden = addHiddenSite(world);
      if (hidden) {
        addLog(game, `⚠ The relic woke a beacon — a new site: ${hidden.name}`);
      }
    }
  }
  if (allSurveyed(world)) endGame(true, '');
}

// ---- screenshot presets (?shot=start|play|end) ----
function applyShot() {
  if (shot === 'start') {
    game.phase = 'title';
  } else if (shot === 'play') {
    game.phase = 'play';
    const ferrum = world.sites.find((s) => s.id === 'ferrum');
    ferrum.surveyed = true;
    ship.x = ferrum.x + ferrum.radius + 120;
    ship.y = ferrum.y + 40;
    ship.vx = 60;
    ship.vy = -20;
    ship.fuel = 62;
    ship.thrusting = true;
    game.resources.ore = 24;
    game.score = 240;
    game.timeLeft = 214;
    game.log = [];
    addLog(game, '✦ Ferrum Prime: 24 ORE recovered');
    addLog(game, '  Iron-rich world, veins of raw ore glint under a thin sky.');
    addLog(game, '⚠ Ion Tempest ahead — steer wide, it drinks fuel.');
    game.beacon = { x: 3560, y: 540, label: 'Glaciem' };
    cam.x = Math.max(0, Math.min(4200 - W, ship.x - W / 2));
    cam.y = Math.max(0, Math.min(3200 - H, ship.y - H / 2));
  } else if (shot === 'end') {
    game.phase = 'play';
    for (const s of world.sites) if (s.kind === 'survey') s.surveyed = true;
    game.resources = { ore: 54, ice: 18, sample: 3 };
    game.score = 54 * 10 + 18 * 15 + 3 * 60;
    ship.fuel = 41;
    game.timeLeft = 96;
    endGame(true, '');
  }
}
applyShot();

let last = performance.now();
let time = 0;
let scanBeep = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;

  // Global keys.
  if (wasPressed(input, 'm')) audio.toggleMute();
  if (wasPressed(input, 'r') && game.phase !== 'title') restart();
  if (wasPressed(input, 'enter') && game.phase === 'title') startGame();

  // Mouse click: title starts; in play, click a site to beacon/scan it.
  const click = consumeClick(input);
  if (click) {
    audio.unlock();
    if (game.phase === 'title') {
      startGame();
    } else if (game.phase === 'play') {
      const wx = click.x + cam.x;
      const wy = click.y + cam.y;
      const site = nearestSite(wx, wy, 260);
      if (site) {
        game.beacon = { x: site.x, y: site.y, label: site.name };
        if (site.kind !== 'hazard' && !site.surveyed && inScanRange(ship, site)) tryStartScan();
      }
    } else if (game.phase === 'win' || game.phase === 'lose') {
      restart();
    }
  }

  if (game.phase === 'play') {
    // E scans.
    if (wasPressed(input, 'e')) tryStartScan();

    const dir = thrustDir(input);
    const storm = world.sites.find((s) => s.kind === 'hazard');
    updateShip(ship, dir, dt, insideStorm(ship, storm));
    if (ship.thrusting) audio.startThrust();
    else audio.stopThrust();

    // Scan progress.
    if (ship.scanning) {
      ship.scanning.t += dt;
      scanBeep += dt;
      if (scanBeep > 0.4) {
        scanBeep = 0;
        audio.scanTick();
      }
      if (!inScanRange(ship, ship.scanning.site)) {
        ship.scanning = null; // drifted out of range: scan aborts
        addLog(game, 'Scan aborted — drifted out of range.');
      } else if (ship.scanning.t >= SHIP.SCAN_TIME) {
        finishScan(ship.scanning.site);
      }
    }

    // Mission clock.
    game.timeLeft -= dt;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      endGame(false, 'The mission clock ran out.');
    } else if (ship.fuel <= 0 && !ship.scanning) {
      endGame(false, 'Fuel exhausted — Kestrel drifts dark.');
    } else if (ship.fuel <= 20 && !game.lowFuelWarned) {
      game.lowFuelWarned = true;
      addLog(game, '⚠ LOW FUEL — find the Waystation Halo cache.');
      audio.alarm();
    }

    updateCamera(cam, ship, W, H);
  }

  // ---- draw ----
  if (game.phase === 'title') {
    drawTitle(ctx, W, H, time);
  } else {
    drawWorld(ctx, W, H, cam, world, ship, game, time);
    drawHud(ctx, W, H, game, ship, world, surveyedCount(world), surveyTargets(world).length);
    if (game.phase === 'win' || game.phase === 'lose') {
      drawEnd(ctx, W, H, game, game.phase === 'win');
    }
  }

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
