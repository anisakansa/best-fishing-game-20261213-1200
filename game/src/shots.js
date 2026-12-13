// The screenshot scenes behind ?shot=start|cast|fight|shop. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (cast at a spot, hook on the bite, hold the reel while tension is safe), so the frame is
// what a real game looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import {
  PHASE_AIM, PHASE_BITE, PHASE_CAUGHT, PHASE_FIGHT, PHASE_SHOP,
  PHASE_SUMMARY, PHASE_TITLE, PHASE_WAIT,
} from './world.js';

const START_SECONDS = 5;
const MAX_STEPS = 60000;
/** The shop scene rotates spots for a varied log; other scenes hold their chosen spot. */
let rotateSpots = false;

/** One autopilot decision: what the input looks like for this step. */
function autopilot(state) {
  const input = { cast: false, hook: false, reel: false, confirm: false, spot: -1 };
  if (state.phase === PHASE_AIM) {
    // Rotate spots so a full day's log shows the lake's variety, not one spot.
    if (rotateSpots) input.spot = state.casts % 3;
    input.cast = true;
  } else if (state.phase === PHASE_BITE) {
    input.hook = true;
  } else if (state.phase === PHASE_FIGHT) {
    // Reel while tension is safe, ease off near the rod's limit.
    input.reel = state.fish.tension < 58;
  } else if (state.phase === PHASE_CAUGHT) {
    input.confirm = true;
  }
  return input;
}

/** Step the world until `done(state)` is true or the step budget runs out. */
function runUntil(world, done) {
  for (let i = 0; i < MAX_STEPS; i += 1) {
    world.step(STEP, autopilot(world.state));
    if (done(world.state)) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. start: the title over a living lake. cast: the bobber down, a bite
 * flashing HOOK NOW. fight: mid-fight, line taut, a fish on the end of it. shop: the
 * day done, the log and the shop with the day's worth.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'cast' && name !== 'fight' && name !== 'shop') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { cast: false, hook: false, reel: false, confirm: false, spot: -1 });
    return { screen: PHASE_TITLE, best: 0 };
  }
  world.startDay();
  if (name === 'cast') {
    world.state.spotIndex = 1;
    runUntil(world, (s) => s.phase === PHASE_BITE);
    return { screen: PHASE_WAIT, best: 0 };
  }
  if (name === 'fight') {
    world.state.spotIndex = 2;
    runUntil(world, (s) => s.phase === PHASE_FIGHT && s.fish.distance < 110);
    return { screen: PHASE_FIGHT, best: 0 };
  }
  // shop: fish the whole first day on autopilot, then the shop opens.
  rotateSpots = true;
  runUntil(world, (s) => s.phase === PHASE_SHOP || s.phase === PHASE_SUMMARY);
  rotateSpots = false;
  return { screen: PHASE_SHOP, best: world.state.dayValue };
}
