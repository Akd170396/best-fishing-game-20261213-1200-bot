// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps,
// and the renderer and HUD paint what is there. ?seed=N replays the same week;
// ?shot=fight|title|catch|shop stages that scene, paints it, and sets window.__shotReady.

import { STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createWorld, updateWorld } from './world.js';
import { createRenderer } from './render.js';
import { drawHud } from './hud.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const world = createWorld(createRandom(seed), shot ? null : audio);
const input = createInput(canvas, VIEW);
const renderer = createRenderer(canvas);

function paint() {
  renderer.draw(world);
  drawHud(renderer.ctx, world);
}

if (shot && stageShot(world, shot)) {
  paint();
  paint();
  window.__shotReady = true;
} else {
  let last = performance.now();
  let accumulator = 0;
  let announced = '';
  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      updateWorld(world, input, STEP);
      accumulator -= STEP;
    }
    paint();
    const line = world.message ? world.message.text
      : world.phase === 'bite' ? 'A fish is biting. Strike now.'
        : world.phase === 'fight' ? 'A fish is on the line.'
          : '';
    if (line !== announced) { announced = line; status.textContent = line; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
