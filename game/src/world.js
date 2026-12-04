// Starlight Cartographer — builds the explorable world: starfield layers, nebulae,
// drifting asteroids, fuel caches and the charted sites with their discovery state.

import { WORLD, SITES, FUEL_CACHES } from './config.js';
import { makeRandom, pickRandom } from './random.js';

export function buildWorld(seed) {
  const random = makeRandom(seed);

  const starLayers = [0.25, 0.5, 0.85].map((depth, layerIndex) => {
    const count = 260 - layerIndex * 60;
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: random() * WORLD.width,
        y: random() * WORLD.height,
        radius: pickRandom(random, 0.6, 1.4 + (2 - layerIndex) * 0.5),
        twinkle: pickRandom(random, 0, Math.PI * 2),
        warm: random() < 0.25,
      });
    }
    return { depth, stars };
  });

  const nebulae = [];
  const nebulaColors = [
    ['rgba(88, 60, 160, 0.20)', 'rgba(40, 20, 90, 0)'],
    ['rgba(200, 90, 60, 0.14)', 'rgba(90, 30, 20, 0)'],
    ['rgba(50, 120, 180, 0.16)', 'rgba(20, 50, 100, 0)'],
    ['rgba(180, 140, 50, 0.12)', 'rgba(90, 60, 20, 0)'],
  ];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: random() * WORLD.width,
      y: random() * WORLD.height,
      radius: pickRandom(random, 380, 760),
      colors: nebulaColors[i % nebulaColors.length],
    });
  }

  const asteroids = [];
  for (let i = 0; i < WORLD.asteroidCount; i++) {
    let x = pickRandom(random, 200, WORLD.width - 200);
    let y = pickRandom(random, 200, WORLD.height - 200);
    // Keep the home station's neighbourhood clear for a gentle start.
    if (Math.hypot(x - 600, y - 600) < 420) { x += 700; y += 500; }
    asteroids.push({
      x, y,
      radius: pickRandom(random, 14, 42),
      angle: pickRandom(random, 0, Math.PI * 2),
      spin: pickRandom(random, -0.4, 0.4),
      vx: pickRandom(random, -9, 9),
      vy: pickRandom(random, -9, 9),
      vertices: makeAsteroidShape(random),
    });
  }

  const sites = SITES.map((site) => ({
    ...site,
    discovered: false,
    orbitAngle: pickRandom(random, 0, Math.PI * 2),
    ringTilt: pickRandom(random, -0.35, 0.35),
    hasRing: site.id === 'ember' || site.id === 'shattered',
  }));

  const caches = FUEL_CACHES.map((cache) => ({ ...cache, taken: false, bob: pickRandom(random, 0, Math.PI * 2) }));

  return { starLayers, nebulae, asteroids, sites, caches, random };
}

function makeAsteroidShape(random) {
  const points = [];
  const count = 9;
  for (let i = 0; i < count; i++) {
    points.push(pickRandom(random, 0.72, 1.18));
  }
  return points;
}

export function siteById(world, id) {
  return world.sites.find((site) => site.id === id);
}

export function undiscoveredSites(world) {
  return world.sites.filter((site) => !site.discovered);
}

export function nearestSiteInRange(world, x, y, range) {
  let best = null;
  let bestDistance = range;
  for (const site of world.sites) {
    const distance = Math.hypot(site.x - x, site.y - y) - site.radius;
    if (distance < bestDistance) {
      best = site;
      bestDistance = distance;
    }
  }
  return best;
}
