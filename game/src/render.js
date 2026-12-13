// Painting the bay: a sky that turns through dawn, midday, last light and night over four
// different shores, layered water with the sun's road on it, the fisher and a rod that bends
// with the line's tension, bobber and line, fish drawn to their species — sail, ray, eel, glow
// and all — and the spray and ripples the fight throws up.

import { VIEW, phaseAt } from './config.js';
import { hash01 } from './random.js';
import { FISHER, WATER_Y, hourOf, landingAt, moodOf, rodTip, spotOf, sweetPower, tensionCeiling } from './world.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a); const cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(lerp(v, cb[i], t))).join(',')})`;
}

/** Palette for this minute: moods cross-fade over the half hour before each change. */
function palette(world) {
  const spot = spotOf(world);
  const hour = hourOf(world);
  const mood = moodOf(world);
  const order = ['dawn', 'day', 'dusk', 'night'];
  const starts = { dawn: 6, day: 10, dusk: 17, night: 20 };
  const idx = order.indexOf(mood);
  const next = order[(idx + 1) % order.length];
  const nextStart = next === 'dawn' ? 22 : starts[next];
  const fade = clamp((hour - (nextStart - 0.6)) / 0.6, 0, 1);
  const sky = spot.sky[mood].map((c, i) => mix(c, spot.sky[next][i], fade));
  const water = spot.water[mood].map((c, i) => mix(c, spot.water[next][i], fade));
  return { sky, water, mood, hour };
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundedRect };

/**
 * One fish, drawn to its species: body shape, pattern, fins, eye, and a tail that beats with
 * `beat`. `size` is body length in pixels; `flip` faces it left. Glow species carry their lamp.
 */
export function drawFish(ctx, species, x, y, size, { flip = false, angle = 0, beat = 0, alpha = 1, silhouette = false } = {}) {
  const [back, belly, fin] = silhouette ? ['#0d2438', '#0d2438', '#0d2438'] : species.colours;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip ? -1 : 1, 1);
  ctx.globalAlpha = alpha;
  const L = size;
  const tailSwing = Math.sin(beat) * L * 0.09;

  if (species.pattern === 'glow' && !silhouette) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, L * 0.85);
    glow.addColorStop(0, 'rgba(150,200,255,0.5)');
    glow.addColorStop(1, 'rgba(150,200,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, L * 0.85, 0, Math.PI * 2); ctx.fill();
  }

  // Tail first, behind the body.
  ctx.fillStyle = fin;
  ctx.beginPath();
  if (species.shape === 'ray') {
    ctx.moveTo(-L * 0.32, 0);
    ctx.quadraticCurveTo(-L * 0.85, tailSwing * 1.6, -L * 1.05, tailSwing * 2.2);
    ctx.lineWidth = Math.max(2, L * 0.035);
    ctx.strokeStyle = fin;
    ctx.stroke();
  } else {
    ctx.moveTo(-L * 0.38, 0);
    ctx.lineTo(-L * 0.62, -L * 0.24 + tailSwing);
    ctx.lineTo(-L * 0.56, tailSwing * 0.6);
    ctx.lineTo(-L * 0.62, L * 0.24 + tailSwing);
    ctx.closePath();
    ctx.fill();
  }

  // Body by shape.
  const body = ctx.createLinearGradient(0, -L * 0.3, 0, L * 0.3);
  body.addColorStop(0, back);
  body.addColorStop(0.62, back);
  body.addColorStop(1, belly);
  ctx.fillStyle = body;
  ctx.beginPath();
  if (species.shape === 'round') {
    ctx.ellipse(0, 0, L * 0.46, L * 0.31, 0, 0, Math.PI * 2);
  } else if (species.shape === 'eel') {
    const wave = Math.sin(beat * 0.9) * L * 0.1;
    ctx.moveTo(L * 0.5, 0);
    ctx.quadraticCurveTo(L * 0.1, -L * 0.16 + wave, -L * 0.42, wave);
    ctx.quadraticCurveTo(L * 0.1, L * 0.16 + wave, L * 0.5, 0);
  } else if (species.shape === 'ray') {
    const flap = Math.sin(beat * 0.7) * L * 0.12;
    ctx.moveTo(L * 0.48, 0);
    ctx.quadraticCurveTo(L * 0.05, -L * 0.52 - flap, -L * 0.4, -L * 0.1);
    ctx.quadraticCurveTo(-L * 0.2, L * 0.22, L * 0.1, L * 0.3 + flap * 0.4);
    ctx.quadraticCurveTo(L * 0.34, L * 0.16, L * 0.48, 0);
  } else if (species.shape === 'long') {
    ctx.moveTo(L * 0.52, 0);
    ctx.quadraticCurveTo(L * 0.1, -L * 0.17, -L * 0.44, -L * 0.05);
    ctx.quadraticCurveTo(-L * 0.44, L * 0.08, L * 0.1, L * 0.17);
    ctx.quadraticCurveTo(L * 0.4, L * 0.1, L * 0.52, 0);
  } else { // slim and sail share a torpedo
    ctx.moveTo(L * 0.52, 0);
    ctx.quadraticCurveTo(L * 0.12, -L * 0.24, -L * 0.44, -L * 0.06);
    ctx.quadraticCurveTo(-L * 0.44, L * 0.08, L * 0.12, L * 0.24);
    ctx.quadraticCurveTo(L * 0.42, L * 0.12, L * 0.52, 0);
  }
  ctx.closePath();
  ctx.fill();

  // Sailfish and the Bay Mother raise a sail.
  if (species.shape === 'sail') {
    ctx.fillStyle = fin;
    ctx.globalAlpha = alpha * 0.92;
    ctx.beginPath();
    ctx.moveTo(L * 0.28, -L * 0.16);
    ctx.quadraticCurveTo(-L * 0.05, -L * 0.78, -L * 0.42, -L * 0.12);
    ctx.quadraticCurveTo(-L * 0.05, -L * 0.26, L * 0.28, -L * 0.16);
    ctx.fill();
    ctx.globalAlpha = alpha;
    // The bill.
    ctx.strokeStyle = fin;
    ctx.lineWidth = Math.max(2, L * 0.03);
    ctx.beginPath(); ctx.moveTo(L * 0.5, -L * 0.02); ctx.lineTo(L * 0.78, -L * 0.06); ctx.stroke();
  }

  // Patterns, clipped to a rough body ellipse.
  if (!silhouette && species.pattern !== 'plain') {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, L * 0.46, L * 0.27, 0, 0, Math.PI * 2);
    ctx.clip();
    if (species.pattern === 'stripes') {
      ctx.fillStyle = fin;
      ctx.globalAlpha = alpha * 0.55;
      for (let i = 0; i < 5; i += 1) {
        const sx = L * (0.3 - i * 0.17);
        ctx.beginPath();
        ctx.moveTo(sx, -L * 0.3);
        ctx.quadraticCurveTo(sx - L * 0.07, 0, sx, L * 0.3);
        ctx.lineTo(sx - L * 0.07, L * 0.3);
        ctx.quadraticCurveTo(sx - L * 0.14, 0, sx - L * 0.07, -L * 0.3);
        ctx.fill();
      }
    } else if (species.pattern === 'spots') {
      ctx.fillStyle = belly;
      ctx.globalAlpha = alpha * 0.5;
      for (let i = 0; i < 14; i += 1) {
        const sx = (hash01(i * 7 + L) - 0.5) * L * 0.8;
        const sy = (hash01(i * 13 + 3) - 0.5) * L * 0.42;
        ctx.beginPath(); ctx.arc(sx, sy, L * (0.018 + hash01(i) * 0.022), 0, Math.PI * 2); ctx.fill();
      }
    } else if (species.pattern === 'glow') {
      ctx.fillStyle = '#dff2ff';
      for (let i = 0; i < 6; i += 1) {
        const sx = L * (0.32 - i * 0.14);
        ctx.beginPath(); ctx.arc(sx, Math.sin(i * 1.7) * L * 0.08, L * 0.035, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
    ctx.globalAlpha = alpha;
  }

  // Pectoral fin, gill, eye, mouth.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(L * 0.12, L * 0.08);
  ctx.quadraticCurveTo(-L * 0.05, L * 0.34 + tailSwing * 0.4, -L * 0.16, L * 0.3);
  ctx.quadraticCurveTo(-L * 0.02, L * 0.1, L * 0.12, L * 0.08);
  ctx.fill();
  if (!silhouette) {
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = Math.max(1.4, L * 0.018);
    ctx.beginPath();
    ctx.arc(L * 0.3, 0, L * 0.17, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#10202e';
    ctx.beginPath(); ctx.arc(L * 0.36, -L * 0.07, Math.max(2, L * 0.04), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(L * 0.375, -L * 0.085, Math.max(0.8, L * 0.015), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.arc(L * 0.47, L * 0.03, L * 0.06, 0.4, 2.2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSky(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.sky[2]);
  grad.addColorStop(0.55, pal.sky[1]);
  grad.addColorStop(1, pal.sky[0]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, WATER_Y);

  const hour = pal.hour;
  const sunT = clamp((hour - 6) / 14, 0, 1); // 06:00 east to 20:00 west
  const sunX = lerp(190, 1110, sunT);
  const sunY = WATER_Y - 40 - Math.sin(sunT * Math.PI) * 300;
  const night = pal.mood === 'night';

  if (night || hour > 19) {
    const starAlpha = night ? 1 : clamp((hour - 19), 0, 1);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 130; i += 1) {
      const sx = hash01(i * 3 + 1) * VIEW.width;
      const sy = hash01(i * 7 + 2) * (WATER_Y - 90);
      ctx.globalAlpha = starAlpha * (0.35 + hash01(i) * 0.65) * (0.7 + 0.3 * Math.sin(world.time * 2 + i));
      ctx.beginPath(); ctx.arc(sx, sy, hash01(i * 11) * 1.7 + 0.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // The moon, with its bite taken out.
    const moonX = 1055; const moonY = 96;
    const halo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 90);
    halo.addColorStop(0, 'rgba(220,232,255,0.4)');
    halo.addColorStop(1, 'rgba(220,232,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(moonX, moonY, 90, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#eef3ff';
    ctx.beginPath(); ctx.arc(moonX, moonY, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.sky[2];
    ctx.beginPath(); ctx.arc(moonX + 13, moonY - 7, 23, 0, Math.PI * 2); ctx.fill();
  }
  if (!night) {
    const warm = pal.mood === 'day' ? '#fff6d8' : '#ffd36b';
    const halo = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 170);
    halo.addColorStop(0, 'rgba(255,214,120,0.75)');
    halo.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(sunX, sunY, 170, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = warm;
    ctx.beginPath(); ctx.arc(sunX, sunY, pal.mood === 'day' ? 30 : 40, 0, Math.PI * 2); ctx.fill();
  }

  // Clouds drift; gulls are two strokes and a hope.
  ctx.fillStyle = night ? 'rgba(30,42,78,0.7)' : pal.mood === 'dusk' ? 'rgba(255,205,180,0.55)' : 'rgba(255,255,255,0.6)';
  for (let i = 0; i < 7; i += 1) {
    const cx = ((hash01(i * 17) * 1500 + world.time * (4 + i)) % 1500) - 110;
    const cy = 52 + hash01(i * 23) * 150;
    const s = 0.7 + hash01(i * 29) * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 58 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 36 * s, cy + 7 * s, 38 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 40 * s, cy + 6 * s, 42 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 12 * s, cy - 10 * s, 34 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 22 * s, cy - 8 * s, 28 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!night) {
    ctx.strokeStyle = 'rgba(40,50,70,0.75)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 5; i += 1) {
      const gx = ((hash01(i * 31) * 1400 + world.time * (16 + i * 3)) % 1400) - 60;
      const gy = 90 + hash01(i * 37) * 130 + Math.sin(world.time * 1.7 + i * 2) * 7;
      const flap = Math.sin(world.time * 7 + i * 1.9) * 6;
      ctx.beginPath();
      ctx.moveTo(gx - 13, gy - flap);
      ctx.quadraticCurveTo(gx - 4, gy + 3, gx, gy);
      ctx.quadraticCurveTo(gx + 4, gy + 3, gx + 13, gy - flap);
      ctx.stroke();
    }
  }
  return { sunX, sunY, night };
}

function drawShore(ctx, world, pal) {
  const spot = spotOf(world);
  const dark = pal.mood === 'night' ? '#0b1626' : pal.mood === 'dusk' ? '#3a2c4a' : '#2e5a6b';
  const darker = pal.mood === 'night' ? '#060d18' : pal.mood === 'dusk' ? '#2a1f3a' : '#1f4456';

  // Far headland, always.
  ctx.fillStyle = dark;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= VIEW.width; x += 80) {
    ctx.lineTo(x, WATER_Y - 34 - Math.sin(x * 0.004 + 2) * 46 - hash01(x) * 22);
  }
  ctx.lineTo(VIEW.width, WATER_Y);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;

  if (spot.shore === 'mangrove') {
    // A wall of roots and canopy on the left, channels opening right.
    ctx.fillStyle = darker;
    for (let i = 0; i < 9; i += 1) {
      const tx = 30 + i * 44 + hash01(i * 3) * 18;
      ctx.beginPath();
      ctx.ellipse(tx, WATER_Y - 128 - hash01(i) * 40, 58, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = darker;
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(tx, WATER_Y - 96); ctx.lineTo(tx - 4, WATER_Y + 26); ctx.stroke();
      ctx.lineWidth = 4;
      for (let r = -1; r <= 1; r += 1) {
        ctx.beginPath();
        ctx.moveTo(tx, WATER_Y - 30);
        ctx.quadraticCurveTo(tx + r * 26, WATER_Y + 8, tx + r * 40, WATER_Y + 44);
        ctx.stroke();
      }
    }
  } else if (spot.shore === 'reef') {
    // Ember rocks shouldering out of the water, warm even at noon.
    for (let i = 0; i < 6; i += 1) {
      const rx = 560 + i * 128 + hash01(i * 7) * 40;
      const rh = 26 + hash01(i * 11) * 54;
      ctx.fillStyle = pal.mood === 'night' ? '#14102a' : '#6b3a3a';
      ctx.beginPath();
      ctx.moveTo(rx - 62, WATER_Y + 8);
      ctx.lineTo(rx - 26, WATER_Y - rh);
      ctx.lineTo(rx + 8, WATER_Y - rh - 16);
      ctx.lineTo(rx + 48, WATER_Y - rh * 0.4);
      ctx.lineTo(rx + 66, WATER_Y + 8);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,150,90,0.35)';
      ctx.beginPath();
      ctx.moveTo(rx - 26, WATER_Y - rh);
      ctx.lineTo(rx + 8, WATER_Y - rh - 16);
      ctx.lineTo(rx + 20, WATER_Y - rh * 0.55);
      ctx.lineTo(rx - 8, WATER_Y - rh * 0.5);
      ctx.closePath(); ctx.fill();
    }
  } else if (spot.shore === 'lagoon') {
    // Pale standing stones and still mist.
    for (let i = 0; i < 5; i += 1) {
      const sx = 640 + i * 132;
      const sh = 60 + hash01(i * 13) * 80;
      ctx.fillStyle = pal.mood === 'night' ? '#101736' : '#5a6b96';
      roundedRect(ctx, sx, WATER_Y - sh, 30, sh + 10, 9);
      ctx.fill();
      ctx.fillStyle = 'rgba(190,220,255,0.5)';
      ctx.beginPath(); ctx.arc(sx + 15, WATER_Y - sh + 18, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(220,232,255,0.16)';
    for (let i = 0; i < 4; i += 1) {
      const mx = ((hash01(i * 41) * 1400 + world.time * 7) % 1400) - 60;
      ctx.beginPath(); ctx.ellipse(mx, WATER_Y - 14 - i * 13, 190, 13, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // The jetty the fisher stands on, whichever shore it is nailed to.
  const deckY = FISHER.deckY;
  ctx.fillStyle = pal.mood === 'night' ? '#1c2436' : '#7a5636';
  ctx.fillRect(-10, deckY, 430, 15);
  ctx.fillStyle = pal.mood === 'night' ? '#141b2a' : '#5f4128';
  for (let x = 0; x < 420; x += 42) ctx.fillRect(x, deckY, 3, 15);
  ctx.fillRect(-10, deckY + 15, 430, 6);
  for (const px of [36, 168, 300, 398]) {
    ctx.fillStyle = pal.mood === 'night' ? '#11182a' : '#4e3520';
    ctx.fillRect(px, deckY + 12, 15, 118);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(px, WATER_Y + 2, 15, 4);
  }
  // Bucket, crate, coiled rope, and the pier lantern that earns its keep after dark.
  ctx.fillStyle = '#8a94a6';
  ctx.beginPath();
  ctx.moveTo(96, deckY - 26); ctx.lineTo(128, deckY - 26); ctx.lineTo(123, deckY); ctx.lineTo(101, deckY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8723d';
  ctx.fillRect(322, deckY - 34, 52, 34);
  ctx.strokeStyle = '#7a4f24'; ctx.lineWidth = 3;
  ctx.strokeRect(322, deckY - 34, 52, 34);
  ctx.beginPath(); ctx.moveTo(322, deckY - 17); ctx.lineTo(374, deckY - 17); ctx.stroke();
  ctx.strokeStyle = '#c9b18a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(288, deckY - 4, 24, 7, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(288, deckY - 9, 17, 5, 0, 0, Math.PI * 2); ctx.stroke();

  const lanternLevel = world.gear.lantern;
  const lx = 392; const ly = deckY - 92;
  ctx.strokeStyle = darker; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(lx, deckY); ctx.lineTo(lx, ly - 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx, ly - 14); ctx.quadraticCurveTo(lx - 26, ly - 22, lx - 34, ly - 4); ctx.stroke();
  const lit = pal.mood === 'night' || pal.mood === 'dusk';
  if (lit) {
    const radius = 90 + lanternLevel * 55;
    const glow = ctx.createRadialGradient(lx - 34, ly + 8, 4, lx - 34, ly + 8, radius);
    glow.addColorStop(0, 'rgba(255,196,100,0.55)');
    glow.addColorStop(1, 'rgba(255,196,100,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx - 34, ly + 8, radius, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#2c3444';
  roundedRect(ctx, lx - 46, ly - 6, 24, 30, 5); ctx.fill();
  ctx.fillStyle = lit ? '#ffd36b' : '#9fb4c4';
  roundedRect(ctx, lx - 42, ly - 1, 16, 20, 3); ctx.fill();
}

function drawWater(ctx, world, pal, sun) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, VIEW.height);
  grad.addColorStop(0, pal.water[0]);
  grad.addColorStop(1, pal.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, VIEW.width, VIEW.height - WATER_Y);

  // The sun's road (or the moon's) shimmering toward the jetty.
  const roadX = sun.night ? 1055 : sun.sunX;
  ctx.fillStyle = sun.night ? 'rgba(200,220,255,0.30)' : 'rgba(255,205,120,0.38)';
  for (let i = 0; i < 46; i += 1) {
    const y = WATER_Y + 8 + i * 5.6;
    const spread = 14 + i * 3.4;
    const wobble = Math.sin(world.time * 2.2 + i * 1.7) * 12;
    const w = spread * (0.35 + hash01(i * 3 + Math.floor(world.time * 2)) * 0.8);
    ctx.globalAlpha = 0.5 - i * 0.008;
    ctx.beginPath();
    ctx.ellipse(roadX + wobble, y, w, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Wavelets: three depths of short strokes, faster near the top.
  for (let layer = 0; layer < 3; layer += 1) {
    ctx.strokeStyle = `rgba(255,255,255,${0.24 - layer * 0.05})`;
    ctx.lineWidth = 2 - layer * 0.4;
    for (let i = 0; i < 34; i += 1) {
      const seed = i * 13 + layer * 101;
      const x = ((hash01(seed) * 1400 + world.time * (14 + layer * 9)) % 1400) - 60;
      const y = WATER_Y + 14 + layer * 74 + hash01(seed + 1) * 58;
      const len = 22 + hash01(seed + 2) * 46;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + len / 2, y - 3.4, x + len, y);
      ctx.stroke();
    }
  }

  // Reeds and lily pads near the shore.
  const spot = spotOf(world);
  if (spot.shore === 'mangrove' || spot.shore === 'pier') {
    ctx.strokeStyle = pal.mood === 'night' ? '#12261c' : '#2e6b46';
    ctx.lineWidth = 3.4;
    for (let i = 0; i < 16; i += 1) {
      const rx = 428 + i * 15 + hash01(i * 7) * 9;
      const sway = Math.sin(world.time * 1.6 + i) * 4;
      ctx.beginPath();
      ctx.moveTo(rx, WATER_Y + 34);
      ctx.quadraticCurveTo(rx + sway, WATER_Y - 8, rx + sway * 1.8, WATER_Y - 34 - hash01(i) * 26);
      ctx.stroke();
    }
  }
  if (spot.shore === 'lagoon') {
    for (let i = 0; i < 9; i += 1) {
      const px = 470 + hash01(i * 19) * 740;
      const py = WATER_Y + 44 + hash01(i * 23) * 170;
      ctx.fillStyle = pal.mood === 'night' ? '#173a30' : '#2e7d5c';
      ctx.beginPath(); ctx.ellipse(px, py, 27, 9, 0, 0.3, Math.PI * 2 - 0.3); ctx.fill();
      if (i % 3 === 0) {
        ctx.fillStyle = '#ffb8d9';
        ctx.beginPath(); ctx.arc(px + 8, py - 6, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd36b';
        ctx.beginPath(); ctx.arc(px + 8, py - 6, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // Ambient fish shadows cruising under the surface; glow species show their lamps at night.
  for (const shadow of world.shadows) {
    const glow = shadow.species.pattern === 'glow' && pal.mood === 'night';
    drawFish(ctx, shadow.species, shadow.x, shadow.y + Math.sin(world.time * 1.8 + shadow.phase) * 5,
      shadow.size, {
        flip: shadow.dir < 0, beat: world.time * 6 + shadow.phase,
        alpha: glow ? 0.85 : 0.34, silhouette: !glow,
      });
  }
}

function drawFisher(ctx, world) {
  const { x, deckY, handX, handY } = FISHER;
  const tip = rodTip(world);
  const fighting = world.phase === 'fight';
  const leanBack = fighting ? clamp((world.fight.tension / tensionCeiling(world)) * 13, 0, 14)
    : world.phase === 'charge' ? world.power * 0.09 : 0;
  const bob = Math.sin(world.time * 2) * 1.6;

  // Legs and boots.
  ctx.strokeStyle = '#31435e';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, deckY - 58 + bob); ctx.lineTo(x - 14, deckY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, deckY - 58 + bob); ctx.lineTo(x + 26, deckY - 4); ctx.stroke();
  ctx.fillStyle = '#22303f';
  roundedRect(ctx, x - 26, deckY - 9, 26, 9, 4); ctx.fill();
  roundedRect(ctx, x + 16, deckY - 9, 28, 9, 4); ctx.fill();

  // Coat, scarf, head, hat.
  const shoulderX = x + 2 - leanBack;
  const shoulderY = deckY - 116 + bob;
  ctx.fillStyle = '#c4503d';
  ctx.beginPath();
  ctx.moveTo(shoulderX - 17, shoulderY);
  ctx.quadraticCurveTo(shoulderX + 20, shoulderY - 4, shoulderX + 19, shoulderY + 34);
  ctx.lineTo(shoulderX + 14, deckY - 52 + bob);
  ctx.lineTo(shoulderX - 15, deckY - 52 + bob);
  ctx.quadraticCurveTo(shoulderX - 20, shoulderY + 30, shoulderX - 17, shoulderY);
  ctx.fill();
  ctx.fillStyle = '#ffd36b';
  ctx.beginPath();
  ctx.moveTo(shoulderX - 12, shoulderY + 2);
  ctx.lineTo(shoulderX + 14, shoulderY + 2);
  ctx.lineTo(shoulderX + 2, shoulderY + 22);
  ctx.closePath(); ctx.fill();
  const scarfWave = Math.sin(world.time * 3.4) * 5;
  ctx.strokeStyle = '#ffd36b';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 8, shoulderY + 8);
  ctx.quadraticCurveTo(shoulderX - 34, shoulderY + 16 + scarfWave, shoulderX - 48, shoulderY + 34 + scarfWave * 1.6);
  ctx.stroke();

  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(shoulderX + 3, shoulderY - 20, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3a24';
  ctx.beginPath(); ctx.arc(shoulderX - 3, shoulderY - 13, 12, 0.4, 2.6); ctx.fill(); // beard
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(shoulderX + 10, shoulderY - 22, 3.4, 0, Math.PI * 2); ctx.fill(); // nose
  ctx.fillStyle = '#22303f';
  ctx.beginPath(); ctx.arc(shoulderX + 8, shoulderY - 26, 2.2, 0, Math.PI * 2); ctx.fill(); // eye
  ctx.fillStyle = '#e8c46b';
  ctx.beginPath(); ctx.ellipse(shoulderX + 2, shoulderY - 34, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(shoulderX + 1, shoulderY - 40, 16, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c4503d';
  ctx.fillRect(shoulderX - 15, shoulderY - 38, 32, 5);

  // Arms to the rod handle; the rod itself bends to the tip.
  const gripX = handX - leanBack;
  const gripY = handY + bob;
  ctx.strokeStyle = '#a83e2e';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(shoulderX + 12, shoulderY + 12); ctx.quadraticCurveTo(gripX - 26, gripY - 8, gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shoulderX + 6, shoulderY + 20); ctx.quadraticCurveTo(gripX - 30, gripY + 16, gripX - 14, gripY + 12); ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(gripX, gripY, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX - 14, gripY + 12, 6.4, 0, Math.PI * 2); ctx.fill();

  const rodColours = ['#8a6b3d', '#7a5636', '#3a6b8a', '#26263a', '#51356e'];
  ctx.strokeStyle = rodColours[world.gear.rod];
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.moveTo(gripX - 30, gripY + 24);
  ctx.quadraticCurveTo(gripX + 62, gripY - 66, tip.x, tip.y);
  ctx.stroke();
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(gripX + 62, gripY - 66);
  ctx.quadraticCurveTo(tip.x - 22, tip.y + 16, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9d4de';
  ctx.beginPath(); ctx.arc(gripX + 4, gripY + 15, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a6b7a';
  ctx.beginPath(); ctx.arc(gripX + 4, gripY + 15, 4.4, 0, Math.PI * 2); ctx.fill();
  if (fighting && world.rng) {
    const spin = world.time * (world.fight.state === 'run' ? -14 : 9);
    ctx.strokeStyle = '#5a6b7a'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(gripX + 4, gripY + 15);
    ctx.lineTo(gripX + 4 + Math.cos(spin) * 13, gripY + 15 + Math.sin(spin) * 13);
    ctx.stroke();
  }
  return tip;
}

function drawLineAndBobber(ctx, world, tip) {
  const phase = world.phase;
  let end = null;
  if (phase === 'flight' || phase === 'wait' || phase === 'bite') {
    end = { x: world.bobber.x, y: (phase === 'flight' ? world.bobber.y : WATER_Y + world.bobber.dip) };
  } else if (phase === 'fight' && world.fight) {
    const f = world.fight;
    end = { x: f.x + f.species.kg * 2, y: f.y - 8 };
  } else if (phase === 'caught' && world.caught) {
    end = { x: FISHER.x + 150, y: WATER_Y - 66 };
  }
  if (!end) return;

  const tension = phase === 'fight' && world.fight ? world.fight.tension / tensionCeiling(world) : 0.25;
  const sag = phase === 'fight' ? (1 - clamp(tension, 0, 1)) * 46 : 34;
  for (const [style, width] of [['rgba(20,30,50,0.45)', 3.6], [tension > 0.85 ? 'rgba(255,170,140,0.98)' : 'rgba(245,250,255,0.95)', tension > 0.85 ? 2.4 : 1.9]]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
    ctx.stroke();
  }

  if (phase === 'flight' || phase === 'wait' || phase === 'bite') {
    const b = world.bobber;
    const by = phase === 'flight' ? b.y : WATER_Y + b.dip;
    ctx.fillStyle = '#e94f3d';
    ctx.beginPath(); ctx.arc(b.x, by - 5, 8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(b.x, by - 5, 8, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = '#22303f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(b.x, by - 13); ctx.lineTo(b.x, by - 22); ctx.stroke();
    ctx.fillStyle = '#ffd36b';
    ctx.beginPath(); ctx.arc(b.x, by - 24, 3.4, 0, Math.PI * 2); ctx.fill();
    if (phase !== 'flight') {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(b.x, WATER_Y + 5, 20 + Math.sin(world.time * 3) * 4, 5, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

function drawFightFish(ctx, world) {
  const f = world.fight;
  if (!f) return;
  const size = clamp(64 + f.kg * 9, 70, 230);
  const leaping = f.leap > 0;
  const angle = leaping ? Math.sin((1 - f.leap) * Math.PI * 2) * -0.5 : Math.sin(world.time * 2.4) * 0.08;
  drawFish(ctx, f.species, f.x, f.y, size, {
    flip: true, angle, beat: world.time * (f.state === 'run' ? 17 : 9),
  });
  if (!leaping) {
    // The wake and the boil where it pulls.
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(f.x + 30 + i * 26, WATER_Y + 6, 26 + i * 15 + Math.sin(world.time * 5 + i) * 5, 6 + i * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawWaitShadow(ctx, world) {
  if ((world.phase !== 'wait' && world.phase !== 'bite') || !world.wait) return;
  const w = world.wait;
  const size = clamp(52 + w.species.kg[1] * 8, 56, 150);
  const flip = w.shadowX > world.bobber.landX;
  drawFish(ctx, w.species, w.shadowX, WATER_Y + 44 + Math.sin(world.time * 2) * 5, size, {
    flip, beat: world.time * 7, alpha: world.phase === 'bite' ? 0.9 : 0.5,
    silhouette: w.species.pattern !== 'glow',
  });
}

function drawAim(ctx, world, tip) {
  if (world.screen !== 'play' || (world.phase !== 'aim' && world.phase !== 'charge')) return;
  const sweet = sweetPower(world);
  const predicted = landingAt(world, world.phase === 'charge' ? world.power : sweet);
  // Target ring on the water, named by zone in the HUD hint.
  ctx.strokeStyle = 'rgba(255,211,107,0.95)';
  ctx.lineWidth = 2.6;
  const pulse = 1 + Math.sin(world.time * 4) * 0.08;
  ctx.beginPath(); ctx.ellipse(world.aimX, WATER_Y + 8, 34 * pulse, 10 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(world.aimX, WATER_Y + 8, 15 * pulse, 4.6 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd36b';
  ctx.beginPath(); ctx.arc(world.aimX, WATER_Y + 8, 3.4, 0, Math.PI * 2); ctx.fill();
  // Dotted cast arc to where this power would land.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 1; i < 16; i += 1) {
    const t = i / 16;
    const x = lerp(tip.x, predicted, t);
    const y = lerp(tip.y, WATER_Y, t) - Math.sin(t * Math.PI) * (150 + (world.phase === 'charge' ? world.power : sweet));
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = VIEW.width * dpr;
    canvas.height = VIEW.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  return {
    ctx,
    draw(world) {
      const pal = palette(world);
      const sun = drawSky(ctx, world, pal);
      drawShore(ctx, world, pal);
      drawWater(ctx, world, pal, sun);
      // Ripples under everything that floats.
      for (const r of world.ripples) {
        ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - r.age / r.life)})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
      }
      drawWaitShadow(ctx, world);
      drawFightFish(ctx, world);
      const tip = drawFisher(ctx, world);
      drawLineAndBobber(ctx, world, tip);
      drawAim(ctx, world, tip);
      // Spray.
      for (const p of world.particles) {
        ctx.globalAlpha = clamp(1 - p.age / p.life, 0, 1);
        ctx.fillStyle = p.colour;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // A soft vignette to hold the frame.
      const vig = ctx.createRadialGradient(640, 350, 420, 640, 360, 860);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(8,10,24,0.30)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    },
  };
}

export { phaseAt };
