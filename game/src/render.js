// render.js — everything the player sees: parallax starfield, nebulae, planets
// with craters and rings, the storm, the ship with its engine flame and trail,
// scan rings, beacons, and the title / win / lose screens. Hand-drawn Canvas only.
import { WORLD_W, WORLD_H } from './world.js';

export function makeCamera() {
  return { x: 0, y: 0 };
}

export function updateCamera(cam, ship, W, H) {
  const tx = Math.max(0, Math.min(WORLD_W - W, ship.x - W / 2));
  const ty = Math.max(0, Math.min(WORLD_H - H, ship.y - H / 2));
  cam.x += (tx - cam.x) * 0.18;
  cam.y += (ty - cam.y) * 0.18;
}

export function drawWorld(ctx, W, H, cam, world, ship, game, time) {
  // Deep space background.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#040814');
  bg.addColorStop(1, '#0a1226');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Nebulae (screen-space, parallax 0.25).
  for (const n of world.nebulae) {
    const sx = n.x * 0.25 - cam.x * 0.25;
    const sy = n.y * 0.25 - cam.y * 0.25;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r * 0.25);
    g.addColorStop(0, `hsla(${n.hue}, 70%, 55%, ${n.a})`);
    g.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - n.r * 0.25, sy - n.r * 0.25, n.r * 0.5, n.r * 0.5);
  }

  // Star layers, parallax by layer depth.
  for (const s of world.stars) {
    const par = [0.3, 0.55, 0.85][s.layer];
    let sx = (s.x * par - cam.x * par) % W;
    let sy = (s.y * par - cam.y * par) % H;
    if (sx < 0) sx += W;
    if (sy < 0) sy += H;
    ctx.globalAlpha = s.a * (0.75 + 0.25 * Math.sin(time * 2 + s.x));
    ctx.fillStyle = '#dfeaff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Sector border.
  ctx.strokeStyle = 'rgba(120, 180, 255, 0.25)';
  ctx.setLineDash([10, 8]);
  ctx.strokeRect(-cam.x, -cam.y, WORLD_W, WORLD_H);
  ctx.setLineDash([]);

  // Sites.
  for (const site of world.sites) {
    drawSite(ctx, cam, site, time, ship);
  }

  // Nav beacon.
  if (game.beacon) {
    const bx = game.beacon.x - cam.x;
    const by = game.beacon.y - cam.y;
    ctx.strokeStyle = '#ffd76a';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(bx, by, 26 + 4 * Math.sin(time * 4), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(`▸ ${game.beacon.label}`, bx + 32, by + 4);
  }

  drawShip(ctx, cam, ship, time);
}

function drawSite(ctx, cam, site, time, ship) {
  const x = site.x - cam.x;
  const y = site.y - cam.y;
  const pulse = 1 + 0.02 * Math.sin(time * 1.5 + site.pulse);

  if (site.kind === 'hazard') {
    // Ion storm: swirling arcs.
    ctx.save();
    ctx.translate(x, y);
    for (let i = 0; i < 5; i++) {
      const a0 = time * 0.7 + (i * Math.PI * 2) / 5;
      ctx.strokeStyle = `rgba(182, 120, 232, ${0.5 - i * 0.07})`;
      ctx.lineWidth = 7 - i;
      ctx.beginPath();
      ctx.arc(0, 0, site.radius * (0.35 + i * 0.14), a0, a0 + Math.PI * 1.1);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#cfa8f5';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(site.name, x - 44, y - site.radius - 12);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#9a7fc0';
    ctx.fillText('⚠ ion storm — drains fuel', x - 70, y - site.radius + 4);
    return;
  }

  // Planet body: radial gradient + craters.
  const g = ctx.createRadialGradient(x - site.radius * 0.35, y - site.radius * 0.4, site.radius * 0.1, x, y, site.radius * pulse);
  g.addColorStop(0, site.color);
  g.addColorStop(1, site.ring);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, site.radius * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  for (const c of site.craters) {
    ctx.beginPath();
    ctx.arc(x + c.dx, y + c.dy, c.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ring for the relic world.
  if (site.id === 'relic') {
    ctx.strokeStyle = 'rgba(220, 240, 255, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, site.radius * 1.5, site.radius * 0.4, -0.4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Surveyed marker.
  if (site.surveyed) {
    ctx.strokeStyle = '#7dff9a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, site.radius * pulse + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7dff9a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('✓ SURVEYED', x - 38, y + site.radius + 22);
  } else {
    // Breathing "worth reaching" marker.
    const a = 0.55 + 0.35 * Math.sin(time * 2.5 + site.pulse);
    ctx.strokeStyle = `rgba(255, 215, 106, ${a})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, site.radius * pulse + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 215, 106, ${a})`;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('◇ UNSURVEYED', x - 42, y + site.radius + 22);
  }

  ctx.fillStyle = '#eaf3ff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(site.name, x - ctx.measureText(site.name).width / 2, y - site.radius - 10);

  // Scan progress ring.
  if (ship.scanning && ship.scanning.site === site) {
    const frac = ship.scanning.t / 1.6;
    ctx.strokeStyle = '#7dff9a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, site.radius + 20, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7dff9a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`SCANNING ${Math.round(frac * 100)}%`, x - 46, y + site.radius + 42);
  }
}

function drawShip(ctx, cam, ship, time) {
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;

  // Engine trail.
  ctx.strokeStyle = 'rgba(120, 200, 255, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ship.trail.forEach((p, i) => {
    const px = p.x - cam.x;
    const py = p.y - cam.y;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle + Math.PI / 2);

  // Engine flame while thrusting.
  if (ship.thrusting) {
    const fl = 16 + Math.random() * 10;
    const fg = ctx.createLinearGradient(0, 10, 0, 10 + fl);
    fg.addColorStop(0, '#ffd76a');
    fg.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-5, 10);
    ctx.lineTo(0, 10 + fl);
    ctx.lineTo(5, 10);
    ctx.closePath();
    ctx.fill();
  }

  // Kestrel silhouette: swept hull, cockpit, twin pods.
  ctx.fillStyle = '#dfe9f5';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(9, 8);
  ctx.lineTo(4, 12);
  ctx.lineTo(-4, 12);
  ctx.lineTo(-9, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c4a6a';
  ctx.beginPath();
  ctx.arc(0, -6, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff6a3d';
  ctx.fillRect(-11, 4, 4, 8);
  ctx.fillRect(7, 4, 4, 8);
  ctx.restore();

  // Discovery flash ring.
  if (ship.scanFlash > 0) {
    ctx.strokeStyle = `rgba(125, 255, 154, ${ship.scanFlash})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 34 + (1 - ship.scanFlash) * 46, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function panel(ctx, W, H, title, lines, accent) {
  ctx.fillStyle = 'rgba(4, 10, 22, 0.82)';
  const w = 620;
  const h = 150 + lines.length * 26;
  const x = (W - w) / 2;
  const y = (H - h) / 2 + 10;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(title, x + 34, y + 58);
  ctx.fillStyle = '#d8e8f8';
  ctx.font = '15px system-ui, sans-serif';
  lines.forEach((ln, i) => ctx.fillText(ln, x + 34, y + 96 + i * 26));
}

export function drawTitle(ctx, W, H, time) {
  // Starfield backdrop behind the title.
  ctx.fillStyle = '#040814';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) {
    const sx = (i * 173.3) % W;
    const sy = (i * 97.7) % H;
    ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(time + i));
    ctx.fillStyle = '#dfeaff';
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 64px system-ui, sans-serif';
  const t = 'LUMEN DRIFT';
  ctx.fillText(t, (W - ctx.measureText(t).width) / 2, 140);
  ctx.fillStyle = '#9fd0ff';
  ctx.font = '20px system-ui, sans-serif';
  const sub = 'A survey run through the Veil Expanse';
  ctx.fillText(sub, (W - ctx.measureText(sub).width) / 2, 176);

  panel(ctx, W, H, 'MISSION BRIEF', [
    'Pilot the survey ship Kestrel across a generated sector.',
    'Scan every survey site before the mission clock runs out.',
    'Fuel is finite — thrust wisely, and mind the Ion Tempest.',
    'The Verdant Relic hides a secret. Follow what it wakes.',
    '',
    'WASD / arrows — thrust      E — scan when close to a site',
    'Click a planet — set a nav beacon      Enter — launch',
  ], '#ffd76a');

  const blink = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.fillStyle = `rgba(255, 215, 106, ${blink})`;
  ctx.font = 'bold 20px system-ui, sans-serif';
  const go = '— PRESS ENTER OR CLICK TO LAUNCH —';
  ctx.fillText(go, (W - ctx.measureText(go).width) / 2, H - 90);
}

export function drawEnd(ctx, W, H, game, won) {
  ctx.fillStyle = 'rgba(2, 6, 14, 0.55)';
  ctx.fillRect(0, 0, W, H);
  const lines = won
    ? [
        `All ${game.endStats.surveyed} survey sites charted. The Veil Expanse is mapped.`,
        `Ore ${game.resources.ore} · Ice ${game.resources.ice} · Samples ${game.resources.sample}`,
        `Score ${game.score} · Fuel left ${Math.round(game.endStats.fuel)} · Time left ${game.endStats.timeLeft}s`,
        '',
        'Press R to fly again.',
      ]
    : [
        game.endReason,
        `Surveyed ${game.endStats.surveyed} of ${game.endStats.total} sites.`,
        `Ore ${game.resources.ore} · Ice ${game.resources.ice} · Samples ${game.resources.sample} · Score ${game.score}`,
        '',
        'Press R to try again.',
      ];
  panel(ctx, W, H, won ? 'SECTOR SURVEYED ✓' : 'MISSION FAILED', lines, won ? '#7dff9a' : '#ff6a55');
}
