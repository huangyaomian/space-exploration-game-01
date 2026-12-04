// world.js — builds the Veil Expanse: a fixed-size sector, a seeded starfield,
// nebula clouds, and the survey sites worth reaching. Every site is an original
// invention for this game; none of it copies any existing game.
export const WORLD_W = 4200;
export const WORLD_H = 3200;

// Site kinds. "survey" sites count toward the win; "hazard" is a storm to avoid;
// "depot" refuels the ship.
export const SITE_DEFS = [
  {
    id: 'ferrum',
    name: 'Ferrum Prime',
    kind: 'survey',
    blurb: 'Iron-rich world, veins of raw ore glint under a thin sky.',
    resource: 'ore',
    yield: 24,
    color: '#c96a3b',
    ring: '#8a4a28',
    radius: 92,
    x: 640,
    y: 620,
  },
  {
    id: 'glaciem',
    name: 'Glaciem',
    kind: 'survey',
    blurb: 'A frozen ocean world. Water ice locked under blue pressure ridges.',
    resource: 'ice',
    yield: 18,
    color: '#7fc4e8',
    ring: '#3f7ea6',
    radius: 78,
    x: 3560,
    y: 540,
  },
  {
    id: 'relic',
    name: 'Verdant Relic',
    kind: 'survey',
    blurb: 'A dead ring-city orbiting a green giant. Something still answers.',
    resource: 'sample',
    yield: 1,
    color: '#7ec850',
    ring: '#3f7a2a',
    radius: 104,
    x: 2100,
    y: 1480,
    reveals: 'echo',
  },
  {
    id: 'waystation',
    name: 'Waystation Halo',
    kind: 'depot',
    blurb: 'An old fuel cache, tanks still warm. Dock to refuel.',
    resource: 'fuel',
    yield: 55,
    color: '#e8b73c',
    ring: '#a67c1e',
    radius: 66,
    x: 900,
    y: 2620,
  },
  {
    id: 'cinder',
    name: 'Cinder',
    kind: 'survey',
    blurb: 'A volcanic ember world. Ore crystallised in cooling lava flows.',
    resource: 'ore',
    yield: 30,
    color: '#d84a2a',
    ring: '#7a2413',
    radius: 84,
    x: 3400,
    y: 2560,
  },
  {
    id: 'tempest',
    name: 'Ion Tempest',
    kind: 'hazard',
    blurb: 'A charged ion storm. It drinks fuel from any hull that enters.',
    resource: null,
    yield: 0,
    color: '#b678e8',
    ring: '#6a3fa0',
    radius: 190,
    x: 2150,
    y: 700,
  },
];

// The hidden site: it does not exist until the relic is surveyed.
export const HIDDEN_SITE = {
  id: 'echo',
  name: 'Echo Vault',
  kind: 'survey',
  blurb: 'The relic woke a beacon. A vault world, singing in the dark.',
  resource: 'sample',
  yield: 2,
  color: '#e8e8f0',
  ring: '#8a8aa0',
  radius: 70,
  x: 3050,
  y: 1650,
};

export function buildWorld(seed) {
  const rng = (function mulberry(s) {
    let a = s >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })(seed);

  // Three parallax star layers, each star: x, y, size, brightness.
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = [260, 150, 70][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * WORLD_W,
        y: rng() * WORLD_H,
        r: 0.6 + rng() * (layer === 2 ? 1.8 : 1.0),
        a: 0.35 + rng() * 0.6,
        layer,
      });
    }
  }

  // Soft nebula clouds: position, radius, hue.
  const nebulae = [];
  const hues = [265, 200, 20, 320, 150];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      r: 380 + rng() * 520,
      hue: hues[i % hues.length],
      a: 0.05 + rng() * 0.05,
    });
  }

  // Surface detail on each planet: crater dots placed by seed.
  const sites = SITE_DEFS.map((d) => {
    const craters = [];
    for (let i = 0; i < 9; i++) {
      craters.push({
        dx: (rng() - 0.5) * d.radius * 1.2,
        dy: (rng() - 0.5) * d.radius * 1.2,
        r: 4 + rng() * 10,
      });
    }
    return { ...d, surveyed: false, hidden: false, craters, pulse: rng() * Math.PI * 2 };
  });

  return { seed, stars, nebulae, sites };
}

export function addHiddenSite(world) {
  if (world.sites.some((s) => s.id === HIDDEN_SITE.id)) return null;
  const site = { ...HIDDEN_SITE, surveyed: false, hidden: false, craters: [], pulse: 0 };
  for (let i = 0; i < 7; i++) {
    site.craters.push({ dx: (Math.random() - 0.5) * 80, dy: (Math.random() - 0.5) * 80, r: 4 + Math.random() * 8 });
  }
  world.sites.push(site);
  return site;
}

export function surveyTargets(world) {
  return world.sites.filter((s) => s.kind === 'survey');
}

export function surveyedCount(world) {
  return surveyTargets(world).filter((s) => s.surveyed).length;
}

export function allSurveyed(world) {
  const t = surveyTargets(world);
  return t.length > 0 && t.every((s) => s.surveyed);
}
