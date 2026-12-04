// hud.js — game state, the discovery log, resources, and the HUD the player
// reads while flying: fuel gauge, resource figures, mission clock, log panel.
export const MISSION_TIME = 300; // seconds on the mission clock

export function makeGame(seed) {
  return {
    seed,
    phase: 'title', // title | play | win | lose
    timeLeft: MISSION_TIME,
    resources: { ore: 0, ice: 0, sample: 0 },
    score: 0,
    log: [],
    beacon: null, // { x, y, label } nav marker set by clicking a site
    endReason: '',
    endStats: null,
    lowFuelWarned: false,
    scanBeepAt: 0,
  };
}

export function addLog(game, text) {
  game.log.push(text);
  if (game.log.length > 6) game.log.shift();
}

export function resourceLabel(res) {
  return { ore: 'ORE', ice: 'ICE', sample: 'SAMPLES', fuel: 'FUEL' }[res] || res.toUpperCase();
}

export function scoreOf(game) {
  return game.resources.ore * 10 + game.resources.ice * 15 + game.resources.sample * 60;
}

// Called when a scan finishes on a site: bank the yield, write the log, and
// return a short message for the discovery flash.
export function applyDiscovery(game, site) {
  site.surveyed = true;
  let msg;
  if (site.resource === 'fuel') {
    msg = `${site.name}: fuel cache tapped (+${site.yield} fuel)`;
  } else {
    game.resources[site.resource] = (game.resources[site.resource] || 0) + site.yield;
    msg = `${site.name}: ${site.yield} ${resourceLabel(site.resource)} recovered`;
  }
  game.score = scoreOf(game);
  addLog(game, `✦ ${msg}`);
  addLog(game, `  ${site.blurb}`);
  return msg;
}

export function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Draws the in-flight HUD on top of the world render.
export function drawHud(ctx, W, H, game, ship, world, surveyDone, surveyTotal) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // --- top-left: fuel gauge + resources + score
  ctx.fillStyle = 'rgba(6, 14, 26, 0.72)';
  roundRect(ctx, 14, 14, 268, 118, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140, 200, 255, 0.35)';
  ctx.stroke();

  ctx.fillStyle = '#cfe8ff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('KESTREL · SURVEY SHIP', 28, 36);

  // Fuel bar
  ctx.fillStyle = '#8fa8c0';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('FUEL', 28, 60);
  const fuelW = 150;
  const fuelFrac = Math.max(0, ship.fuel / 100);
  ctx.fillStyle = '#12283e';
  roundRect(ctx, 78, 49, fuelW, 14, 7);
  ctx.fill();
  ctx.fillStyle = fuelFrac > 0.3 ? '#ffb13c' : '#ff4d3d';
  if (fuelFrac > 0) {
    roundRect(ctx, 78, 49, fuelW * fuelFrac, 14, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#e8f2ff';
  ctx.fillText(`${Math.round(ship.fuel)}`, 236, 61);

  // Resources
  ctx.fillStyle = '#e8f2ff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`⛏ ORE ${game.resources.ore}`, 28, 86);
  ctx.fillText(`❄ ICE ${game.resources.ice}`, 108, 86);
  ctx.fillText(`◆ SAMPLES ${game.resources.sample}`, 178, 86);
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(`SCORE ${game.score}`, 28, 108);
  ctx.fillStyle = '#9fd0ff';
  ctx.fillText(`SURVEYED ${surveyDone}/${surveyTotal}`, 128, 108);

  // --- top-center: mission clock
  const clockTxt = fmtClock(game.timeLeft);
  ctx.font = 'bold 26px system-ui, sans-serif';
  const cw = ctx.measureText(clockTxt).width;
  ctx.fillStyle = 'rgba(6, 14, 26, 0.72)';
  roundRect(ctx, W / 2 - cw / 2 - 26, 14, cw + 52, 44, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140, 200, 255, 0.35)';
  ctx.stroke();
  ctx.fillStyle = game.timeLeft < 60 ? '#ff6a55' : '#e8f2ff';
  ctx.fillText(clockTxt, W / 2 - cw / 2, 44);
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillStyle = '#8fa8c0';
  const lab = 'MISSION CLOCK';
  ctx.fillText(lab, W / 2 - ctx.measureText(lab).width / 2, 70);

  // --- right: discovery log
  const logW = 320;
  const logH = 24 + game.log.length * 18 + 12;
  ctx.fillStyle = 'rgba(6, 14, 26, 0.72)';
  roundRect(ctx, W - logW - 14, 14, logW, Math.max(76, logH), 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140, 200, 255, 0.35)';
  ctx.stroke();
  ctx.fillStyle = '#cfe8ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('DISCOVERY LOG', W - logW + 2, 34);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#d8e8f8';
  game.log.slice(-5).forEach((line, i) => {
    ctx.fillText(line.slice(0, 36), W - logW + 2, 56 + i * 18);
  });
  if (game.log.length === 0) {
    ctx.fillStyle = '#7e93a8';
    ctx.fillText('No discoveries yet — fly to a', W - logW + 2, 56);
    ctx.fillText('planet and press E to scan it.', W - logW + 2, 74);
  }

  // --- bottom hint bar
  ctx.fillStyle = 'rgba(6, 14, 26, 0.6)';
  roundRect(ctx, 14, H - 34, 560, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#a9c2d8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — thrust · E — scan · Click a planet — set beacon · M — mute · R — restart', 24, H - 19);

  ctx.restore();
}
