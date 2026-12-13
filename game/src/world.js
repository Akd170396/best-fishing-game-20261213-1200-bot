// The week on the bay: clock and moods, the cast and its sweet spot, the wait and the nibble
// that lies, the fight read through line tension, the catch counted into the day's log, the
// shop's five gear tracks, four spots, and the festival goal. Rendering only reads this state.

import {
  DAY_SECONDS, FESTIVAL_DAYS, FESTIVAL_GOAL, GEAR, SPOTS, SPECIES, VIEW, gearPrice, phaseAt, zoneAt,
} from './config.js';
import { ACTION } from './input.js';

export const WATER_Y = 452;
export const FISHER = { x: 212, deckY: 438, handX: 252, handY: 366 };
export const SCREEN = { TITLE: 'title', PLAY: 'play', SHOP: 'shop', DAY_END: 'dayend', WIN: 'win' };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function createWorld(rng, audio = null) {
  const world = {
    rng, audio, time: 0,
    screen: SCREEN.TITLE, phase: 'aim', panel: null, paused: false,
    day: 1, dayElapsed: 0, coins: 25, totalEarned: 0, dayEarned: 0,
    catchesToday: [], journal: {}, bestCatch: null, goodwill: 0,
    gear: { rod: 0, line: 0, lure: 0, cooler: 0, lantern: 0 },
    spotIndex: 0, unlocked: [true, false, false, false],
    aimX: 860, power: 0, charging: false,
    bobber: { x: FISHER.handX + 60, y: WATER_Y - 40, vx: 0, vy: 0, landX: 860, dip: 0 },
    wait: null, fight: null, caught: null,
    message: null, banner: null,
    particles: [], ripples: [], shadows: [],
    shopIndex: 0, shopNextDay: false, overtime: false, festivalLit: false,
    stats: { casts: 0, hooks: 0, snaps: 0, escapes: 0, released: 0 },
    gullTimer: 6,
  };
  for (let i = 0; i < 8; i += 1) {
    world.shadows.push({
      x: rng.range(380, 1240), y: WATER_Y + rng.range(26, 190),
      dir: rng.chance(0.5) ? 1 : -1, speed: rng.range(9, 30), size: rng.range(16, 44),
      species: rng.pick(SPECIES), phase: rng.range(0, 6.28),
    });
  }
  return world;
}

export function spotOf(world) { return SPOTS[world.spotIndex]; }
export function dayLength(world) { return DAY_SECONDS + world.gear.cooler * 35; }
export function hourOf(world) { return 6 + 16 * clamp(world.dayElapsed / dayLength(world), 0, 1); }
export function moodOf(world) { return phaseAt(hourOf(world)).id; }
export function clockText(world) {
  const hour = hourOf(world);
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Where a cast at this power lands; the aim marker's sweet spot is the power that lands on it. */
export function castReach(world) { return 720 + world.gear.rod * 85; }
export function landingAt(world, power) { return 320 + (power / 100) * castReach(world); }
export function sweetPower(world) { return clamp(((world.aimX - 320) / castReach(world)) * 100, 4, 100); }
export function tensionCeiling(world) { return 100 + world.gear.line * 9; }

/** The rod tip, bent by charge, by a fighting fish, or resting. Shared by line and renderer. */
export function rodTip(world) {
  let bend = 0;
  if (world.phase === 'charge') bend = world.power * 0.55;
  if (world.phase === 'fight' && world.fight) bend = 18 + (world.fight.tension / tensionCeiling(world)) * 62;
  if (world.phase === 'wait' || world.phase === 'bite') bend = 8 + Math.sin(world.time * 2.2) * 2;
  return { x: FISHER.handX + 118 - bend * 0.55, y: FISHER.handY - 96 + bend };
}

function sfx(world, name, arg) { if (world.audio && world.audio[name]) world.audio[name](arg); }

export function say(world, text, sub = '', seconds = 2.6) {
  world.message = { text, sub, until: world.time + seconds };
}

function splash(world, x, y, count, colour = '#dff4ff') {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x, y, vx: world.rng.range(-90, 90), vy: world.rng.range(-190, -40),
      life: world.rng.range(0.35, 0.8), age: 0, size: world.rng.range(1.6, 4.2), colour, gravity: 520,
    });
  }
  world.ripples.push({ x, y: WATER_Y + 4, r: 6, age: 0, life: 1.6 });
}

function chooseSpecies(world, landX) {
  const spot = spotOf(world);
  const mood = moodOf(world);
  const zone = zoneAt(landX).id;
  const luck = 1 + world.gear.lure * 0.22 + world.goodwill * 0.06;
  const pool = [];
  for (const species of SPECIES) {
    if (!species.spots.includes(spot.id)) continue;
    let weight = species.weight;
    if (!species.times.includes(mood)) weight *= 0.12;
    if (!species.zones.includes(zone)) weight *= 0.1;
    if (species.rarity !== 'Common') weight *= spot.richness * luck;
    if (species.rarity === 'Legendary') weight *= 1 + world.goodwill * 0.25;
    pool.push({ species, weight });
  }
  return world.rng.weighted(pool).species;
}

function beginWait(world) {
  const species = chooseSpecies(world, world.bobber.landX);
  const mood = moodOf(world);
  let wait = world.rng.range(2.6, 6.4);
  wait *= 1 - world.gear.lure * 0.07;
  if (mood === 'night') wait *= 1.25 - world.gear.lantern * 0.09;
  world.wait = {
    species, timer: wait, total: wait, nibbles: world.rng.int(0, 2),
    nibbleAt: world.rng.range(0.35, 0.75), shadowX: world.bobber.landX + world.rng.range(160, 300) * (world.rng.chance(0.5) ? 1 : -1),
    biteWindow: 0, hookedAt: 0,
  };
  world.phase = 'wait';
  const zone = zoneAt(world.bobber.landX);
  say(world, `Bobber down in ${zone.name}.`, 'Wait for the real bite — nibbles lie.', 2.2);
}

function hookFish(world, reaction) {
  const species = world.wait.species;
  const kg = world.rng.range(species.kg[0], species.kg[1]);
  const dist = clamp(38 + ((world.bobber.landX - 430) / 780) * 62, 38, 100);
  world.fight = {
    species, kg, dist, stamina: 42 + species.might * 55 + kg * 2.2,
    tension: 26, state: 'calm', stateTimer: world.rng.range(1.6, 3),
    leanDir: world.rng.chance(0.5) ? -1 : 1, slack: 0, over: 0,
    x: world.bobber.landX, y: WATER_Y + 26, leap: 0, reaction,
    cleanHook: reaction < 0.32,
  };
  world.wait = null;
  world.phase = 'fight';
  world.stats.hooks += 1;
  sfx(world, 'hook'); sfx(world, 'splash', true);
  splash(world, world.fight.x, WATER_Y, 26);
  say(world, `Hooked! Something ${species.might > 1 ? 'heavy' : species.might > 0.65 ? 'strong' : 'lively'} is on.`,
    'Hold to reel. Ease off when it runs. Lean A/D against its pull.', 2.8);
}

function loseFish(world, why) {
  if (why === 'snap') { world.stats.snaps += 1; sfx(world, 'snap'); }
  else { world.stats.escapes += 1; sfx(world, 'escape'); }
  splash(world, world.fight.x, WATER_Y, 20);
  say(world,
    why === 'snap' ? 'The line sang — then snapped.' : 'Slack line. It shook the hook free.',
    why === 'snap' ? 'Reel through a run and the line pays. A better line holds more.' : 'Keep some tension on, even while you wait out a run.',
    3);
  world.fight = null;
  world.phase = 'aim';
  world.power = 0;
}

function landFish(world) {
  const fight = world.fight;
  const bonus = fight.cleanHook ? 1.15 : 1;
  const value = Math.max(1, Math.round(fight.kg * fight.species.value * bonus));
  world.caught = {
    species: fight.species, kg: fight.kg, value, cleanHook: fight.cleanHook,
    count: world.catchesToday.length + 1,
  };
  world.fight = null;
  world.phase = 'caught';
  sfx(world, 'caught', fight.species.rarity);
  splash(world, FISHER.x + 150, WATER_Y, 34, '#ffe9b0');
}

function resolveCatch(world, keep) {
  const caught = world.caught;
  if (!caught) return;
  world.journal[caught.species.id] = (world.journal[caught.species.id] || 0) + 1;
  if (keep) {
    world.coins += caught.value;
    world.totalEarned += caught.value;
    world.dayEarned += caught.value;
    world.catchesToday.push({ ...caught, kept: true, hour: clockText(world), spot: spotOf(world).name });
    if (!world.bestCatch || caught.value > world.bestCatch.value) world.bestCatch = { ...caught };
    sfx(world, 'coin');
    say(world, `Sold for ${caught.value} coins.`, `Catch #${world.catchesToday.length} counted in today's log.`, 2.4);
  } else {
    world.goodwill += 1;
    world.stats.released += 1;
    world.catchesToday.push({ ...caught, kept: false, hour: clockText(world), spot: spotOf(world).name });
    say(world, 'Released with thanks.', 'Goodwill rises — rare fish notice kindness.', 2.4);
  }
  world.caught = null;
  world.phase = 'aim';
  world.power = 0;
  maybeEndDay(world);
}

function maybeEndDay(world) {
  if (world.dayElapsed < dayLength(world)) return;
  if (world.phase === 'fight' || world.phase === 'caught') { world.overtime = true; return; }
  world.screen = SCREEN.DAY_END;
  world.phase = 'aim';
  world.wait = null;
  sfx(world, 'bell');
}

export function startNextDay(world) {
  world.day += 1;
  world.dayElapsed = 0;
  world.dayEarned = 0;
  world.catchesToday = [];
  world.overtime = false;
  world.screen = SCREEN.PLAY;
  world.phase = 'aim';
  say(world, `Day ${world.day} on the bay.`, world.day <= FESTIVAL_DAYS
    ? `${Math.max(0, FESTIVAL_GOAL - world.totalEarned)} coins to the festival lantern.`
    : 'The lantern is lit. Fish for the joy of it.', 3);
}

function travelTo(world, index) {
  if (index < 0 || index >= SPOTS.length || index === world.spotIndex) return;
  const spot = SPOTS[index];
  if (!world.unlocked[index]) {
    if (world.coins < spot.unlock) {
      sfx(world, 'denied');
      say(world, `${spot.name} needs ${spot.unlock} coins for the boat.`, spot.blurb, 2.8);
      return;
    }
    world.coins -= spot.unlock;
    world.unlocked[index] = true;
    sfx(world, 'buy');
  }
  world.spotIndex = index;
  world.dayElapsed = Math.min(dayLength(world), world.dayElapsed + dayLength(world) / 32); // half an hour by boat
  say(world, spot.name, spot.blurb, 3);
  maybeEndDay(world);
}

function buyGear(world) {
  const track = GEAR[world.shopIndex];
  const level = world.gear[track.id];
  const price = gearPrice(track, level);
  if (price === null) { sfx(world, 'denied'); return; }
  if (world.coins < price) {
    sfx(world, 'denied');
    say(world, `Not enough coins for the ${track.levels[level + 1]}.`, `It costs ${price}; you hold ${world.coins}.`, 2.4);
    return;
  }
  world.coins -= price;
  world.gear[track.id] = level + 1;
  sfx(world, 'buy');
  say(world, `${track.levels[level + 1]} — yours.`, track.blurb, 2.6);
}

function press(world, input) {
  if (world.screen === SCREEN.TITLE) { world.screen = SCREEN.PLAY; say(world, 'Day 1 on the bay.', 'Aim with the mouse. Hold to charge, release to cast.', 3); return; }
  if (world.screen === SCREEN.WIN) { world.screen = SCREEN.SHOP; world.shopNextDay = true; return; }
  if (world.screen === SCREEN.DAY_END) { world.screen = SCREEN.SHOP; world.shopNextDay = true; return; }
  if (world.screen === SCREEN.SHOP) { buyGear(world); return; }
  if (world.panel) { world.panel = null; return; }
  if (world.phase === 'caught') { resolveCatch(world, true); return; }
  if (world.phase === 'wait') {
    // Striking at a nibble — or at nothing — puts the fish down for good.
    sfx(world, 'splash');
    splash(world, world.bobber.x, WATER_Y, 12);
    say(world, 'Too soon!', 'That was a nibble, not a bite. Wait for the bobber to vanish.', 2.4);
    world.wait = null;
    world.phase = 'aim';
    world.power = 0;
    return;
  }
  if (world.phase === 'bite' && world.wait) {
    hookFish(world, world.wait.biteWindow);
    return;
  }
  void input;
}

function handleAction(world, action) {
  switch (action.type) {
    case 'press': press(world); break;
    case ACTION.CONFIRM:
      if (world.screen === SCREEN.TITLE || world.screen === SCREEN.DAY_END || world.screen === SCREEN.WIN) press(world);
      else if (world.screen === SCREEN.SHOP) buyGear(world);
      else if (world.phase === 'caught') resolveCatch(world, true);
      break;
    case ACTION.RELEASE:
      if (world.screen === SCREEN.PLAY && world.phase === 'caught') resolveCatch(world, false);
      break;
    case ACTION.LOG:
      if (world.screen === SCREEN.PLAY) world.panel = world.panel === 'log' ? null : 'log';
      break;
    case ACTION.HELP:
      world.panel = world.panel === 'help' ? null : 'help';
      break;
    case ACTION.SHOP:
      if (world.screen === SCREEN.PLAY && (world.phase === 'aim')) { world.screen = SCREEN.SHOP; world.shopNextDay = false; }
      else if (world.screen === SCREEN.SHOP) closeShop(world);
      else if (world.screen === SCREEN.DAY_END) { world.screen = SCREEN.SHOP; world.shopNextDay = true; }
      break;
    case ACTION.PAUSE:
      if (world.panel) world.panel = null;
      else if (world.screen === SCREEN.SHOP) closeShop(world);
      else if (world.screen === SCREEN.PLAY) world.paused = !world.paused;
      break;
    case ACTION.MUTE:
      if (world.audio) say(world, world.audio.toggleMute() ? 'Sound off.' : 'Sound on.', '', 1.4);
      break;
    case ACTION.SPOT:
      if (world.screen === SCREEN.PLAY && world.phase === 'aim' && !world.panel) travelTo(world, action.index);
      break;
    case ACTION.SELECT:
      if (world.screen === SCREEN.SHOP) {
        world.shopIndex = (world.shopIndex + action.index + GEAR.length) % GEAR.length;
      }
      break;
    default: break;
  }
}

function closeShop(world) {
  if (world.shopNextDay) {
    world.shopNextDay = false;
    if (world.day >= FESTIVAL_DAYS && !world.festivalLit) {
      if (world.totalEarned >= FESTIVAL_GOAL) {
        world.festivalLit = true;
        world.screen = SCREEN.WIN;
        sfx(world, 'caught', 'Legendary');
        return;
      }
      say(world, 'The festival came and went unlit.', 'The bay keeps its own calendar. Keep fishing — light it late.', 3.4);
    }
    startNextDay(world);
  } else {
    world.screen = SCREEN.PLAY;
  }
}

function updateFight(world, input, dt) {
  const fight = world.fight;
  const species = fight.species;
  fight.stateTimer -= dt;
  if (fight.stateTimer <= 0) {
    const tired = fight.stamina <= 0;
    if (fight.state === 'calm') {
      fight.state = world.rng.chance(tired ? 0.35 : 0.72) ? 'run' : 'rest';
      fight.stateTimer = fight.state === 'run' ? world.rng.range(1.1, 2.1) * (tired ? 0.6 : 1) : world.rng.range(1.4, 2.6);
      fight.leanDir = world.rng.chance(0.5) ? -1 : 1;
      if (fight.state === 'run') { splash(world, fight.x, WATER_Y, 14); sfx(world, 'splash'); }
    } else if (fight.state === 'run') {
      fight.state = world.rng.chance(0.55) ? 'rest' : 'calm';
      fight.stateTimer = world.rng.range(1.4, 2.8);
    } else {
      fight.state = 'calm';
      fight.stateTimer = world.rng.range(1.6, 3.2);
    }
    if (fight.dist < 48 && fight.state === 'run' && world.rng.chance(0.5)) {
      fight.leap = 1;
      sfx(world, 'splash', true);
    }
  }
  if (fight.leap > 0) fight.leap = Math.max(0, fight.leap - dt * 1.4);

  const lean = input.state.lean;
  const leanFactor = lean === -fight.leanDir ? 0.55 : lean === fight.leanDir ? 1.35 : 1;
  const might = species.might * (fight.stamina <= 0 ? 0.55 : 1);
  if (input.state.hold) {
    const reelRate = (6.5 + world.gear.rod * 1.7) * (fight.state === 'rest' ? 1.8 : fight.state === 'run' ? 0.22 : 1);
    fight.dist -= reelRate * dt;
    const strain = fight.state === 'run' ? 40 * might : fight.state === 'calm' ? 11 * might : 2.5;
    fight.tension += strain * leanFactor * dt;
    fight.stamina -= dt * (fight.state === 'run' ? 2 : 7 + world.gear.rod);
    fight.slack = 0;
    if (world.rng.chance(dt * 9)) sfx(world, 'reelClick', fight.tension);
  } else {
    fight.tension -= 36 * dt;
    if (fight.state === 'run') fight.dist += 5.2 * might * dt;
    if (fight.tension < 5) fight.slack += dt; else fight.slack = Math.max(0, fight.slack - dt * 2);
  }
  fight.tension = clamp(fight.tension, 0, tensionCeiling(world) + 12);
  fight.dist = clamp(fight.dist, 0, 104);
  fight.x = FISHER.x + 170 + (fight.dist / 100) * 790 + Math.sin(world.time * 3.1) * 7;
  const leapHeight = fight.leap > 0 ? Math.sin((1 - fight.leap) * Math.PI) * 92 : 0;
  fight.y = WATER_Y + 24 + Math.sin(world.time * 2.4) * 6 - leapHeight;
  if (fight.leap > 0 && world.rng.chance(dt * 22)) splash(world, fight.x, WATER_Y, 2);
  if (fight.tension > tensionCeiling(world) * 0.82 && world.rng.chance(dt * 3)) sfx(world, 'lineSing', fight.tension);

  world.banner = fight.state === 'run'
    ? { text: "IT'S RUNNING — ease off!", colour: '#ff9d7d' }
    : fight.state === 'rest'
      ? { text: 'It rests — reel now!', colour: '#a8e8a8' }
      : fight.tension > tensionCeiling(world) * 0.85
        ? { text: 'The line is singing!', colour: '#ffd36b' }
        : { text: `Lean ${fight.leanDir < 0 ? '→ D' : '← A'} against its pull`, colour: '#dff4ff' };

  if (fight.tension >= tensionCeiling(world)) {
    fight.over += dt;
    if (fight.over > 0.38) { loseFish(world, 'snap'); return; }
  } else fight.over = Math.max(0, fight.over - dt * 2);
  if (fight.slack > 2.8) { loseFish(world, 'slack'); return; }
  if (fight.dist <= 2) { world.banner = null; landFish(world); }
}

export function updateWorld(world, input, dt) {
  world.time += dt;
  for (const action of input.drain()) handleAction(world, action);
  if (input.state.anyInput && world.audio) world.audio.unlock();

  // Scenery never waits: shadows cruise, ripples widen, spray falls.
  for (const shadow of world.shadows) {
    shadow.x += shadow.dir * shadow.speed * dt;
    if (shadow.x > VIEW.width + 60) { shadow.x = -40; shadow.y = WATER_Y + world.rng.range(26, 190); }
    if (shadow.x < -60) { shadow.x = VIEW.width + 40; shadow.y = WATER_Y + world.rng.range(26, 190); }
  }
  for (const p of world.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.gravity * dt; }
  world.particles = world.particles.filter((p) => p.age < p.life);
  for (const r of world.ripples) { r.age += dt; r.r += dt * 46; }
  world.ripples = world.ripples.filter((r) => r.age < r.life);
  if (world.message && world.time > world.message.until) world.message = null;

  if (world.paused || world.panel) return;
  if (world.audio) world.audio.ambience(dt, moodOf(world));
  world.gullTimer -= dt;
  if (world.gullTimer <= 0) { world.gullTimer = world.rng.range(7, 16); if (moodOf(world) !== 'night') sfx(world, 'gull'); }

  if (world.screen !== SCREEN.PLAY) return;
  if (world.phase !== 'caught') world.dayElapsed += dt;

  const pointer = input.state.pointer;
  if (world.phase === 'aim' || world.phase === 'charge') {
    if (pointer.seen) world.aimX = clamp(pointer.x, 430, 1215);
    if (input.state.aimStep) world.aimX = clamp(world.aimX + input.state.aimStep * 260 * dt, 430, 1215);
  }

  switch (world.phase) {
    case 'aim':
      world.power = 0;
      if (input.state.hold) { world.phase = 'charge'; world.power = 0; }
      break;
    case 'charge':
      if (input.state.hold) {
        world.power = clamp(world.power + dt * 78, 0, 100);
      } else {
        // Release: the cast flies to where the power says, sweet or not.
        const landX = clamp(landingAt(world, world.power), 400, 1230);
        world.bobber = { x: rodTip(world).x, y: rodTip(world).y, vx: 0, vy: 0, landX, dip: 0, flight: 0 };
        world.phase = 'flight';
        world.stats.casts += 1;
        sfx(world, 'cast');
      }
      break;
    case 'flight': {
      const b = world.bobber;
      b.flight += dt / 0.85;
      const t = clamp(b.flight, 0, 1);
      b.x = lerp(rodTip(world).x, b.landX, t);
      b.y = lerp(rodTip(world).y, WATER_Y, t) - Math.sin(t * Math.PI) * (150 + world.power);
      if (t >= 1) {
        b.y = WATER_Y;
        sfx(world, 'plip');
        splash(world, b.landX, WATER_Y, 12);
        beginWait(world);
      }
      break;
    }
    case 'wait': {
      const wait = world.wait;
      wait.timer -= dt;
      const approach = 1 - clamp(wait.timer / wait.total, 0, 1);
      wait.shadowX = lerp(wait.shadowX, world.bobber.landX, dt * (0.25 + approach));
      const nibbling = wait.nibbles > 0 && approach > wait.nibbleAt && approach < wait.nibbleAt + 0.09;
      world.bobber.dip = nibbling ? Math.sin(world.time * 26) * 4 + 3 : Math.sin(world.time * 2.4) * 2;
      if (nibbling && !wait.nibbleSounded) { wait.nibbleSounded = true; sfx(world, 'nibble'); }
      if (approach > wait.nibbleAt + 0.12 && wait.nibbles > 0) {
        wait.nibbles -= 1;
        wait.nibbleAt = approach + world.rng.range(0.18, 0.3);
        wait.nibbleSounded = false;
      }
      if (wait.timer <= 0) {
        world.phase = 'bite';
        wait.biteWindow = 0;
        world.bobber.dip = 14;
        sfx(world, 'bite');
        splash(world, world.bobber.landX, WATER_Y, 10);
      }
      break;
    }
    case 'bite': {
      const wait = world.wait;
      wait.biteWindow += dt;
      world.bobber.dip = 14 + Math.sin(world.time * 30) * 3;
      if (wait.biteWindow > 0.85 + world.gear.lure * 0.14) {
        say(world, 'It spat the hook and left.', 'Strike while the bobber is under — a better lure buys time.', 2.6);
        sfx(world, 'escape');
        world.wait = null;
        world.phase = 'aim';
        world.power = 0;
      }
      break;
    }
    case 'fight':
      updateFight(world, input, dt);
      break;
    default:
      break;
  }

  if (world.phase === 'aim' || world.phase === 'wait') maybeEndDay(world);
  if (world.overtime && world.phase === 'aim') maybeEndDay(world);
}

export { clamp, lerp };
