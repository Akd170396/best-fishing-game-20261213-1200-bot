// The four screenshot scenes behind ?shot=fight|title|catch|shop. Each stages a real world —
// same state, same renderer, same HUD a player sees — at the moment that shows the game best:
// a sailfish leaping on a singing line beside the day's counted log, the title at dawn, a
// prism trout landed and priced, and the harbour shop after a day that was worth having.

import { SPECIES } from './config.js';
import { SCREEN, WATER_Y, dayLength } from './world.js';

function species(id) { return SPECIES.find((s) => s.id === id); }

function setHour(world, hour) {
  world.dayElapsed = ((hour - 6) / 16) * dayLength(world);
}

function logEntry(id, kg, value, kept = true) {
  return { species: species(id), kg, value, kept, cleanHook: false, hour: '18:02', spot: 'Ember Reef' };
}

function spray(world, x, count) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x: x + world.rng.range(-46, 46), y: WATER_Y - world.rng.range(0, 66),
      vx: world.rng.range(-70, 70), vy: world.rng.range(-160, -30),
      life: 0.9, age: world.rng.range(0, 0.4), size: world.rng.range(1.8, 4.4),
      colour: '#dff4ff', gravity: 520,
    });
  }
  world.ripples.push({ x, y: WATER_Y + 5, r: 44, age: 0.5, life: 1.8 });
  world.ripples.push({ x, y: WATER_Y + 5, r: 88, age: 0.9, life: 1.8 });
}

/** A day already worth 443 coins, and the fish that might ruin it. */
function stageFight(world) {
  world.screen = SCREEN.PLAY;
  world.spotIndex = 2;
  world.unlocked = [true, true, true, false];
  world.gear = { rod: 2, line: 2, lure: 2, cooler: 1, lantern: 1 };
  world.day = 4;
  setHour(world, 18.35);
  world.coins = 720;
  world.totalEarned = 1046;
  world.dayEarned = 443;
  world.goodwill = 3;
  world.catchesToday = [
    logEntry('perch', 0.9, 18), logEntry('dace', 0.7, 17), logEntry('mackerel', 1.6, 64),
    logEntry('grouper', 3.8, 220), logEntry('sprat', 0.4, 6), logEntry('trout', 1.4, 118),
    logEntry('catfish', 2.6, 0, false),
  ];
  world.journal = { perch: 4, dace: 3, mackerel: 2, grouper: 1, sprat: 6, trout: 1, catfish: 2, pike: 1 };
  world.phase = 'fight';
  world.panel = 'log';
  world.fight = {
    species: species('sailfish'), kg: 9.4, dist: 56, stamina: 58, tension: 97,
    state: 'run', stateTimer: 1.4, leanDir: 1, slack: 0, over: 0,
    x: 786, y: WATER_Y - 58, leap: 0.46, reaction: 0.21, cleanHook: true,
  };
  world.banner = { text: "IT'S RUNNING — ease off!", colour: '#ff9d7d' };
  world.message = null;
  spray(world, 786, 42);
}

function stageTitle(world) {
  world.screen = SCREEN.TITLE;
  world.spotIndex = 0;
  setHour(world, 7.1);
}

function stageCatch(world) {
  world.screen = SCREEN.PLAY;
  world.spotIndex = 3;
  world.unlocked = [true, true, true, true];
  world.gear = { rod: 3, line: 2, lure: 3, cooler: 2, lantern: 2 };
  world.day = 6;
  setHour(world, 17.6);
  world.coins = 1150;
  world.totalEarned = 1386;
  world.dayEarned = 371;
  world.goodwill = 5;
  world.catchesToday = [
    logEntry('lantern', 0.5, 33), logEntry('eel', 1.9, 118), logEntry('mackerel', 1.2, 48),
    logEntry('grouper', 2.9, 168), logEntry('sprat', 0.3, 4),
  ];
  world.journal = { lantern: 2, eel: 1, mackerel: 3, grouper: 2, sprat: 8, perch: 4, trout: 1, ray: 1 };
  world.phase = 'caught';
  world.caught = { species: species('trout'), kg: 2.18, value: 211, cleanHook: true, count: 6 };
  world.message = null;
  spray(world, 362, 26);
}

function stageShop(world) {
  world.screen = SCREEN.SHOP;
  world.spotIndex = 2;
  world.unlocked = [true, true, true, false];
  world.gear = { rod: 2, line: 1, lure: 2, cooler: 1, lantern: 2 };
  world.day = 4;
  setHour(world, 20.4);
  world.coins = 864;
  world.totalEarned = 1214;
  world.dayEarned = 499;
  world.catchesToday = [
    logEntry('perch', 0.8, 16), logEntry('mackerel', 1.8, 72), logEntry('grouper', 4.4, 255),
    logEntry('dace', 0.6, 14), logEntry('lantern', 0.4, 26), logEntry('sprat', 0.3, 4),
    logEntry('trout', 1.1, 92), logEntry('catfish', 1.7, 0, false), logEntry('perch', 1.0, 20),
  ];
  world.shopIndex = 1;
  world.shopNextDay = true;
  world.message = null;
}

export function stageShot(world, name) {
  if (name === 'fight') stageFight(world);
  else if (name === 'title') stageTitle(world);
  else if (name === 'catch') stageCatch(world);
  else if (name === 'shop') stageShop(world);
  else return false;
  world.time = 12.5;
  return true;
}
