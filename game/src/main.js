// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// game moves between title, fishing, catch, shop and summary screens, with pause on top.
//
// ?seed=N fixes the day's fish. ?shot=start|cast|fight|shop (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, PHASE_CAUGHT, PHASE_PAUSED, PHASE_SHOP, PHASE_SUMMARY, PHASE_TITLE } from './world.js';
import { ACTION_CAST, ACTION_CONFIRM, ACTION_HOOK, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
// A read handle for automated playtests (and curious players): the live world state.
window.__danau = world;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.lineMax());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = PHASE_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each catch.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    world.startDay();
    accumulator = 0;
    screen = world.state.phase;
    announce(`Day 1. Pick a spot, then cast.`);
  }

  function handleActions() {
    const taken = input.take();
    const actions = taken.actions;
    if (actions & ACTION_PAUSE) {
      if (screen === PHASE_PAUSED) {
        screen = world.state.phase;
        announce('Playing.');
      } else if (screen !== PHASE_TITLE) {
        world.state.prevPhase = world.state.phase;
        world.state.phase = PHASE_PAUSED;
        screen = PHASE_PAUSED;
        announce('Paused.');
      }
      return;
    }
    if (screen === PHASE_PAUSED) return;
    if (actions & ACTION_CONFIRM && (screen === PHASE_TITLE || screen === PHASE_SUMMARY)) {
      startGame();
      return;
    }
    const stepInput = {
      cast: Boolean(actions & ACTION_CAST),
      hook: Boolean(actions & ACTION_HOOK),
      reel: input.reel(),
      confirm: Boolean(actions & ACTION_CONFIRM),
      spot: taken.spot,
    };
    const before = world.state.phase;
    const events = world.step(STEP, stepInput);
    if (world.state.phase !== before) screen = world.state.phase;
    if (events & 4) {
      const f = world.state.fish;
      announce(`Caught a ${f.species.name}, ${f.kg.toFixed(1)} kilograms, worth $${f.value}.`);
    } else if (events & 8) announce('The line snapped!');
    else if (events & 16) announce('The fish slipped off the hook.');
    else if (events & 32) announce('Missed it.');
    else if (events & 64) announce(`Day ${world.state.shopDay} done, worth $${world.state.dayValue}. The shop is open.`);
    if (world.state.phase === PHASE_SUMMARY && world.state.totalValue > best) {
      best = world.state.totalValue;
      saveBest(best);
    }
  }

  function step() {
    handleActions();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (screen === PHASE_PAUSED) {
      // Only the pause toggle runs while paused; the world does not advance.
      handleActions();
    } else if (screen === PHASE_TITLE) {
      step();
    } else {
      while (accumulator >= STEP) {
        step();
        accumulator -= STEP;
      }
    }
    renderer.draw(world.state, screen, best, world.lineMax());
  }

  // Leaving the tab pauses a running game rather than letting the day run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen !== PHASE_TITLE && screen !== PHASE_PAUSED) {
      world.state.prevPhase = world.state.phase;
      world.state.phase = PHASE_PAUSED;
      screen = PHASE_PAUSED;
      announce('Paused.');
    }
  });

  announce('Danau Senja. Press Space or click to start fishing.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
