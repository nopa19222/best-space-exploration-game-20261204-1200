// Starlight Cartographer — game loop, ship physics, scanning, discovery, fuel and
// hull, win/lose, the discovery log, the HUD, and the screenshot presets (?shot=).

import { WORLD, SCORE } from './config.js';
import { buildWorld, nearestSiteInRange, siteById } from './world.js';
import { createInput, consumeClick } from './input.js';
import { createAudio } from './audio.js';
import {
  drawBackground, drawSites, drawAsteroids, drawFuelCaches, drawWaypoint,
  drawParticles, drawShip, drawMinimap, drawDiscoveryBanner,
  drawTitleScreen, drawEndScreen, formatClock,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const minimapCanvas = document.getElementById('minimap');
const minimapCtx = minimapCanvas.getContext('2d');
const hud = {
  ore: document.getElementById('ore'),
  data: document.getElementById('data'),
  charted: document.getElementById('charted'),
  fuelFill: document.getElementById('fuelFill'),
  hullFill: document.getElementById('hullFill'),
  score: document.getElementById('score'),
  clock: document.getElementById('clock'),
  log: document.getElementById('log'),
  hint: document.getElementById('hint'),
  status: document.getElementById('status'),
};

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot') || '';

const input = createInput(canvas);
const audio = createAudio();

let world;
let ship;
let particles;
let state;
let camera;
let scanTarget;
let scanProgress;
let banner;
let strandedTimer;
let impactCooldown;
let lastTime;
let elapsed;

function newGame() {
  world = buildWorld(seed);
  ship = {
    x: 600, y: 760,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    fuel: WORLD.startFuel,
    hull: WORLD.startHull,
  };
  particles = [];
  state = {
    phase: 'title',
    ore: 0,
    data: 0,
    discoveredCount: 0,
    timeLeft: WORLD.missionSeconds,
    score: 0,
    endReason: '',
    muted: false,
  };
  camera = { x: 0, y: 0 };
  scanTarget = null;
  scanProgress = 0;
  banner = null;
  strandedTimer = 0;
  impactCooldown = 0;
  elapsed = 0;
  hud.log.innerHTML = '';
  addLog('Expedition launched from Virelle Prime. The Kestrel Reach awaits.', false);
  addLog('Objective: chart all 8 sites. Scan up close with E.', false);
  snapCamera();
  updateHud();
}

function addLog(message, isDiscovery) {
  const item = document.createElement('li');
  if (isDiscovery) item.className = 'discovery';
  const time = document.createElement('span');
  time.className = 't';
  time.textContent = formatClock(state.timeLeft);
  item.appendChild(time);
  item.appendChild(document.createTextNode(message));
  hud.log.prepend(item);
  while (hud.log.children.length > 14) hud.log.removeChild(hud.log.lastChild);
}

function computeScore() {
  return state.ore * SCORE.perOre
    + state.data * SCORE.perData
    + state.discoveredCount * SCORE.perDiscovery
    + (state.phase === 'won' ? Math.floor(state.timeLeft) * SCORE.timeBonusPerSecond : 0);
}

function updateHud() {
  hud.ore.textContent = state.ore;
  hud.data.textContent = state.data;
  hud.charted.textContent = `${state.discoveredCount}/8`;
  hud.fuelFill.style.width = `${Math.max(0, ship.fuel)}%`;
  hud.hullFill.style.width = `${Math.max(0, ship.hull)}%`;
  hud.score.textContent = computeScore();
  hud.clock.textContent = formatClock(state.timeLeft);
  hud.clock.classList.toggle('low', state.timeLeft < 60 && state.phase === 'playing');
}

function showHint(text) {
  if (text) {
    hud.hint.textContent = text;
    hud.hint.classList.remove('hidden');
  } else {
    hud.hint.classList.add('hidden');
  }
}

function discoverSite(site) {
  site.discovered = true;
  state.discoveredCount += 1;
  state.data += 1;
  state.ore += site.ore;
  banner = { title: site.name, alpha: 1, expiresAt: elapsed + (shot === 'discover' ? 60 : 4.5) };
  addLog(site.found, true);
  audio.discovery();
  burstParticles(site.x, site.y, site.color, 26);
  hud.status.textContent = `Discovered ${site.name}. ${state.discoveredCount} of 8 sites charted.`;
  if (state.discoveredCount >= world.sites.length) endGame('won', '');
}

function endGame(phase, reason) {
  state.phase = phase;
  state.endReason = reason;
  state.score = computeScore();
  showHint('');
  if (phase === 'won') audio.victory();
  else audio.alarm();
  updateHud();
}

function burstParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 160;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.7 + Math.random() * 0.6,
      maxLife: 1.3,
      size: 1.5 + Math.random() * 2.5,
      color,
    });
  }
}

function thrustParticles() {
  const backX = ship.x - Math.cos(ship.angle) * 16;
  const backY = ship.y - Math.sin(ship.angle) * 16;
  particles.push({
    x: backX, y: backY,
    vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 40,
    vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 40,
    life: 0.4, maxLife: 0.4,
    size: 2 + Math.random() * 2,
    color: Math.random() < 0.5 ? '#ffb347' : '#ffd76a',
  });
}

function resizeCanvas() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function updateCamera(width, height) {
  const targetX = ship.x - width / 2;
  const targetY = ship.y - height / 2;
  camera.x += (targetX - camera.x) * 0.08;
  camera.y += (targetY - camera.y) * 0.08;
  camera.x = Math.max(-80, Math.min(WORLD.width - width + 80, camera.x));
  camera.y = Math.max(-80, Math.min(WORLD.height - height + 80, camera.y));
}

// Snap the camera straight onto the ship: no swoop on load, and screenshot
// presets frame the ship and its planet on the very first rendered frame.
function snapCamera() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.x = Math.max(-80, Math.min(WORLD.width - width + 80, ship.x - width / 2));
  camera.y = Math.max(-80, Math.min(WORLD.height - height + 80, ship.y - height / 2));
}

function steerToward(targetX, targetY, dt) {
  const desired = Math.atan2(targetY - ship.y, targetX - ship.x);
  let diff = desired - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = Math.max(-WORLD.turnSpeed * dt, Math.min(WORLD.turnSpeed * dt, diff));
  ship.angle += turn;
  return Math.abs(diff) < 0.5;
}

function updatePlaying(dt) {
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    endGame('timeup', '');
    return;
  }

  // Click: set an autopilot waypoint (a clicked site snaps to its centre).
  const click = consumeClick(input);
  if (click) {
    const worldX = click.x + camera.x;
    const worldY = click.y + camera.y;
    const site = nearestSiteInRange(world, worldX, worldY, 200);
    input.waypoint = site ? { x: site.x, y: site.y } : { x: worldX, y: worldY };
    audio.scanBlip();
  }

  let thrusting = input.thrust;
  if (input.waypoint) {
    const distance = Math.hypot(input.waypoint.x - ship.x, input.waypoint.y - ship.y);
    if (distance < 70) {
      input.waypoint = null;
    } else {
      const aligned = steerToward(input.waypoint.x, input.waypoint.y, dt);
      thrusting = aligned;
      if (input.rotateLeft || input.rotateRight || input.thrust) input.waypoint = null;
    }
  }

  if (input.rotateLeft) ship.angle -= WORLD.turnSpeed * dt;
  if (input.rotateRight) ship.angle += WORLD.turnSpeed * dt;

  const boosting = thrusting && input.boost && ship.fuel > 0;
  if (thrusting && ship.fuel > 0) {
    const power = WORLD.thrust * (boosting ? WORLD.boostMultiplier : 1);
    ship.vx += Math.cos(ship.angle) * power * dt;
    ship.vy += Math.sin(ship.angle) * power * dt;
    ship.fuel -= (boosting ? WORLD.boostBurn : WORLD.fuelBurn) * dt;
    if (Math.random() < 0.6) thrustParticles();
  }
  if (input.brake) {
    ship.vx *= Math.max(0, 1 - WORLD.brake * dt);
    ship.vy *= Math.max(0, 1 - WORLD.brake * dt);
  }

  const drag = Math.max(0, 1 - WORLD.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(30, Math.min(WORLD.width - 30, ship.x));
  ship.y = Math.max(30, Math.min(WORLD.height - 30, ship.y));
  if (ship.x <= 30 || ship.x >= WORLD.width - 30) ship.vx *= -0.4;
  if (ship.y <= 30 || ship.y >= WORLD.height - 30) ship.vy *= -0.4;
  ship.fuel = Math.max(0, ship.fuel);

  // Asteroids drift, spin and hurt on impact.
  impactCooldown = Math.max(0, impactCooldown - dt);
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    if (rock.x < 0 || rock.x > WORLD.width) rock.vx *= -1;
    if (rock.y < 0 || rock.y > WORLD.height) rock.vy *= -1;
    const distance = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (distance < rock.radius + 16 && impactCooldown <= 0) {
      impactCooldown = 1;
      ship.hull -= 12;
      const push = Math.atan2(ship.y - rock.y, ship.x - rock.x);
      ship.vx += Math.cos(push) * 160;
      ship.vy += Math.sin(push) * 160;
      audio.impact();
      burstParticles(ship.x, ship.y, '#ff8a7a', 18);
      addLog('Hull impact! Asteroid strike — hull integrity falling.', false);
      if (ship.hull <= 0) {
        ship.hull = 0;
        burstParticles(ship.x, ship.y, '#ff6a3c', 60);
        endGame('lost', 'The Wayfinder broke apart on an asteroid. The Guild mourns its cartographer.');
        return;
      }
    }
  }

  // Fuel caches drift by, waiting to be picked up.
  for (const cache of world.caches) {
    if (cache.taken) continue;
    if (Math.hypot(cache.x - ship.x, cache.y - ship.y) < WORLD.pickupRange + 14) {
      cache.taken = true;
      ship.fuel = Math.min(100, ship.fuel + 30);
      audio.pickup();
      addLog('Fuel cache recovered: +30 fuel.', false);
      burstParticles(cache.x, cache.y, '#ffd76a', 16);
    }
  }

  // Refuel at home.
  const home = siteById(world, 'virelle');
  const homeDistance = Math.hypot(home.x - ship.x, home.y - ship.y) - home.radius;
  if (homeDistance < WORLD.refuelRange && ship.fuel < 100 && input.refuelHeld) {
    ship.fuel = Math.min(100, ship.fuel + WORLD.refuelRate * dt);
    if (Math.random() < 0.1) thrustParticles();
  }

  // Out of fuel far from home: adrift.
  if (ship.fuel <= 0 && homeDistance >= WORLD.refuelRange) {
    strandedTimer += dt;
    if (strandedTimer > 5) {
      endGame('lost', 'Out of fuel, adrift in the dark between the stars. No rescue came in time.');
      return;
    }
  } else {
    strandedTimer = 0;
  }

  // Scanning: hold E near an unscanned site.
  scanTarget = nearestSiteInRange(world, ship.x, ship.y, WORLD.scanRange);
  if (scanTarget && !scanTarget.discovered && input.scanHeld) {
    scanProgress += dt / WORLD.scanSeconds;
    if (Math.random() < 0.15) audio.scanBlip();
    if (scanProgress >= 1) {
      scanProgress = 0;
      const found = scanTarget;
      scanTarget = null;
      discoverSite(found);
    }
  } else {
    scanProgress = 0;
  }

  // Context hint.
  if (scanTarget && !scanTarget.discovered) {
    showHint(`Hold E to scan ${scanTarget.name} — ${scanTarget.kind}`);
  } else if (homeDistance < WORLD.refuelRange && ship.fuel < 99) {
    showHint('Hold R to refuel at Virelle Prime');
  } else if (ship.fuel <= 0) {
    showHint('OUT OF FUEL — drift to Virelle Prime or a fuel cache!');
  } else if (strandedTimer > 0) {
    showHint(`Adrift… rescue window closing (${Math.ceil(5 - strandedTimer)}s)`);
  } else if (ship.fuel < 25) {
    showHint('⚠ Fuel low — head for Virelle Prime or a fuel cache (F)');
  } else {
    showHint('');
  }

  updateHud();
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const particle = particles[i];
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
    if (particle.life <= 0) particles.splice(i, 1);
  }
}

function render(width, height) {
  const thrusting = state.phase === 'playing' && input.thrust && ship.fuel > 0;
  drawBackground(ctx, world, camera, width, height, elapsed);
  drawSites(ctx, world, camera, width, height, scanTarget, scanProgress);
  drawAsteroids(ctx, world, camera, width, height);
  drawFuelCaches(ctx, world, camera, width, height, elapsed);
  drawWaypoint(ctx, ship, input.waypoint, camera);
  drawParticles(ctx, particles, camera);
  drawShip(ctx, ship, camera, thrusting, elapsed);
  drawMinimap(minimapCtx, world, ship, minimapCanvas.width, minimapCanvas.height);

  if (banner && elapsed < banner.expiresAt) {
    const fading = Math.min(1, banner.expiresAt - elapsed);
    drawDiscoveryBanner(ctx, { title: banner.title, alpha: fading }, width);
  }
  if (state.phase === 'title') drawTitleScreen(ctx, width, height, elapsed);
  if (state.phase === 'won' || state.phase === 'lost' || state.phase === 'timeup') {
    drawEndScreen(ctx, state, width, height);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;
  elapsed += dt;

  const width = window.innerWidth;
  const height = window.innerHeight;

  if (state.phase === 'playing') updatePlaying(dt);
  if (state.phase !== 'paused') {
    updateParticles(dt);
    updateCamera(width, height);
  }
  render(width, height);
}

function applyShotPreset() {
  if (shot === 'start') {
    state.phase = 'title';
    return;
  }
  if (shot === 'play') {
    state.phase = 'playing';
    const cinder = siteById(world, 'cinder');
    const thalassa = siteById(world, 'thalassa');
    cinder.discovered = true;
    thalassa.discovered = true;
    state.discoveredCount = 2;
    state.data = 2;
    state.ore = 340;
    state.timeLeft = 412;
    ship.x = 3100; ship.y = 1500;
    ship.vx = 40; ship.vy = -20;
    ship.angle = -0.6;
    ship.fuel = 62;
    ship.hull = 88;
    input.waypoint = { x: 3400, y: 1700 };
    addLog('Surveyed Cinder Maw: obsidian fields and lava braids. Ore veins run hot and rich here.', true);
    addLog('Thalassa Deep charted: a single ocean, singing currents, and bioluminescent reefs below.', true);
    addLog('Waypoint set: Frostbite Reach. Ice geysers reported by the long-range sweep.', false);
    updateHud();
    return;
  }
  if (shot === 'discover') {
    state.phase = 'playing';
    const thalassa = siteById(world, 'thalassa');
    thalassa.discovered = true;
    state.discoveredCount = 1;
    state.data = 1;
    state.ore = 180;
    state.timeLeft = 488;
    ship.x = 2600; ship.y = 2680;
    ship.angle = Math.PI / 2;
    ship.fuel = 74;
    ship.hull = 96;
    banner = { title: 'Thalassa Deep', alpha: 1, expiresAt: 60 };
    addLog('Thalassa Deep charted: a single ocean, singing currents, and bioluminescent reefs below.', true);
    addLog('Scan complete. +180 ore, +1 survey reading.', false);
    updateHud();
    return;
  }
  if (shot === 'end') {
    for (const site of world.sites) site.discovered = true;
    state.discoveredCount = 8;
    state.data = 8;
    state.ore = 1240;
    state.timeLeft = 96;
    ship.x = 2100; ship.y = 700;
    state.phase = 'won';
    state.score = computeScore();
    addLog('The Monolith answers the scan with one low note — and a cache of star-metal. Extraordinary.', true);
    addLog('All 8 sites charted. The Kestrel Reach is yours, Cartographer.', true);
    updateHud();
  }
}

// Self-test (?selftest=1): drives the real update loop in scripted steps and reports
// into the document title, so a headless run can verify the mechanics end to end.
function runSelfTest() {
  const results = [];
  const check = (name, ok) => results.push(`${name}:${ok ? 'PASS' : 'FAIL'}`);
  setTimeout(() => {
    try {
      state.phase = 'playing';
      // 1. Scanning discovers a site and pays ore + data.
      const cinder = siteById(world, 'cinder');
      ship.x = cinder.x - cinder.radius - 100;
      ship.y = cinder.y;
      ship.vx = 0; ship.vy = 0;
      input.scanHeld = true;
      for (let i = 0; i < 150; i++) updatePlaying(1 / 60);
      input.scanHeld = false;
      check('scan-discovers', cinder.discovered && state.data === 1 && state.ore === 220);
      // 2. Thrust burns fuel.
      const fuelBefore = ship.fuel;
      input.thrust = true;
      for (let i = 0; i < 120; i++) updatePlaying(1 / 60);
      input.thrust = false;
      check('thrust-burns-fuel', ship.fuel < fuelBefore);
      // 3. Refuelling at home restores fuel.
      const home = siteById(world, 'virelle');
      ship.x = home.x; ship.y = home.y + home.radius + 60;
      ship.vx = 0; ship.vy = 0;
      ship.fuel = 20;
      input.refuelHeld = true;
      for (let i = 0; i < 120; i++) updatePlaying(1 / 60);
      input.refuelHeld = false;
      check('refuel-works', ship.fuel > 50);
      // 4. Charting every site wins the expedition.
      for (const site of world.sites) if (!site.discovered) discoverSite(site);
      check('chart-all-wins', state.phase === 'won' && state.discoveredCount === 8);
    } catch (err) {
      results.push(`error:${err.message}`);
    }
    const passed = results.every((r) => r.endsWith('PASS'));
    const text = `SELFTEST ${passed ? 'PASS' : 'FAIL'} — ${results.join(' | ')}`;
    document.title = text;
    const node = document.createElement('div');
    node.id = 'selftest';
    node.textContent = text;
    document.body.appendChild(node);
  }, 500);
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'Enter') {
    if (state.phase === 'title') {
      state.phase = 'playing';
      audio.ensure();
      showHint('');
    } else if (state.phase === 'won' || state.phase === 'lost' || state.phase === 'timeup') {
      newGame();
      state.phase = 'playing';
    }
  }
  if (event.code === 'KeyP' && (state.phase === 'playing' || state.phase === 'paused')) {
    state.phase = state.phase === 'playing' ? 'paused' : 'playing';
    showHint(state.phase === 'paused' ? 'Paused — press P to resume' : '');
  }
  if (event.code === 'KeyM') {
    state.muted = audio.toggleMute();
    addLog(state.muted ? 'Sound muted.' : 'Sound on.', false);
  }
});

canvas.addEventListener('click', () => {
  if (state.phase === 'title') {
    state.phase = 'playing';
    audio.ensure();
  }
});

window.addEventListener('resize', resizeCanvas);

resizeCanvas();
newGame();
applyShotPreset();
snapCamera();
if (params.get('selftest') === '1') runSelfTest();
lastTime = performance.now();
requestAnimationFrame(frame);
