// ship.js — Kapal Arunika: gerak thrust + drift, bahan bakar, lambung.
// Fisika sederhana: thrust menambah kecepatan searah hidung kapal, drift
// mempertahankan kecepatan (inersia terlihat), tidak ada gesekan ruang.

import { SHIP, WORLD_W, WORLD_H, BRAKE_DRAIN, BRAKE_DECEL } from './config.js';

/** Buat kapal baru di dekat stasiun, menghadap ke Kirana. */
export function createShip() {
  return {
    x: 3200,
    y: 1490, // di luar radius dock stasiun (190 dari pusat stasiun) agar bisa langsung thrust
    vx: 0,
    vy: 0,
    angle: Math.PI * 0.75, // menghadap barat-daya, ke arah Kirana
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    thrusting: false,
    turning: 0, // -1 kiri, +1 kanan
    flame: 0, // 0..1, untuk animasi api thrust
    docked: false,
    trail: [], // partikel knalpot (x, y, life)
  };
}

/**
 * Majukan kapal satu langkah dt.
 * @param {object} ship
 * @param {number} dt detik
 * @param {object} ctrl { thrust, turn } dari input
 * @param {number} fuelDrainMul pengali boros fuel (suar surya = 2)
 * @returns {object} info langkah ini: { usedFuel }
 */
export function updateShip(ship, dt, ctrl, fuelDrainMul) {
  let usedFuel = 0;
  ship.thrusting = false;
  ship.turning = ctrl.turn;

  if (ctrl.turn !== 0) {
    ship.angle += ctrl.turn * SHIP.turnRate * dt;
  }

  if (ctrl.thrust && ship.fuel > 0) {
    // Thrust memutus dock (kapal berangkat dari stasiun)
    ship.docked = false;
    const drain = SHIP.fuelDrain * fuelDrainMul * dt;
    const real = Math.min(drain, ship.fuel);
    ship.fuel -= real;
    usedFuel = real;
    ship.thrusting = true;
    ship.vx += Math.cos(ship.angle) * SHIP.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrustAccel * dt;
    ship.flame = Math.min(1, ship.flame + dt * 8);
    // Partikel knalpot di ekor kapal
    const bx = ship.x - Math.cos(ship.angle) * 20;
    const by = ship.y - Math.sin(ship.angle) * 20;
    ship.trail.push({ x: bx, y: by, life: 0.45, max: 0.45 });
  } else {
    ship.flame = Math.max(0, ship.flame - dt * 6);
  }

  // Rem (tombol S): retro-thruster meredam drift, boros fuel sedikit
  if (ctrl.brake && ship.fuel > 0 && !ship.docked) {
    const drain = Math.min(BRAKE_DRAIN * dt, ship.fuel);
    ship.fuel -= drain;
    usedFuel += drain;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 0) {
      const dec = Math.min(BRAKE_DECEL * dt, speed);
      ship.vx -= (ship.vx / speed) * dec;
      ship.vy -= (ship.vy / speed) * dec;
    }
  }

  // Drift yang sudah nyaris berhenti benar-benar berhenti (tidak merayap)
  if (!ctrl.thrust && !ctrl.brake) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed < 2) {
      ship.vx = 0;
      ship.vy = 0;
    }
  }

  // Batasi kecepatan
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Pantul lembut di tepi dunia
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_W - 40) { ship.x = WORLD_W - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_H - 40) { ship.y = WORLD_H - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Usia partikel knalpot
  for (const p of ship.trail) p.life -= dt;
  ship.trail = ship.trail.filter((p) => p.life > 0);

  return { usedFuel };
}

/** Kecepatan kapal saat ini. */
export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

/** Jarak kapal ke sebuah titik. */
export function distanceTo(ship, x, y) {
  return Math.hypot(ship.x - x, ship.y - y);
}

/** Kapal sudah kehabisan fuel dan nyaris berhenti (terdampar). */
export function isStranded(ship) {
  return ship.fuel <= 0 && shipSpeed(ship) < 6;
}
