// Starlight Cartographer — every pixel the game draws: nebula sky, parallax stars,
// planets with rings and labels, the ship with its thrust flame, particles, the
// minimap, the discovery banner, and the title / end screens.

import { WORLD } from './config.js';

export function drawBackground(ctx, world, camera, width, height, time) {
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#070b1e');
  gradient.addColorStop(0.55, '#0a1030');
  gradient.addColorStop(1, '#120a24');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  for (const nebula of world.nebulae) {
    const sx = nebula.x - camera.x;
    const sy = nebula.y - camera.y;
    if (sx < -nebula.radius || sx > width + nebula.radius || sy < -nebula.radius || sy > height + nebula.radius) continue;
    const nebulaGradient = ctx.createRadialGradient(sx, sy, 0, sx, sy, nebula.radius);
    nebulaGradient.addColorStop(0, nebula.colors[0]);
    nebulaGradient.addColorStop(1, nebula.colors[1]);
    ctx.fillStyle = nebulaGradient;
    ctx.beginPath();
    ctx.arc(sx, sy, nebula.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const layer of world.starLayers) {
    for (const star of layer.stars) {
      const sx = (star.x - camera.x * layer.depth) % WORLD.width;
      const sy = (star.y - camera.y * layer.depth) % WORLD.height;
      const wrappedX = sx < 0 ? sx + WORLD.width : sx;
      const wrappedY = sy < 0 ? sy + WORLD.height : sy;
      if (wrappedX > width || wrappedY > height) continue;
      const twinkle = 0.55 + 0.45 * Math.sin(time * 1.4 + star.twinkle);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = star.warm ? '#ffe6b8' : '#dfeaff';
      ctx.beginPath();
      ctx.arc(wrappedX, wrappedY, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function drawSites(ctx, world, camera, width, height, scanTarget, scanProgress) {
  for (const site of world.sites) {
    const sx = site.x - camera.x;
    const sy = site.y - camera.y;
    if (sx < -site.radius - 140 || sx > width + site.radius + 140 || sy < -site.radius - 140 || sy > height + site.radius + 140) continue;
    drawPlanet(ctx, site, sx, sy);
    drawSiteLabel(ctx, site, sx, sy, scanTarget === site, scanProgress);
  }
}

function drawPlanet(ctx, site, x, y) {
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(x, y, site.radius * 0.7, x, y, site.radius * 1.55);
  glow.addColorStop(0, site.glow + '55');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, site.radius * 1.55, 0, Math.PI * 2);
  ctx.fill();

  if (site.hasRing) drawPlanetRing(ctx, site, x, y);

  // Sphere: lit from the upper left, dark limb on the lower right.
  const sphere = ctx.createRadialGradient(x - site.radius * 0.35, y - site.radius * 0.4, site.radius * 0.1, x, y, site.radius);
  sphere.addColorStop(0, lighten(site.color, 0.55));
  sphere.addColorStop(0.55, site.color);
  sphere.addColorStop(1, shade(site.color, 0.45));
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(x, y, site.radius, 0, Math.PI * 2);
  ctx.fill();

  // Surface markings, seeded by the site's own stable angle.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, site.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  const marks = site.id.length + 3;
  for (let i = 0; i < marks; i++) {
    const angle = site.orbitAngle + (i * 2.4);
    const mx = x + Math.cos(angle) * site.radius * 0.55;
    const my = y + Math.sin(angle * 1.3) * site.radius * 0.5;
    ctx.beginPath();
    ctx.ellipse(mx, my, site.radius * 0.34, site.radius * 0.16, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.ellipse(x - site.radius * 0.3, y - site.radius * 0.42, site.radius * 0.5, site.radius * 0.22, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlanetRing(ctx, site, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(site.ringTilt);
  ctx.strokeStyle = site.id === 'shattered' ? 'rgba(220,210,190,0.55)' : 'rgba(255,200,120,0.5)';
  ctx.lineWidth = site.radius * 0.16;
  ctx.beginPath();
  ctx.ellipse(0, 0, site.radius * 1.7, site.radius * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawSiteLabel(ctx, site, x, y, isScanning, scanProgress) {
  const labelY = y - site.radius - 26;
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = site.discovered ? '#8dffc9' : '#e8ecff';
  ctx.fillText(site.discovered ? `✓ ${site.name}` : site.name, x, labelY);
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = site.discovered ? '#7fc9a4' : '#9aa7d8';
  ctx.fillText(site.discovered ? site.kind + ' — charted' : site.kind + ' — unscanned', x, labelY + 16);

  if (!site.discovered) {
    ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText('?', x, y - site.radius - 48);
  }

  if (isScanning && scanProgress > 0) {
    ctx.strokeStyle = 'rgba(141,255,201,0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, site.radius + 16, -Math.PI / 2, -Math.PI / 2 + scanProgress * Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#8dffc9';
    ctx.fillText(`SCANNING… ${Math.round(scanProgress * 100)}%`, x, y + site.radius + 30);
  }
}

export function drawAsteroids(ctx, world, camera, width, height) {
  ctx.fillStyle = '#8d8578';
  ctx.strokeStyle = '#5d564a';
  ctx.lineWidth = 2;
  for (const rock of world.asteroids) {
    const sx = rock.x - camera.x;
    const sy = rock.y - camera.y;
    if (sx < -60 || sx > width + 60 || sy < -60 || sy > height + 60) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rock.angle);
    ctx.beginPath();
    for (let i = 0; i < rock.vertices.length; i++) {
      const angle = (i / rock.vertices.length) * Math.PI * 2;
      const radius = rock.radius * rock.vertices[i];
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawFuelCaches(ctx, world, camera, width, height, time) {
  for (const cache of world.caches) {
    if (cache.taken) continue;
    const sx = cache.x - camera.x;
    const sy = cache.y - camera.y + Math.sin(time * 2 + cache.bob) * 5;
    if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#1d3a2a';
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 2;
    ctx.fillRect(-11, -11, 22, 22);
    ctx.strokeRect(-11, -11, 22, 22);
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('F', 0, 5);
    ctx.restore();
    ctx.font = '11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText('FUEL +30', sx, sy + 30);
  }
}

export function drawWaypoint(ctx, ship, waypoint, camera) {
  if (!waypoint) return;
  const wx = waypoint.x - camera.x;
  const wy = waypoint.y - camera.y;
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;
  ctx.save();
  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = 'rgba(141,255,201,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(wx, wy);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#8dffc9';
  ctx.beginPath();
  ctx.arc(wx, wy, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(wx - 16, wy);
  ctx.lineTo(wx + 16, wy);
  ctx.moveTo(wx, wy - 16);
  ctx.lineTo(wx, wy + 16);
  ctx.stroke();
  ctx.restore();
}

export function drawParticles(ctx, particles, camera) {
  for (const particle of particles) {
    const sx = particle.x - camera.x;
    const sy = particle.y - camera.y;
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(sx, sy, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawShip(ctx, ship, camera, thrusting, time) {
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);

  if (thrusting) {
    const flicker = 22 + Math.sin(time * 40) * 7;
    const flame = ctx.createLinearGradient(-14, 0, -14 - flicker, 0);
    flame.addColorStop(0, 'rgba(255,220,120,0.95)');
    flame.addColorStop(0.5, 'rgba(255,140,60,0.8)');
    flame.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-14 - flicker, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
  }

  // Hull: a swept dart with twin wings and a glowing cockpit.
  ctx.fillStyle = '#dfe6f2';
  ctx.strokeStyle = '#5f6f8f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-10, -13);
  ctx.lineTo(-6, -5);
  ctx.lineTo(-14, -14);
  ctx.lineTo(-16, -4);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-16, 4);
  ctx.lineTo(-14, 14);
  ctx.lineTo(-6, 5);
  ctx.lineTo(-10, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#59d8ff';
  ctx.beginPath();
  ctx.arc(6, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Soft engine glow under the ship while it moves.
  if (thrusting) {
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.arc(sx, sy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawMinimap(miniCtx, world, ship, width, height) {
  miniCtx.fillStyle = 'rgba(6, 10, 28, 0.85)';
  miniCtx.fillRect(0, 0, width, height);
  miniCtx.strokeStyle = 'rgba(140, 160, 220, 0.4)';
  miniCtx.strokeRect(0.5, 0.5, width - 1, height - 1);
  const scaleX = width / WORLD.width;
  const scaleY = height / WORLD.height;
  for (const site of world.sites) {
    miniCtx.fillStyle = site.discovered ? '#8dffc9' : site.color;
    miniCtx.beginPath();
    miniCtx.arc(site.x * scaleX, site.y * scaleY, site.discovered ? 4 : 5, 0, Math.PI * 2);
    miniCtx.fill();
    if (!site.discovered) {
      miniCtx.strokeStyle = '#ffd76a';
      miniCtx.beginPath();
      miniCtx.arc(site.x * scaleX, site.y * scaleY, 8, 0, Math.PI * 2);
      miniCtx.stroke();
    }
  }
  miniCtx.fillStyle = '#ffffff';
  miniCtx.save();
  miniCtx.translate(ship.x * scaleX, ship.y * scaleY);
  miniCtx.rotate(ship.angle);
  miniCtx.beginPath();
  miniCtx.moveTo(6, 0);
  miniCtx.lineTo(-4, -4);
  miniCtx.lineTo(-4, 4);
  miniCtx.closePath();
  miniCtx.fill();
  miniCtx.restore();
}

export function drawDiscoveryBanner(ctx, banner, width) {
  if (!banner) return;
  const boxWidth = Math.min(560, width - 80);
  const x = (width - boxWidth) / 2;
  const y = 76;
  ctx.save();
  ctx.globalAlpha = Math.min(1, banner.alpha);
  ctx.fillStyle = 'rgba(8, 20, 14, 0.92)';
  ctx.strokeStyle = '#8dffc9';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, boxWidth, 74, 10);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8dffc9';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('★ NEW DISCOVERY ★', width / 2, y + 26);
  ctx.fillStyle = '#f2f6ff';
  ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(banner.title, width / 2, y + 52);
  ctx.restore();
}

export function drawTitleScreen(ctx, width, height, time) {
  ctx.fillStyle = 'rgba(4, 7, 20, 0.72)';
  ctx.fillRect(0, 0, width, height);
  const centerX = width / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8dffc9';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('T H E   C A R T O G R A P H E R S ’   G U I L D   P R E S E N T S', centerX, height * 0.2);
  ctx.fillStyle = '#f2f6ff';
  ctx.font = 'bold 54px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('STARLIGHT', centerX, height * 0.32);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 54px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('CARTOGRAPHER', centerX, height * 0.32 + 58);
  ctx.fillStyle = '#c7d2f2';
  ctx.font = '17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Chart all 8 sites of the Kestrel Reach before the mission clock runs out.', centerX, height * 0.32 + 100);
  ctx.fillText('Scan planets up close, mine their ore, and mind your fuel — home is far away.', centerX, height * 0.32 + 126);

  const buttonY = height * 0.58;
  const pulse = 0.75 + 0.25 * Math.sin(time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#8dffc9';
  roundRect(ctx, centerX - 150, buttonY, 300, 52, 10);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#06281a';
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('▶  LAUNCH EXPEDITION', centerX, buttonY + 33);

  ctx.fillStyle = '#9aa7d8';
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('W / ↑ thrust      A D / ← → steer      S brake      SHIFT boost', centerX, buttonY + 92);
  ctx.fillText('E scan a site up close      R refuel at Virelle Prime      Click a planet to set a waypoint', centerX, buttonY + 116);
  ctx.fillText('Mouse: click anywhere to fly there.  M mute.  P pause.', centerX, buttonY + 140);
}

export function drawEndScreen(ctx, state, width, height) {
  const won = state.phase === 'won';
  ctx.fillStyle = 'rgba(4, 7, 20, 0.78)';
  ctx.fillRect(0, 0, width, height);
  const centerX = width / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#8dffc9' : '#ffb347';
  ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(won ? 'THE REACH IS CHARTED!' : state.phase === 'lost' ? 'EXPEDITION LOST' : 'MISSION CLOCK EXPIRED', centerX, height * 0.26);
  ctx.fillStyle = '#c7d2f2';
  ctx.font = '17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    won ? 'Every site of the Kestrel Reach now bears your name in the Guild atlas.'
      : state.phase === 'lost' ? state.endReason
      : 'The Guild recalls the Wayfinder. Your charts are still worth a fortune.',
    centerX, height * 0.26 + 34,
  );

  const rows = [
    ['Sites charted', `${state.discoveredCount} / 8`],
    ['Ore mined', `${state.ore} units`],
    ['Survey data', `${state.data} readings`],
    ['Time remaining', formatClock(state.timeLeft)],
    ['FINAL SCORE', `${state.score}`],
  ];
  ctx.font = '18px "Segoe UI", system-ui, sans-serif';
  let y = height * 0.42;
  for (const [label, value] of rows) {
    ctx.fillStyle = '#9aa7d8';
    ctx.textAlign = 'right';
    ctx.fillText(label, centerX - 20, y);
    ctx.fillStyle = label === 'FINAL SCORE' ? '#ffd76a' : '#f2f6ff';
    ctx.font = label === 'FINAL SCORE' ? 'bold 24px "Segoe UI", system-ui, sans-serif' : 'bold 18px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(value, centerX + 20, y);
    ctx.font = '18px "Segoe UI", system-ui, sans-serif';
    y += 40;
  }

  ctx.fillStyle = '#8dffc9';
  ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press ENTER to fly again', centerX, y + 30);
}

export function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

export function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function lighten(hex, amount) {
  return mix(hex, '#ffffff', amount);
}

function shade(hex, amount) {
  return mix(hex, '#000000', 1 - amount);
}

function mix(hex, other, amount) {
  const parse = (value) => parseInt(value.slice(1), 16);
  const a = parse(hex);
  const b = parse(other);
  const channel = (shift) => {
    const av = (a >> shift) & 0xff;
    const bv = (b >> shift) & 0xff;
    return Math.round(av + (bv - av) * amount);
  };
  const red = channel(16);
  const green = channel(8);
  const blue = channel(0);
  return `rgb(${red},${green},${blue})`;
}
