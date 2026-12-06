// world.js — Sistem Lentera: planet, sabuk asteroid, kristal, komet, suar surya,
// sonda tua. Semua penempatan memakai RNG berbiji agar scene screenshot bisa diulang
// persis dengan ?seed=.

import { PLANETS, ASTEROID_BELT, STAR, PROBE, COMET, FLARE } from './config.js';

/** RNG sederhana berbiji (mulberry32) — deterministik untuk scene screenshot. */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Status planet: situs mana yang sudah ditemukan (0, 1, atau 2). */
export function createPlanetStates() {
  return PLANETS.map((p) => ({ id: p.id, found: 0, scanned: false }));
}

/** Sabuk asteroid: posisi, ukuran, bentuk tak beraturan, putaran pelan. */
export function createAsteroids(rng) {
  const rocks = [];
  for (let i = 0; i < ASTEROID_BELT.count; i++) {
    const a = rng() * Math.PI * 2;
    const r = ASTEROID_BELT.innerR + rng() * (ASTEROID_BELT.outerR - ASTEROID_BELT.innerR);
    const verts = [];
    const n = 7 + Math.floor(rng() * 4);
    for (let k = 0; k < n; k++) {
      verts.push(0.7 + rng() * 0.6);
    }
    rocks.push({
      x: ASTEROID_BELT.centerX + Math.cos(a) * r,
      y: ASTEROID_BELT.centerY + Math.sin(a) * r,
      r: 8 + rng() * 22,
      verts,
      rot: rng() * Math.PI * 2,
      spin: (rng() - 0.5) * 0.25,
      shade: 0.55 + rng() * 0.45,
    });
  }
  return rocks;
}

/** Kristal melayang: 3 di dekat tiap planet, memberi resource planet itu. */
export function createCrystals(rng) {
  const out = [];
  for (const p of PLANETS) {
    for (let i = 0; i < 3; i++) {
      const a = rng() * Math.PI * 2;
      const d = p.r + 90 + rng() * 150;
      out.push({
        x: p.x + Math.cos(a) * d,
        y: p.y + Math.sin(a) * d,
        resource: p.resource,
        taken: false,
        phase: rng() * Math.PI * 2,
      });
    }
  }
  return out;
}

/** Sabuk asteroid berputar pelan mengorbit bintang (drift visual). */
export function updateAsteroids(rocks, dt) {
  for (const rock of rocks) {
    rock.rot += rock.spin * dt;
    const dx = rock.x - ASTEROID_BELT.centerX;
    const dy = rock.y - ASTEROID_BELT.centerY;
    const r = Math.hypot(dx, dy);
    const a = Math.atan2(dy, dx) + dt * 0.008;
    rock.x = ASTEROID_BELT.centerX + Math.cos(a) * r;
    rock.y = ASTEROID_BELT.centerY + Math.sin(a) * r;
  }
}

/** Komet: muncul berkala, melintas lurus melintasi sistem. */
export function createComet() {
  return { active: false, x: 0, y: 0, vx: 0, vy: 0, timer: 25, collected: false };
}

export function updateComet(comet, dt, rng) {
  comet.timer -= dt;
  if (!comet.active && comet.timer <= 0) {
    // Muncul dari satu tepi, melintas ke tepi seberang
    const fromLeft = rng() > 0.5;
    const y = 600 + rng() * 3200;
    comet.active = true;
    comet.collected = false;
    comet.x = fromLeft ? -100 : 6500;
    comet.y = y;
    const dir = fromLeft ? 1 : -1;
    comet.vx = dir * COMET.speed;
    comet.vy = (rng() - 0.5) * 90;
    comet.timer = COMET.period;
  }
  if (comet.active) {
    comet.x += comet.vx * dt;
    comet.y += comet.vy * dt;
    if (comet.x < -200 || comet.x > 6600 || comet.y < -200 || comet.y > 4600) {
      comet.active = false;
    }
  }
}

/** Suar surya: siklus peringatan lalu aktif (fuel boros x2). */
export function createFlare() {
  return { phase: 'idle', timer: 45, active: false };
}

export function updateFlare(flare, dt) {
  flare.timer -= dt;
  if (flare.phase === 'idle' && flare.timer <= 0) {
    flare.phase = 'warn';
    flare.timer = FLARE.warn;
  } else if (flare.phase === 'warn' && flare.timer <= 0) {
    flare.phase = 'active';
    flare.active = true;
    flare.timer = FLARE.duration;
  } else if (flare.phase === 'active' && flare.timer <= 0) {
    flare.phase = 'idle';
    flare.active = false;
    flare.timer = FLARE.period;
  }
}

/** Sonda tua: satu kali diambil saat kapal cukup dekat. */
export function createProbe() {
  return { x: PROBE.x, y: PROBE.y, taken: false };
}

/** Bintang Lentera: zona bahaya di dekatnya mengikis hull. */
export function starDanger(shipX, shipY) {
  const d = Math.hypot(shipX - STAR.x, shipY - STAR.y);
  return d < STAR.dangerR;
}
