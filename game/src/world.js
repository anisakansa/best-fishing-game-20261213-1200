// The game's rules and state, with no drawing and no browser in it: the lake, the day clock,
// the spots, the bite, the reel-in fight with line tension, the catch log, the shop and the
// three-day campaign. step() advances one fixed step and returns what happened as bit flags,
// so the caller can react without the world knowing about screens or sound.
// Nothing here allocates after createWorld returns, and every random draw comes from the
// seeded generator, so the same seed always plays the same day.
import { DAY_LENGTH, DAY_SCALING, DAYS_TOTAL, FIELD, SPOTS, TIMES, UPGRADES } from './config.js';
import { catchValue, pickSpecies, rollWeight } from './species.js';

export const PHASE_TITLE = 'title';
export const PHASE_AIM = 'aim';
export const PHASE_WAIT = 'wait';
export const PHASE_BITE = 'bite';
export const PHASE_FIGHT = 'fight';
export const PHASE_CAUGHT = 'caught';
export const PHASE_SHOP = 'shop';
export const PHASE_SUMMARY = 'summary';
export const PHASE_PAUSED = 'paused';

export const EVENT_BITE = 1;
export const EVENT_NIBBLE = 2;
export const EVENT_CAUGHT = 4;
export const EVENT_SNAP = 8;
export const EVENT_ESCAPE = 16;
export const EVENT_MISS = 32;
export const EVENT_DAY_END = 64;

function timeOfDay(dayTime) {
  const f = Math.min(1, Math.max(0, dayTime / DAY_LENGTH));
  for (const t of TIMES) if (f >= t.from && f < t.to) return t;
  return TIMES[TIMES.length - 1];
}

export function createWorld(random) {
  const state = {
    phase: PHASE_TITLE,
    prevPhase: PHASE_TITLE,
    day: 1,
    dayTime: 0,
    coins: 0,
    dayValue: 0,
    totalValue: 0,
    caughtToday: 0,
    caughtTotal: 0,
    spotIndex: 1,
    castX: 0,
    bobberX: 0,
    bobberY: 0,
    bobberDip: 0,
    waterT: 0,
    fish: null,
    log: [],
    upgrades: { rod: 0, reel: 0, bait: 0 },
    biggest: null,
    message: '',
    messageT: 0,
    casts: 0,
    snaps: 0,
    escapes: 0,
    misses: 0,
    dayOver: false,
    shopDay: 0,
  };

  // The fish on the line, or the one circling the bobber: one object, reused, never reallocated.
  const fish = {
    species: null, kg: 0, value: 0, distance: 0, tension: 0, slack: 0,
    nibblesLeft: 0, waitT: 0, biteT: 0, hookWindow: 0, pullT: 0, stamina: 1,
    splash: 0, depth: 0,
  };
  state.fish = fish;

  function reset() {
    state.phase = PHASE_TITLE;
    state.prevPhase = PHASE_TITLE;
    state.day = 1;
    state.dayTime = 0;
    state.coins = 0;
    state.dayValue = 0;
    state.totalValue = 0;
    state.caughtToday = 0;
    state.caughtTotal = 0;
    state.spotIndex = 1;
    state.castX = 0;
    state.bobberX = 0;
    state.bobberY = 0;
    state.bobberDip = 0;
    state.waterT = 0;
    state.log.length = 0;
    state.upgrades.rod = 0;
    state.upgrades.reel = 0;
    state.upgrades.bait = 0;
    state.biggest = null;
    state.message = '';
    state.messageT = 0;
    state.casts = 0;
    state.snaps = 0;
    state.escapes = 0;
    state.misses = 0;
    state.dayOver = false;
    state.shopDay = 0;
    clearFish();
  }

  function clearFish() {
    fish.species = null;
    fish.kg = 0;
    fish.value = 0;
    fish.distance = 0;
    fish.tension = 0;
    fish.slack = 0;
    fish.nibblesLeft = 0;
    fish.waitT = 0;
    fish.biteT = 0;
    fish.hookWindow = 0;
    fish.pullT = 0;
    fish.stamina = 1;
    fish.splash = 0;
    fish.depth = 0;
  }

  function rodLevel() { return UPGRADES.rod.levels[state.upgrades.rod]; }
  function reelLevel() { return UPGRADES.reel.levels[state.upgrades.reel]; }
  function baitTier() { return UPGRADES.bait.levels[state.upgrades.bait].tier; }

  function setMessage(text, seconds) {
    state.message = text;
    state.messageT = seconds;
  }

  function startDay() {
    state.dayTime = 0;
    state.dayValue = 0;
    state.caughtToday = 0;
    state.dayOver = false;
    state.phase = PHASE_AIM;
    setMessage(`Day ${state.day} — pick a spot, then cast!`, 3);
  }

  function endDay() {
    state.shopDay = state.day;
    setMessage('', 0);
    state.phase = PHASE_SHOP;
    return EVENT_DAY_END;
  }

  function cast() {
    const spot = SPOTS[state.spotIndex];
    const castLen = rodLevel().cast;
    state.castX = spot.x + (random() - 0.5) * 60 * castLen;
    state.bobberX = state.castX;
    state.bobberY = FIELD.waterY + 46 + random() * 90;
    const time = timeOfDay(state.dayTime);
    fish.species = pickSpecies(random, spot.id, time.id, baitTier());
    fish.nibblesLeft = 1 + Math.floor(random() * 3);
    fish.waitT = 1.2 + random() * 2.2;
    fish.biteT = 0;
    fish.depth = 0;
    state.casts += 1;
    state.phase = PHASE_WAIT;
    setMessage('', 0);
  }

  function hook() {
    const species = fish.species;
    if (species === null) {
      // Nothing took the bait yet: reeling in empty-handed.
      state.phase = PHASE_AIM;
      setMessage('Nothing there yet — cast again.', 2);
      return 0;
    }
    fish.kg = rollWeight(random, species);
    fish.value = catchValue(species, fish.kg);
    fish.distance = 90 + species.fight * 22 + random() * 30;
    fish.tension = 30;
    fish.slack = 0;
    fish.pullT = random() * 2;
    fish.stamina = 1;
    fish.splash = 0;
    state.phase = PHASE_FIGHT;
    return 0;
  }

  function loseFish(event, message) {
    clearFish();
    state.phase = PHASE_AIM;
    setMessage(message, 2.5);
    return event;
  }

  function landFish() {
    const species = fish.species;
    const entry = { day: state.day, name: species.name, kg: fish.kg, value: fish.value, time: timeOfDay(state.dayTime).label };
    state.log.push(entry);
    state.coins += fish.value;
    state.dayValue += fish.value;
    state.totalValue += fish.value;
    state.caughtToday += 1;
    state.caughtTotal += 1;
    if (state.biggest === null || fish.kg > state.biggest.kg) state.biggest = { name: species.name, kg: fish.kg };
    state.phase = PHASE_CAUGHT;
    state.messageT = 0;
    return EVENT_CAUGHT;
  }

  function buyUpgrade(kind) {
    const track = UPGRADES[kind];
    const level = state.upgrades[kind];
    if (level >= track.levels.length - 1) return false;
    const price = track.levels[level + 1].price;
    if (state.coins < price) return false;
    state.coins -= price;
    state.upgrades[kind] += 1;
    return true;
  }

  function nextDay() {
    if (state.day >= DAYS_TOTAL) {
      state.phase = PHASE_SUMMARY;
      return;
    }
    state.day += 1;
    startDay();
  }

  /**
   * One fixed step. `input` is { cast, hook, reel, confirm, spot } where cast/hook/confirm
   * are one-shot flags and reel is held. Returns event bit flags for this step.
   */
  function step(dt, input) {
    let events = 0;
    state.waterT += dt;
    if (state.messageT > 0) state.messageT = Math.max(0, state.messageT - dt);
    if (state.bobberDip > 0) state.bobberDip = Math.max(0, state.bobberDip - dt);
    if (fish.splash > 0) fish.splash = Math.max(0, fish.splash - dt);

    if (state.phase === PHASE_TITLE) return events;

    // The day clock runs while fishing; the day ends when the line is free again.
    if (state.phase !== PHASE_SHOP && state.phase !== PHASE_SUMMARY && state.phase !== PHASE_PAUSED) {
      state.dayTime += dt;
      if (state.dayTime >= DAY_LENGTH) {
        state.dayTime = DAY_LENGTH;
        state.dayOver = true;
      }
    }

    switch (state.phase) {
      case PHASE_AIM: {
        if (input.spot >= 0 && input.spot < SPOTS.length) state.spotIndex = input.spot;
        if (state.dayOver) { events |= endDay(); break; }
        if (input.cast) cast();
        break;
      }
      case PHASE_WAIT: {
        fish.waitT -= dt;
        if (fish.waitT <= 0) {
          if (fish.nibblesLeft > 0) {
            fish.nibblesLeft -= 1;
            state.bobberDip = 0.35;
            fish.waitT = 0.7 + random() * 0.9;
            events |= EVENT_NIBBLE;
          } else if (fish.species === null) {
            // Nothing that fits this spot, time and bait lives here: reel in and say so.
            state.phase = PHASE_AIM;
            setMessage('Nothing biting here — try another spot or time of day.', 2.5);
          } else {
            fish.hookWindow = Math.max(0.55, 0.95 - 0.15 * (fish.species === null ? 0 : fish.species.tier - 1));
            fish.biteT = fish.hookWindow;
            state.bobberDip = 1.0;
            state.phase = PHASE_BITE;
            events |= EVENT_BITE;
          }
        }
        if (input.hook) {
          // Impatient: reeled in before the bite.
          events |= loseFish(EVENT_MISS, 'Too soon — the fish spooked!');
          state.misses += 1;
        }
        break;
      }
      case PHASE_BITE: {
        fish.biteT -= dt;
        if (input.hook) {
          events |= hook();
        } else if (fish.biteT <= 0) {
          events |= loseFish(EVENT_MISS, 'Too slow — it took the bait and left!');
          state.misses += 1;
        }
        break;
      }
      case PHASE_FIGHT: {
        const species = fish.species;
        const dayScale = DAY_SCALING[state.day - 1];
        const reel = reelLevel();
        fish.pullT += dt;
        // The fish pulls in bursts: a slow sine swell with sharp runs.
        const pullWave = 0.5 + 0.5 * Math.sin(fish.pullT * 2.1);
        const running = Math.sin(fish.pullT * 5.3) > 0.55;
        const pull = species.fight * dayScale * fish.stamina * (0.35 + pullWave * (running ? 1.3 : 0.5));
        if (input.reel) {
          fish.tension += 16 * reel.power * dt;
          fish.distance -= 18 * reel.power * dt * (fish.tension > 20 ? 1 : 0.35);
        } else {
          fish.tension -= 16 * dt;
        }
        fish.tension += pull * 8 * dt;
        fish.tension = Math.max(0, fish.tension);
        fish.distance += pull * 3 * dt;
        fish.distance = Math.min(220, fish.distance);
        if (fish.tension > 55 && fish.splash <= 0 && random() < dt * 2) fish.splash = 0.5;
        fish.stamina = Math.max(0.4, fish.stamina - dt * 0.03);
        if (fish.tension < 12) {
          fish.slack += dt;
          if (fish.slack > 2.5) {
            state.escapes += 1;
            events |= loseFish(EVENT_ESCAPE, 'Line went slack — the fish slipped off!');
          }
        } else fish.slack = 0;
        if (fish.tension >= rodLevel().lineMax) {
          state.snaps += 1;
          events |= loseFish(EVENT_SNAP, 'SNAP! The line broke under the strain!');
        } else if (fish.distance <= 0) {
          events |= landFish();
        }
        break;
      }
      case PHASE_CAUGHT: {
        if (input.confirm) {
          clearFish();
          if (state.dayOver) events |= endDay();
          else state.phase = PHASE_AIM;
        }
        break;
      }
      case PHASE_SHOP: {
        if (input.spot >= 0 && input.spot < 3) buyUpgrade(['rod', 'reel', 'bait'][input.spot]);
        if (input.confirm) nextDay();
        break;
      }
      case PHASE_SUMMARY:
      case PHASE_PAUSED:
        break;
      default:
        break;
    }
    return events;
  }

  reset();
  return {
    state,
    reset,
    step,
    startDay,
    buyUpgrade,
    nextDay,
    timeOfDay: () => timeOfDay(state.dayTime),
    rodName: () => rodLevel().name,
    reelName: () => reelLevel().name,
    baitName: () => UPGRADES.bait.levels[state.upgrades.bait].name,
    lineMax: () => rodLevel().lineMax,
  };
}
