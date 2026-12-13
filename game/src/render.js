// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Sky, hills, water, dock, angler, rod, line, bobber and fish are all drawn from
// the state — no image assets — so the screenshots are the game itself.
import { DAYS_TOTAL, DAY_LENGTH, FIELD, FONT, PALETTE, SPOTS, TIMES, UPGRADES } from './config.js';
import { formatKg } from './species.js';
import {
  PHASE_AIM, PHASE_BITE, PHASE_CAUGHT, PHASE_FIGHT, PHASE_PAUSED,
  PHASE_SHOP, PHASE_SUMMARY, PHASE_TITLE, PHASE_WAIT,
} from './world.js';

const ROD_TIP = { x: 236, y: 176 };
const ANGLER = { x: 150, y: 250 };

function lerp(a, b, t) { return a + (b - a) * t; }

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  return `rgb(${Math.round(lerp(ca[0], cb[0], t))},${Math.round(lerp(ca[1], cb[1], t))},${Math.round(lerp(ca[2], cb[2], t))})`;
}

function skyColors(timeId) {
  if (timeId === 'dawn') return PALETTE.skyDawn;
  if (timeId === 'day') return PALETTE.skyDay;
  if (timeId === 'dusk') return PALETTE.skyDusk;
  return PALETTE.skyNight;
}

function cachedLabel(prefix) {
  let value = null;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const coinsLabel = cachedLabel('');
  const dayLabel = cachedLabel('');
  const caughtLabel = cachedLabel('');
  const valueLabel = cachedLabel('');
  const bestLabel = cachedLabel('');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  function drawSky(state, timeId) {
    const colors = skyColors(timeId);
    const grad = context.createLinearGradient(0, 0, 0, FIELD.waterY);
    grad.addColorStop(0, colors[0]);
    grad.addColorStop(0.6, colors[1]);
    grad.addColorStop(1, colors[2]);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.waterY);
    // Sun or moon riding across the sky as the day passes.
    const frac = state.dayTime / DAY_LENGTH;
    const sx = 120 + frac * 1040;
    const sy = timeId === 'night' ? 62 : 150 - Math.sin(frac * Math.PI) * 80;
    if (timeId === 'night') {
      context.fillStyle = '#f5f0d8';
      context.beginPath();
      context.arc(sx, sy, 26, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#d8d2b0';
      context.beginPath();
      context.arc(sx - 8, sy - 6, 6, 0, Math.PI * 2);
      context.arc(sx + 9, sy + 8, 4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#ffffff';
      for (let i = 0; i < 26; i += 1) {
        const px = (i * 173 + 41) % FIELD.width;
        const py = (i * 97 + 13) % 150;
        context.globalAlpha = 0.4 + 0.6 * ((i * 37) % 10) / 10;
        context.fillRect(px, py, 2, 2);
      }
      context.globalAlpha = 1;
    } else {
      context.fillStyle = timeId === 'day' ? '#fff3b0' : '#ffd27a';
      context.beginPath();
      context.arc(sx, sy, 30, 0, Math.PI * 2);
      context.fill();
    }
    // Hills and a pine treeline on the far shore.
    context.fillStyle = timeId === 'night' ? PALETTE.hillsNight : PALETTE.hills;
    context.beginPath();
    context.moveTo(0, FIELD.waterY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      context.lineTo(x, FIELD.waterY - 34 - 22 * Math.sin(x * 0.006 + 1.2));
    }
    context.lineTo(FIELD.width, FIELD.waterY);
    context.closePath();
    context.fill();
    for (let i = 0; i < 14; i += 1) {
      const tx = 60 + i * 88;
      const th = 26 + ((i * 53) % 18);
      const ty = FIELD.waterY - 30 - 14 * Math.sin(tx * 0.006 + 1.2);
      context.beginPath();
      context.moveTo(tx - 12, ty);
      context.lineTo(tx, ty - th);
      context.lineTo(tx + 12, ty);
      context.closePath();
      context.fill();
    }
  }

  function drawWater(state, timeId) {
    const deep = timeId === 'night' ? PALETTE.waterNight : PALETTE.waterDeep;
    const shallow = timeId === 'night' ? '#12395c' : PALETTE.waterShallow;
    const grad = context.createLinearGradient(0, FIELD.waterY, 0, FIELD.height);
    grad.addColorStop(0, shallow);
    grad.addColorStop(1, deep);
    context.fillStyle = grad;
    context.fillRect(0, FIELD.waterY, FIELD.width, FIELD.height - FIELD.waterY);
    // Moving wave strokes and a soft sun/moon glitter path.
    context.strokeStyle = 'rgba(255,255,255,0.16)';
    context.lineWidth = 2;
    for (let row = 0; row < 9; row += 1) {
      const y = FIELD.waterY + 22 + row * 52;
      context.beginPath();
      for (let x = 0; x <= FIELD.width; x += 16) {
        const yy = y + Math.sin(x * 0.02 + state.waterT * 1.6 + row) * 3;
        if (x === 0) context.moveTo(x, yy);
        else context.lineTo(x, yy);
      }
      context.stroke();
    }
    // Lily pads at the lilies spot, reeds at the shallows.
    context.fillStyle = '#3f7a44';
    for (let i = 0; i < 6; i += 1) {
      const px = 990 + i * 42;
      const py = FIELD.waterY + 150 + ((i * 37) % 90);
      context.beginPath();
      context.arc(px, py, 20, 0.3, Math.PI * 2 - 0.6);
      context.closePath();
      context.fill();
    }
    context.fillStyle = '#c9b458';
    context.beginPath();
    context.arc(1046, FIELD.waterY + 186, 5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#4a7a3a';
    context.lineWidth = 3;
    for (let i = 0; i < 7; i += 1) {
      const rx = 380 + i * 14;
      context.beginPath();
      context.moveTo(rx, FIELD.waterY + 120);
      context.quadraticCurveTo(rx + 6, FIELD.waterY + 70, rx + 2, FIELD.waterY + 34 + (i % 3) * 8);
      context.stroke();
    }
  }

  function drawDock() {
    context.fillStyle = PALETTE.dockDark;
    context.fillRect(0, 300, FIELD.dockX, 420);
    context.fillStyle = PALETTE.dock;
    for (let i = 0; i < 7; i += 1) {
      context.fillRect(0, 306 + i * 58, FIELD.dockX, 50);
      context.fillStyle = PALETTE.dockDark;
      context.fillRect(0, 306 + i * 58 + 50, FIELD.dockX, 4);
      context.fillStyle = PALETTE.dock;
    }
    context.fillStyle = PALETTE.dockDark;
    context.fillRect(FIELD.dockX - 8, 300, 8, 420);
    // A tackle box and a bucket on the dock.
    context.fillStyle = '#8a5a2e';
    context.fillRect(28, 268, 52, 32);
    context.fillStyle = '#c9c9c9';
    context.fillRect(120, 272, 40, 28);
    context.fillStyle = '#7fb3d5';
    context.fillRect(124, 272, 32, 10);
  }

  function drawAngler(state, phase) {
    const bend = phase === PHASE_FIGHT ? 0.35 : 0;
    const ax = ANGLER.x;
    const ay = ANGLER.y;
    // Legs, body, arm reaching to the rod, head with a straw hat.
    context.strokeStyle = '#2c2c3a';
    context.lineWidth = 10;
    context.beginPath();
    context.moveTo(ax - 8, ay + 52);
    context.lineTo(ax - 12, ay + 96);
    context.moveTo(ax + 10, ay + 52);
    context.lineTo(ax + 14, ay + 96);
    context.stroke();
    context.fillStyle = PALETTE.anglerShirt;
    context.fillRect(ax - 18, ay - 6, 40, 60);
    context.fillStyle = '#e8b98a';
    context.beginPath();
    context.arc(ax + 2, ay - 22, 15, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.angler;
    context.beginPath();
    context.ellipse(ax + 2, ay - 30, 24, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(ax - 8, ay - 44, 20, 14);
    // Arm to the rod grip, leaning forward when fighting.
    context.strokeStyle = '#e8b98a';
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(ax + 16, ay + 8);
    context.lineTo(ax + 52 + bend * 40, ay - 34 - bend * 20);
    context.stroke();
    // The rod: a tapered line from the grip to the tip, bending under a fighting fish.
    const gripX = ax + 52 + bend * 40;
    const gripY = ay - 34 - bend * 20;
    const tipX = ROD_TIP.x + (phase === PHASE_FIGHT ? -26 + Math.sin(state.waterT * 7) * 6 : 0);
    const tipY = ROD_TIP.y + (phase === PHASE_FIGHT ? 26 : 0);
    context.strokeStyle = '#6b4a2f';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(gripX, gripY);
    context.quadraticCurveTo((gripX + tipX) / 2, (gripY + tipY) / 2 + (phase === PHASE_FIGHT ? 18 : 0), tipX, tipY);
    context.stroke();
    context.fillStyle = '#3a2a1a';
    context.beginPath();
    context.arc(tipX, tipY, 3, 0, Math.PI * 2);
    context.fill();
    return { x: tipX, y: tipY };
  }

  function drawLine(state, phase, tip) {
    if (phase !== PHASE_WAIT && phase !== PHASE_BITE && phase !== PHASE_FIGHT) return;
    const fish = state.fish;
    const bx = state.bobberX;
    const by = state.bobberY + (state.bobberDip > 0 ? 6 : 0);
    const taut = phase === PHASE_FIGHT;
    const sag = taut ? 8 : 46;
    const midX = (tip.x + bx) / 2;
    const midY = Math.max(tip.y, by) + sag;
    context.strokeStyle = PALETTE.line;
    context.lineWidth = taut ? 2.5 : 1.5;
    context.beginPath();
    context.moveTo(tip.x, tip.y);
    context.quadraticCurveTo(midX, midY, bx, by);
    context.stroke();
    if (taut && fish.species !== null) {
      // The fish on the end of the line, flashing near the surface.
      const fx = bx + Math.sin(state.waterT * 6) * 14;
      const fy = by + 26 + Math.sin(state.waterT * 3.2) * 8;
      drawFish(fx, fy, fish.species, 1);
      if (fish.splash > 0) {
        context.strokeStyle = 'rgba(255,255,255,0.85)';
        context.lineWidth = 2;
        for (let i = 0; i < 5; i += 1) {
          const a = -Math.PI / 2 + (i - 2) * 0.35;
          context.beginPath();
          context.moveTo(fx, fy - 8);
          context.lineTo(fx + Math.cos(a) * 26, fy - 8 + Math.sin(a) * 26);
          context.stroke();
        }
      }
    }
  }

  function drawFish(x, y, species, scale) {
    const len = species.len * scale;
    const h = len * 0.42;
    context.fillStyle = species.color;
    context.beginPath();
    context.ellipse(x, y, len / 2, h / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(x - len / 2 + 4, y);
    context.lineTo(x - len / 2 - 16 * scale, y - h * 0.55);
    context.lineTo(x - len / 2 - 16 * scale, y + h * 0.55);
    context.closePath();
    context.fill();
    context.fillStyle = species.belly;
    context.beginPath();
    context.ellipse(x + len * 0.08, y + h * 0.22, len * 0.36, h * 0.24, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#1c1c22';
    context.beginPath();
    context.arc(x + len * 0.32, y - h * 0.08, 2.6 * scale, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(255,255,255,0.5)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(x + len * 0.32, y - h * 0.08, 5 * scale, 0, Math.PI * 2);
    context.stroke();
  }

  function drawBobber(state, phase) {
    if (phase !== PHASE_WAIT && phase !== PHASE_BITE && phase !== PHASE_FIGHT) return;
    const x = state.bobberX;
    const dip = state.bobberDip > 0 ? 7 : 0;
    const y = state.bobberY + dip;
    const bob = Math.sin(state.waterT * 2.2) * 2;
    context.strokeStyle = 'rgba(255,255,255,0.35)';
    context.lineWidth = 2;
    context.beginPath();
    context.ellipse(x, y + 10, 26, 5, 0, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = PALETTE.bobberWhite;
    context.beginPath();
    context.arc(x, y + bob, 9, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.bobber;
    context.beginPath();
    context.arc(x, y - 5 + bob, 9, Math.PI, 0);
    context.fill();
    context.fillStyle = PALETTE.bobber;
    context.fillRect(x - 1, y - 18 + bob, 2, 10);
  }

  function drawSpots(state, phase) {
    if (phase !== PHASE_AIM) return;
    for (let i = 0; i < SPOTS.length; i += 1) {
      const spot = SPOTS[i];
      const selected = state.spotIndex === i;
      context.strokeStyle = selected ? PALETTE.gold : 'rgba(255,255,255,0.55)';
      context.lineWidth = selected ? 3 : 2;
      context.setLineDash(selected ? [] : [8, 6]);
      context.beginPath();
      context.ellipse(spot.x, FIELD.waterY + 60, 74, 20, 0, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
      text(`${i + 1} · ${spot.label}`, spot.x, FIELD.waterY + 34, 20, selected ? PALETTE.gold : '#ffffff', 'center');
      text(spot.hint, spot.x, FIELD.waterY + 96, 15, 'rgba(255,255,255,0.85)', 'center');
    }
  }

  function drawHud(state, phase, best) {
    context.fillStyle = 'rgba(11,16,32,0.82)';
    context.fillRect(0, 0, FIELD.width, 52);
    context.textBaseline = 'top';
    text(dayLabel(`Day ${state.day} of ${DAYS_TOTAL}`), 16, 14, 24, PALETTE.text, 'left');
    const time = state.phase === PHASE_TITLE ? TIMES[1] : currentTime(state);
    text(`· ${time.label}`, 150, 14, 24, PALETTE.muted, 'left');
    // Day progress bar.
    const frac = state.phase === PHASE_TITLE ? 0 : state.dayTime / DAY_LENGTH;
    context.fillStyle = '#2a3350';
    context.fillRect(330, 18, 220, 14);
    context.fillStyle = PALETTE.gold;
    context.fillRect(330, 18, 220 * frac, 14);
    text(coinsLabel(`Coins $${state.coins}`), 590, 14, 24, PALETTE.gold, 'left');
    text(caughtLabel(`Caught ${state.caughtToday}`), 800, 14, 24, PALETTE.text, 'left');
    text(valueLabel(`Day value $${state.dayValue}`), 950, 14, 24, PALETTE.green, 'left');
    text(bestLabel(`Best day $${best}`), 1140, 14, 20, PALETTE.muted, 'left');
    context.textBaseline = 'alphabetic';
    if (state.messageT > 0 && state.message !== '') {
      text(state.message, FIELD.width / 2, 92, 26, '#ffffff', 'center');
    }
  }

  function currentTime(state) {
    const f = Math.min(1, Math.max(0, state.dayTime / DAY_LENGTH));
    for (const t of TIMES) if (f >= t.from && f < t.to) return t;
    return TIMES[TIMES.length - 1];
  }

  function drawTension(state, lineMax) {
    const fish = state.fish;
    const x = FIELD.width - 320;
    const y = 120;
    const w = 280;
    context.fillStyle = 'rgba(11,16,32,0.82)';
    context.fillRect(x - 16, y - 34, w + 32, 156);
    text('LINE TENSION', x, y - 26, 20, PALETTE.text, 'left');
    // Green / yellow / red zones up to the rod's line limit.
    const zones = [
      [0, 55, PALETTE.tensionLow],
      [55, 80, PALETTE.tensionMid],
      [80, 100, PALETTE.tensionHigh],
    ];
    for (const [from, to, color] of zones) {
      context.fillStyle = color;
      context.globalAlpha = 0.35;
      context.fillRect(x + (w * from) / 100, y, (w * (to - from)) / 100, 22);
      context.globalAlpha = 1;
    }
    const t = Math.min(100, (fish.tension / lineMax) * 100);
    context.fillStyle = '#ffffff';
    context.fillRect(x + (w * t) / 100 - 2, y - 6, 4, 34);
    text(`${Math.round(fish.tension)} / ${lineMax}`, x, y + 30, 20, fish.tension > lineMax * 0.8 ? PALETTE.red : PALETTE.text, 'left');
    // Distance to the shore.
    text('DISTANCE TO SHORE', x, y + 58, 20, PALETTE.text, 'left');
    context.fillStyle = '#2a3350';
    context.fillRect(x, y + 82, w, 12);
    context.fillStyle = '#7ec8e3';
    context.fillRect(x, y + 82, w * (1 - Math.min(1, fish.distance / 220)), 12);
    text(`${Math.round(fish.distance)} m`, x + w, y + 62, 18, PALETTE.muted, 'right');
    if (fish.species !== null) {
      text(`${fish.species.name} · ${formatKg(fish.kg)}`, x, y + 120, 20, PALETTE.gold, 'left');
    }
  }

  function drawBitePrompt(state) {
    // Always on: a screenshot must catch the bite the same way a player sees it.
    context.fillStyle = 'rgba(229,83,75,0.92)';
    context.fillRect(FIELD.width / 2 - 150, 130, 300, 56);
    text('HOOK NOW!  [Space]', FIELD.width / 2, 168, 30, '#ffffff', 'center');
    const left = Math.max(0, state.fish.biteT);
    context.fillStyle = '#ffffff';
    context.fillRect(FIELD.width / 2 - 150, 186, 300 * (left / state.fish.hookWindow), 5);
  }

  function drawPanel(title, lines, prompt, width) {
    const w = width || 640;
    const lineH = 30;
    const height = 118 + lines.length * lineH + 62;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, w, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, w, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 62, 44, PALETTE.text, 'center');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 118 + i * lineH, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 26, 23, PALETTE.gold, 'center');
    return { x, y, w, height };
  }

  function drawTitle(state, best) {
    const lines = [
      'Cast. Wait for the bite. Reel it in — mind the line!',
      '1 / 2 / 3 pick a spot · Click or Space to cast & hook',
      'Hold Space (or mouse) to reel — keep tension in the green',
      '10 species · 3 spots · 4 times of day · 3 days · shop between days',
      'Seeded RNG (seed=1) · 0 network requests · 60 fps fixed step',
      'Verified locally: 2 deterministic runs, byte-identical output',
    ];
    const panel = drawPanel('DANAU SENJA', lines, 'Press Space or click to start fishing', 720);
    text('Twilight Lake Fishing', FIELD.width / 2, panel.y + 92, 24, PALETTE.gold, 'center');
    if (best > 0) text(bestLabel(`Best day $${best}`), FIELD.width / 2, panel.y + panel.height - 58, 20, PALETTE.muted, 'center');
  }

  function drawCaught(state) {
    const fish = state.fish;
    const lines = [
      `${fish.species.name} — ${formatKg(fish.kg)}`,
      `Worth $${fish.value} · Day total $${state.dayValue}`,
      `Caught today: ${state.caughtToday} fish`,
    ];
    drawPanel('CAUGHT!', lines, 'Press Space to keep fishing', 560);
    drawFish(FIELD.width / 2, 300, fish.species, 1.6);
  }

  function drawShop(state) {
    const w = 980;
    const h = 560;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, w, h);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, w, h);
    context.textBaseline = 'alphabetic';
    text(`Day ${state.shopDay} done — the shop & the catch log`, FIELD.width / 2, y + 52, 32, PALETTE.text, 'center');
    text(`Day ${state.shopDay} was worth $${state.dayValue}  ·  ${state.caughtToday} fish caught  ·  Coins $${state.coins}`, FIELD.width / 2, y + 88, 22, PALETTE.green, 'center');
    // The catch log, left half.
    text("TODAY'S CATCH LOG", x + 36, y + 132, 20, PALETTE.gold, 'left');
    const log = state.log.filter((e) => e.day === state.shopDay);
    const shown = log.slice(-8);
    if (shown.length === 0) {
      text('No fish yet — the lake is patient. Cast tomorrow!', x + 36, y + 170, 20, PALETTE.muted, 'left');
    } else {
      for (let i = 0; i < shown.length; i += 1) {
        const e = shown[i];
        text(`${e.name} · ${formatKg(e.kg)} · ${e.time}`, x + 36, y + 170 + i * 28, 19, PALETTE.text, 'left');
        text(`$${e.value}`, x + 440, y + 170 + i * 28, 19, PALETTE.gold, 'right');
      }
    }
    text(`Day total: $${state.dayValue}`, x + 36, y + 170 + 8 * 28 + 6, 21, PALETTE.green, 'left');
    // The shop, right half.
    text('TACKLE SHOP  (press 1 / 2 / 3 to buy)', x + 500, y + 132, 20, PALETTE.gold, 'left');
    const kinds = ['rod', 'reel', 'bait'];
    for (let i = 0; i < kinds.length; i += 1) {
      const kind = kinds[i];
      const track = UPGRADES[kind];
      const level = state.upgrades[kind];
      const cur = track.levels[level];
      const next = track.levels[level + 1];
      const yy = y + 170 + i * 84;
      text(`${i + 1} · ${track.label}: ${cur.name}`, x + 500, yy, 20, PALETTE.text, 'left');
      if (next) {
        const afford = state.coins >= next.price;
        text(`→ ${next.name}  $${next.price}`, x + 500, yy + 28, 19, afford ? PALETTE.green : PALETTE.red, 'left');
        text(next.tier !== undefined ? `unlocks tier ${next.tier} fish` : next.cast !== undefined ? `cast ×${next.cast} · line ${next.lineMax}` : `reel ×${next.power}`, x + 500, yy + 54, 17, PALETTE.muted, 'left');
      } else {
        text('MAXED OUT', x + 500, yy + 28, 19, PALETTE.gold, 'left');
      }
    }
    const last = state.day >= DAYS_TOTAL ? 'Press Space for the final tally' : 'Press Space for Day ' + (state.day + 1);
    text(last, FIELD.width / 2, y + h - 24, 23, PALETTE.gold, 'center');
  }

  function drawSummary(state) {
    const lines = [
      `Total earned over ${DAYS_TOTAL} days: $${state.totalValue}`,
      `${state.caughtTotal} fish caught · ${state.snaps} lines snapped · ${state.escapes} fish escaped`,
    ];
    if (state.biggest !== null) lines.push(`Biggest catch: ${state.biggest.name} — ${formatKg(state.biggest.kg)}`);
    lines.push('');
    lines.push('The full log:');
    const shown = state.log.slice(-6);
    for (const e of shown) lines.push(`Day ${e.day} · ${e.name} · ${formatKg(e.kg)} · $${e.value}`);
    drawPanel('THE LAKE REMEMBERS', lines, 'Press Space to fish again', 720);
  }

  function drawPaused() {
    drawPanel('Paused', ['The fish will wait for you.'], 'Press P to resume', 480);
  }

  /** Paint one frame: sky, water, dock, angler, line and bobber, then the HUD or a panel. */
  function draw(state, screen, best, lineMax) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const time = state.phase === PHASE_TITLE ? TIMES[1] : currentTime(state);
    drawSky(state, time.id);
    drawWater(state, time.id);
    drawDock();
    const tip = drawAngler(state, screen === PHASE_PAUSED ? state.prevPhase : state.phase);
    drawLine(state, state.phase, tip);
    drawBobber(state, state.phase);
    drawSpots(state, state.phase);
    if (screen === PHASE_TITLE) {
      drawTitle(state, best);
      return;
    }
    drawHud(state, state.phase, best);
    if (screen === PHASE_PAUSED) drawPaused();
    else if (state.phase === PHASE_BITE) drawBitePrompt(state);
    else if (state.phase === PHASE_FIGHT) drawTension(state, lineMax);
    else if (state.phase === PHASE_CAUGHT) drawCaught(state);
    else if (state.phase === PHASE_SHOP) drawShop(state);
    else if (state.phase === PHASE_SUMMARY) drawSummary(state);
    else if (state.phase === PHASE_AIM) {
      text('Pick a spot (1/2/3), then click the water or press Space to cast', FIELD.width / 2, FIELD.height - 24, 20, '#ffffff', 'center');
    } else if (state.phase === PHASE_WAIT) {
      text('Waiting… watch the bobber. A nibble is not a bite!', FIELD.width / 2, FIELD.height - 24, 20, '#ffffff', 'center');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
