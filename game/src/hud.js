// Everything read at a glance: the counted day across the top (day, clock, coins, catches,
// festival progress), the cast power bar with its sweet spot, the tension meter that is the
// fight, the catch card, the day's log with what it was worth, the shop, and the title,
// day-end and festival screens. Panels stay translucent so the water is never fully hidden.

import { FESTIVAL_DAYS, FESTIVAL_GOAL, GEAR, RARITY_COLOURS, SPOTS, SPECIES, VIEW, gearPrice, zoneAt } from './config.js';
import { drawFish, roundedRect } from './render.js';
import {
  SCREEN, WATER_Y, clockText, dayLength, hourOf, moodOf, spotOf, sweetPower, tensionCeiling,
} from './world.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function panel(ctx, x, y, w, h, alpha = 0.86) {
  ctx.fillStyle = `rgba(13,26,40,${alpha})`;
  roundedRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,107,0.55)';
  ctx.lineWidth = 2;
  roundedRect(ctx, x, y, w, h, 16);
  ctx.stroke();
}

function text(ctx, str, x, y, { size = 20, colour = '#f2f7fa', align = 'left', weight = 700, font = 'Georgia, serif' } = {}) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrapped(ctx, str, x, y, maxWidth, lineHeight, options = {}) {
  const words = str.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, x, yy, options);
      line = word;
      yy += lineHeight;
    } else line = trial;
  }
  if (line) text(ctx, line, x, yy, options);
  return yy;
}

const MOOD_ICON = { dawn: '🌅', day: '☀️', dusk: '🌇', night: '🌙' };

function drawTopBar(ctx, world) {
  panel(ctx, 14, 12, VIEW.width - 28, 58, 0.78);
  const mood = moodOf(world);
  text(ctx, `Day ${world.day}${world.day <= FESTIVAL_DAYS ? ` of ${FESTIVAL_DAYS}` : ''}`, 34, 41, { size: 24, colour: '#ffd36b' });
  text(ctx, `${MOOD_ICON[mood]} ${clockText(world)}`, 196, 41, { size: 23 });
  // The day as a thin sun-path.
  const dayT = clamp(world.dayElapsed / dayLength(world), 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundedRect(ctx, 308, 36, 150, 9, 5); ctx.fill();
  ctx.fillStyle = mood === 'night' ? '#9fc6ff' : '#ffd36b';
  roundedRect(ctx, 308, 36, 150 * dayT, 9, 5); ctx.fill();

  text(ctx, `🪙 ${world.coins}`, 492, 41, { size: 24, colour: '#ffe9b0' });
  text(ctx, `🎣 Catches today: ${world.catchesToday.length}`, 632, 41, { size: 22 });
  text(ctx, `Log worth: ${world.dayEarned} 🪙`, 900, 41, { size: 22, colour: '#a8e8c8' });

  // Festival progress, right end.
  const goalT = clamp(world.totalEarned / FESTIVAL_GOAL, 0, 1);
  text(ctx, '🏮', 1132, 32, { size: 20, align: 'center' });
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundedRect(ctx, 1104, 48, 148, 9, 5); ctx.fill();
  ctx.fillStyle = '#ff9d5c';
  roundedRect(ctx, 1104, 48, 148 * goalT, 9, 5); ctx.fill();
  text(ctx, `${world.totalEarned}/${FESTIVAL_GOAL}`, 1178, 32, { size: 16, align: 'center', colour: '#ffd9b0' });
}

function drawSpotTabs(ctx, world) {
  let x = 16;
  SPOTS.forEach((spot, i) => {
    const active = i === world.spotIndex;
    const locked = !world.unlocked[i];
    const label = `${i + 1} ${spot.name}${locked ? ` · ${spot.unlock}🪙` : ''}`;
    ctx.font = '700 17px Georgia, serif';
    const w = ctx.measureText(label).width + 30;
    ctx.fillStyle = active ? 'rgba(255,179,107,0.92)' : 'rgba(13,26,40,0.72)';
    roundedRect(ctx, x, 82, w, 34, 10); ctx.fill();
    text(ctx, label, x + w / 2, 99, { size: 17, align: 'center', colour: active ? '#33200f' : locked ? '#9fb4c4' : '#f2f7fa' });
    x += w + 10;
  });
}

function hintFor(world) {
  if (world.screen !== SCREEN.PLAY) return '';
  switch (world.phase) {
    case 'aim': return `Aim at ${zoneAt(world.aimX).name} · hold mouse / Space to charge · L log · B shop · 1–4 spots`;
    case 'charge': return 'Release in the green to land on your mark…';
    case 'flight': return 'Away it goes…';
    case 'wait': return 'Watch the shadow. Nibbles lie — strike only when the bobber vanishes!';
    case 'bite': return 'NOW! Click or Space to strike!';
    case 'fight': return 'Hold to reel · release through a run · lean A/D against the pull';
    case 'caught': return 'Enter / click: sell it · R: release for goodwill';
    default: return '';
  }
}

function drawPowerBar(ctx, world) {
  if (world.phase !== 'charge' && world.phase !== 'aim') return;
  const x = 440; const y = VIEW.height - 64; const w = 400; const h = 24;
  panel(ctx, x - 16, y - 34, w + 32, 76, 0.8);
  text(ctx, world.phase === 'charge' ? 'CAST POWER' : 'HOLD TO CAST', x, y - 16, { size: 16, colour: '#ffd36b' });
  const sweet = sweetPower(world);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundedRect(ctx, x, y, w, h, 8); ctx.fill();
  // Sweet zone around the power that lands on the aim marker.
  ctx.fillStyle = 'rgba(110,220,140,0.75)';
  const sx = x + ((sweet - 7) / 100) * w;
  roundedRect(ctx, sx, y, (14 / 100) * w, h, 6); ctx.fill();
  const power = world.phase === 'charge' ? world.power : 0;
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#5ec8e8'); grad.addColorStop(0.7, '#ffd36b'); grad.addColorStop(1, '#ff7d5c');
  ctx.fillStyle = grad;
  if (power > 0) { roundedRect(ctx, x, y, (power / 100) * w, h, 8); ctx.fill(); }
  text(ctx, 'sweet spot', sx + (7 / 100) * w, y + h / 2, { size: 13, align: 'center', colour: '#12351f' });
}

function drawTension(ctx, world) {
  if (world.phase !== 'fight' || !world.fight) return;
  const f = world.fight;
  const ceiling = tensionCeiling(world);
  const t = clamp(f.tension / ceiling, 0, 1.08);
  const x = 318; const y = VIEW.height - 78; const w = 600; const h = 26;
  panel(ctx, x - 18, y - 46, w + 36, 104, 0.84);
  text(ctx, 'LINE TENSION', x, y - 28, { size: 16, colour: '#ffd36b' });
  text(ctx, f.state === 'run' ? '🐟 RUNNING' : f.state === 'rest' ? '🐟 RESTING' : '🐟 CIRCLING',
    x + w, y - 28, { size: 17, align: 'right', colour: f.state === 'run' ? '#ff9d7d' : '#a8e8a8' });
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundedRect(ctx, x, y, w, h, 9); ctx.fill();
  // Safe, straining, snapping bands.
  ctx.fillStyle = 'rgba(110,220,140,0.35)';
  roundedRect(ctx, x, y, w * 0.55, h, 9); ctx.fill();
  ctx.fillStyle = 'rgba(255,211,107,0.4)';
  ctx.fillRect(x + w * 0.55, y, w * 0.3, h);
  ctx.fillStyle = 'rgba(255,90,70,0.55)';
  ctx.fillRect(x + w * 0.85, y, w * 0.15, h);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7dd87d'); grad.addColorStop(0.6, '#ffd36b'); grad.addColorStop(1, '#ff5a46');
  ctx.fillStyle = grad;
  roundedRect(ctx, x, y, Math.min(w, w * t), h, 9); ctx.fill();
  text(ctx, t > 0.92 ? '⚠ IT WILL SNAP!' : `${Math.round(t * 100)}%`, x + w / 2, y + h / 2,
    { size: 17, align: 'center', colour: t > 0.92 ? '#ffffff' : '#1c2a38' });
  // Distance and stamina: how far, how tired.
  text(ctx, `Distance ${Math.max(0, Math.round(f.dist))} m`, x, y + h + 18, { size: 16, colour: '#cfe4f2' });
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundedRect(ctx, x + 150, y + h + 11, 190, 12, 6); ctx.fill();
  ctx.fillStyle = '#c48ae8';
  roundedRect(ctx, x + 150, y + h + 11, 190 * clamp(f.stamina / 110, 0, 1), 12, 6); ctx.fill();
  text(ctx, 'fish stamina', x + 352, y + h + 18, { size: 15, colour: '#cfe4f2' });
  text(ctx, `lean ${f.leanDir < 0 ? 'D →' : '← A'}`, x + w, y + h + 18, { size: 16, align: 'right', colour: '#ffe9b0' });
}

function drawBannerAndMessage(ctx, world) {
  if (world.phase === 'bite') {
    const pulse = 1 + Math.sin(world.time * 18) * 0.07;
    ctx.save();
    ctx.translate(VIEW.width / 2, 178);
    ctx.scale(pulse, pulse);
    text(ctx, '❗ BITE — STRIKE! ❗', 0, 0, { size: 46, align: 'center', colour: '#ffd36b' });
    ctx.restore();
  } else if (world.banner && world.phase === 'fight') {
    panel(ctx, VIEW.width / 2 - 260, 132, 520, 52, 0.78);
    text(ctx, world.banner.text, VIEW.width / 2, 158, { size: 27, align: 'center', colour: world.banner.colour });
  }
  if (world.message && world.screen === SCREEN.PLAY && !world.panel) {
    const w = 640;
    panel(ctx, VIEW.width / 2 - w / 2, 196, w, world.message.sub ? 74 : 50, 0.82);
    text(ctx, world.message.text, VIEW.width / 2, 220, { size: 24, align: 'center', colour: '#ffe9b0' });
    if (world.message.sub) text(ctx, world.message.sub, VIEW.width / 2, 250, { size: 17, align: 'center', colour: '#cfe4f2', weight: 400 });
  }
}

function drawLog(ctx, world) {
  const x = 942; const y = 128; const w = 322; const h = 470;
  panel(ctx, x, y, w, h, 0.9);
  text(ctx, `📖 Day ${world.day} log`, x + 20, y + 30, { size: 25, colour: '#ffd36b' });
  text(ctx, `${spotOf(world).name} · ${clockText(world)}`, x + 20, y + 60, { size: 16, colour: '#9fc6d8', weight: 400 });
  let yy = y + 88;
  const rows = world.catchesToday.slice(-8);
  if (rows.length === 0) {
    text(ctx, 'Nothing counted yet.', x + 20, yy, { size: 18, colour: '#cfe4f2', weight: 400 });
    text(ctx, 'The day is young and the', x + 20, yy + 26, { size: 18, colour: '#cfe4f2', weight: 400 });
    text(ctx, 'water is patient.', x + 20, yy + 52, { size: 18, colour: '#cfe4f2', weight: 400 });
  }
  rows.forEach((entry, i) => {
    const index = world.catchesToday.length - rows.length + i + 1;
    drawFish(ctx, entry.species, x + 42, yy, 48, { beat: world.time * 5 + i });
    text(ctx, `#${index} ${entry.species.name}`, x + 82, yy - 11, { size: 17, colour: RARITY_COLOURS[entry.species.rarity] });
    text(ctx, entry.kept ? `${entry.kg.toFixed(1)} kg · ${entry.value} 🪙` : `${entry.kg.toFixed(1)} kg · released 🤍`,
      x + 82, yy + 13, { size: 15, colour: '#cfe4f2', weight: 400 });
    yy += 40;
  });
  ctx.strokeStyle = 'rgba(255,211,107,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x + 18, y + h - 104); ctx.lineTo(x + w - 18, y + h - 104); ctx.stroke();
  text(ctx, `Catches counted: ${world.catchesToday.length}`, x + 20, y + h - 78, { size: 19 });
  text(ctx, `Today was worth: ${world.dayEarned} 🪙`, x + 20, y + h - 48, { size: 21, colour: '#a8e8c8' });
  const journalCount = Object.keys(world.journal).length;
  text(ctx, `Journal: ${journalCount}/${SPECIES.length} species · goodwill 🤍 ${world.goodwill}`,
    x + 20, y + h - 20, { size: 15, colour: '#9fc6d8', weight: 400 });
}

function drawCaught(ctx, world) {
  if (world.phase !== 'caught' || !world.caught) return;
  const c = world.caught;
  const x = 330; const y = 120; const w = 620; const h = 430;
  panel(ctx, x, y, w, h, 0.92);
  text(ctx, `Catch #${c.count} counted!`, x + w / 2, y + 42, { size: 34, align: 'center', colour: '#ffd36b' });
  // The fish, landed and gleaming, over a splash ring.
  ctx.strokeStyle = 'rgba(160,220,255,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + 218, 190, 26, 0, 0, Math.PI * 2); ctx.stroke();
  drawFish(ctx, c.species, x + w / 2, y + 168, clamp(190 + c.kg * 10, 200, 360),
    { beat: world.time * 10, angle: Math.sin(world.time * 3) * 0.06 });
  text(ctx, c.species.name, x + w / 2, y + 262, { size: 36, align: 'center', colour: RARITY_COLOURS[c.species.rarity] });
  text(ctx, `${c.species.rarity} · ${c.kg.toFixed(2)} kg · worth ${c.value} 🪙${c.cleanHook ? ' · clean hook +15%' : ''}`,
    x + w / 2, y + 298, { size: 21, align: 'center' });
  ctx.font = 'italic 400 18px Georgia, serif';
  wrapped(ctx, c.species.note, x + w / 2, y + 332, w - 90, 24,
    { size: 18, align: 'center', colour: '#cfe4f2', weight: 400 });
  text(ctx, 'Enter / click — sell it        R — release for goodwill 🤍',
    x + w / 2, y + h - 34, { size: 19, align: 'center', colour: '#ffe9b0' });
}

function drawShop(ctx, world) {
  const x = 240; const y = 92; const w = 800; const h = 548;
  panel(ctx, x, y, w, h, 0.94);
  text(ctx, '🏮 The Harbour Shop', x + 36, y + 44, { size: 36, colour: '#ffd36b' });
  text(ctx, `🪙 ${world.coins}   ·   today was worth ${world.dayEarned} 🪙   ·   ${world.catchesToday.length} catches counted`,
    x + 36, y + 82, { size: 20, colour: '#a8e8c8' });
  let yy = y + 128;
  GEAR.forEach((track, i) => {
    const level = world.gear[track.id];
    const price = gearPrice(track, level);
    const selected = i === world.shopIndex;
    if (selected) {
      ctx.fillStyle = 'rgba(255,179,107,0.2)';
      roundedRect(ctx, x + 20, yy - 32, w - 40, 70, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(255,211,107,0.8)'; ctx.lineWidth = 2;
      roundedRect(ctx, x + 20, yy - 32, w - 40, 70, 12); ctx.stroke();
    }
    text(ctx, `${track.icon} ${track.name}`, x + 40, yy - 8, { size: 23, colour: selected ? '#ffe9b0' : '#f2f7fa' });
    text(ctx, track.levels[level], x + 40, yy + 20, { size: 17, colour: '#9fc6d8', weight: 400 });
    // Tier pips.
    for (let p = 0; p < track.levels.length; p += 1) {
      ctx.fillStyle = p <= level ? '#ffd36b' : 'rgba(255,255,255,0.2)';
      ctx.beginPath(); ctx.arc(x + 330 + p * 24, yy + 2, 7, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, track.blurb, x + 478, yy - 8, { size: 16, colour: '#cfe4f2', weight: 400 });
    if (price === null) {
      text(ctx, '★ finest made', x + w - 40, yy + 18, { size: 18, align: 'right', colour: '#ffd36b' });
    } else {
      const afford = world.coins >= price;
      text(ctx, `→ ${track.levels[level + 1]}`, x + 478, yy + 20, { size: 16, colour: '#9fc6d8', weight: 400 });
      text(ctx, `${price} 🪙`, x + w - 40, yy + 18,
        { size: 21, align: 'right', colour: afford ? '#a8e8c8' : '#ff9d7d' });
    }
    yy += 76;
  });
  text(ctx, world.shopNextDay
    ? 'W/S choose · Enter buy · B / Esc — sleep, and fish tomorrow'
    : 'W/S choose · Enter / click buy · B / Esc — back to the water',
  x + w / 2, y + h - 30, { size: 18, align: 'center', colour: '#ffe9b0' });
}

function drawTitle(ctx, world) {
  const x = 250; const y = 96; const w = 780; const h = 470;
  panel(ctx, x, y, w, h, 0.88);
  text(ctx, 'LAST LIGHT', x + w / 2, y + 66, { size: 64, align: 'center', colour: '#ffd36b' });
  text(ctx, 'at Kala Pier', x + w / 2, y + 122, { size: 40, align: 'center', colour: '#ffb8d9' });
  ctx.font = '400 20px Georgia, serif';
  wrapped(ctx, `Seven days to earn ${FESTIVAL_GOAL} coins and light the festival lantern. `
    + 'Cast into shallows, channel or deep; read the nibble, strike the bite, and land '
    + 'fourteen species from silver sprat to Kala, the Bay Mother herself.',
  x + w / 2, y + 168, w - 110, 27, { size: 20, align: 'center', colour: '#e6f2f8', weight: 400 });
  const lines = [
    '🖱 Mouse aims · hold to charge · release in the green',
    '❗ Strike when the bobber vanishes — nibbles lie',
    '🎣 Hold to reel, ease off through a run, lean A/D against the pull',
    '📖 L log · 🏮 B shop · 1–4 spots · H help · M sound',
  ];
  lines.forEach((line, i) => text(ctx, line, x + w / 2, y + 268 + i * 34, { size: 20, align: 'center' }));
  const pulse = 0.75 + Math.sin(world.time * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press Enter to fish', x + w / 2, y + h - 38, { size: 25, align: 'center', colour: '#a8e8c8' });
  ctx.globalAlpha = 1;
  // A parade of the bay's fish along the bottom.
  SPECIES.forEach((species, i) => {
    drawFish(ctx, species, 70 + i * 88, VIEW.height - 42 + Math.sin(world.time * 2.4 + i) * 5,
      64, { beat: world.time * 7 + i * 1.3, flip: i % 2 === 0 });
  });
}

function drawDayEnd(ctx, world) {
  const x = 340; const y = 118; const w = 600; const h = 452;
  panel(ctx, x, y, w, h, 0.93);
  text(ctx, `🌇 Day ${world.day} is done`, x + w / 2, y + 50, { size: 38, align: 'center', colour: '#ffd36b' });
  const best = world.catchesToday.reduce((a, c) => (!a || c.value > a.value ? c : a), null);
  const rows = [
    ['Catches counted', `${world.catchesToday.length}`],
    ['Today was worth', `${world.dayEarned} 🪙`],
    ['Coins in hand', `${world.coins} 🪙`],
    ['Festival lantern', `${world.totalEarned} / ${FESTIVAL_GOAL} 🪙`],
    ['Species in journal', `${Object.keys(world.journal).length} / ${SPECIES.length}`],
    ['Lines snapped / fish lost', `${world.stats.snaps} / ${world.stats.escapes}`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, x + 70, y + 116 + i * 40, { size: 21, colour: '#cfe4f2', weight: 400 });
    text(ctx, value, x + w - 70, y + 116 + i * 40, { size: 21, align: 'right', colour: '#ffe9b0' });
  });
  if (best) {
    drawFish(ctx, best.species, x + 130, y + h - 92, 110, { beat: world.time * 6 });
    text(ctx, `Best of the day: ${best.species.name}, ${best.kg.toFixed(1)} kg, ${best.value} 🪙`,
      x + 210, y + h - 92, { size: 20, colour: RARITY_COLOURS[best.species.rarity] });
  }
  text(ctx, 'Enter — the harbour shop, then sleep', x + w / 2, y + h - 34,
    { size: 20, align: 'center', colour: '#a8e8c8' });
}

function drawWin(ctx, world) {
  const x = 290; const y = 104; const w = 700; const h = 470;
  panel(ctx, x, y, w, h, 0.92);
  text(ctx, '🏮 THE LANTERN IS LIT 🏮', x + w / 2, y + 58, { size: 42, align: 'center', colour: '#ffd36b' });
  ctx.font = '400 21px Georgia, serif';
  wrapped(ctx, `In ${FESTIVAL_DAYS} days you earned ${world.totalEarned} coins, counted `
    + `${Object.keys(world.journal).length} species in the journal, and gave the bay back `
    + `${world.stats.released} fish. The festival boats light their lamps from yours tonight.`,
  x + w / 2, y + 122, w - 110, 29, { size: 21, align: 'center', colour: '#e6f2f8', weight: 400 });
  if (world.bestCatch) {
    drawFish(ctx, world.bestCatch.species, x + w / 2, y + 258, 240, { beat: world.time * 8 });
    text(ctx, `Finest catch: ${world.bestCatch.species.name} · ${world.bestCatch.kg.toFixed(1)} kg · ${world.bestCatch.value} 🪙`,
      x + w / 2, y + 348, { size: 21, align: 'center', colour: RARITY_COLOURS[world.bestCatch.species.rarity] });
  }
  text(ctx, 'Enter — keep fishing, the bay is yours', x + w / 2, y + h - 40,
    { size: 21, align: 'center', colour: '#a8e8c8' });
}

function drawHelp(ctx, world) {
  const x = 300; const y = 92; const w = 680; const h = 536;
  panel(ctx, x, y, w, h, 0.95);
  text(ctx, 'How to fish Kala Bay', x + w / 2, y + 44, { size: 34, align: 'center', colour: '#ffd36b' });
  const lines = [
    ['Aim & cast', 'Mouse (or ←/→) sets the ring; hold to charge, release in the green sweet spot to land on it. Shallows, channel and deep hold different fish.'],
    ['The wait', 'A shadow circles the bobber. Small dips are nibbles — striking then scares it off. When the bobber vanishes and ❗ shows, strike at once. A fast strike is a clean hook (+15%).'],
    ['The fight', 'Hold to reel. When it RUNS, reeling spikes tension — ease off, but keep a little tension or it shakes free. When it RESTS, reel hard. Lean A/D against the arrow to spare the line. Red tension snaps.'],
    ['Spots & hours', 'Keys 1–4 travel (half an hour by boat; new spots cost coins once). Dawn, midday, last light and night each feed different species.'],
    ['Log & shop', 'L opens the day\'s log — every catch counted and what the day was worth. B opens the shop: rod, line, lure, cooler (longer days) and lantern.'],
    ['The goal', `Earn ${FESTIVAL_GOAL} coins in ${FESTIVAL_DAYS} days to light the festival lantern. Releasing a catch earns goodwill, and rare fish notice.`],
  ];
  let yy = y + 92;
  for (const [head, body] of lines) {
    text(ctx, head, x + 38, yy, { size: 20, colour: '#ffb36b' });
    ctx.font = '400 17px Georgia, serif';
    yy = wrapped(ctx, body, x + 38, yy + 26, w - 76, 22, { size: 17, colour: '#e6f2f8', weight: 400 }) + 34;
  }
  text(ctx, 'H or click — back to the water', x + w / 2, y + h - 28, { size: 18, align: 'center', colour: '#a8e8c8' });
  void world;
}

export function drawHud(ctx, world) {
  if (world.screen === SCREEN.TITLE) {
    drawTitle(ctx, world);
    return;
  }
  drawTopBar(ctx, world);
  if (world.screen === SCREEN.PLAY) drawSpotTabs(ctx, world);
  if (world.screen === SCREEN.SHOP) { drawShop(ctx, world); return; }
  if (world.screen === SCREEN.DAY_END) { drawDayEnd(ctx, world); return; }
  if (world.screen === SCREEN.WIN) { drawWin(ctx, world); return; }

  drawBannerAndMessage(ctx, world);
  drawPowerBar(ctx, world);
  drawTension(ctx, world);
  drawCaught(ctx, world);
  if (world.panel === 'log') drawLog(ctx, world);
  if (world.panel === 'help') drawHelp(ctx, world);
  if (world.paused) {
    panel(ctx, VIEW.width / 2 - 170, 300, 340, 92, 0.9);
    text(ctx, '⏸ Paused', VIEW.width / 2, 334, { size: 34, align: 'center', colour: '#ffd36b' });
    text(ctx, 'P to fish on', VIEW.width / 2, 368, { size: 18, align: 'center', colour: '#cfe4f2' });
  }
  const hint = hintFor(world);
  if (hint && !world.panel && world.phase !== 'fight' && world.phase !== 'charge' && world.phase !== 'caught') {
    ctx.font = '600 17px Georgia, serif';
    const w = ctx.measureText(hint).width + 36;
    panel(ctx, VIEW.width / 2 - w / 2, VIEW.height - 44, w, 34, 0.72);
    text(ctx, hint, VIEW.width / 2, VIEW.height - 27, { size: 17, align: 'center', colour: '#e6f2f8' });
  }
  void hourOf; void WATER_Y;
}
