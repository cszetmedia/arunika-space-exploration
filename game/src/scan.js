// scan.js — Pemindaian planet, penemuan situs, dan Log Penemuan.
// Scan butuh kapal dalam jangkauan + waktu SCAN_TIME; hasilnya masuk log
// dengan waktu game, dan menambah resource.

import { PLANETS, SCAN_RANGE, SCAN_TIME, SCAN_FUEL_COST, SCAN_BONUS_MULT, RESOURCES, PROBE } from './config.js';

/** Planet terdekat yang bisa dipindai dari posisi kapal (atau null). */
export function nearestScannable(ship, planetStates) {
  let best = null;
  let bestD = Infinity;
  for (const p of PLANETS) {
    const st = planetStates.find((s) => s.id === p.id);
    if (st && st.found >= 2) continue; // kedua situs sudah ditemukan
    const d = Math.hypot(ship.x - p.x, ship.y - p.y) - p.r;
    if (d < SCAN_RANGE && d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

/** Apakah jam game saat ini masuk jendela scan bagus planet itu? */
export function inGoodWindow(planet, hour) {
  const [a, b] = planet.goodWindow;
  return hour >= a && hour < b;
}

/**
 * Selesaikan satu scan: temukan situs berikutnya di planet.
 * @returns hasil scan { planet, site, yield, bonus, logText }
 */
export function resolveScan(planet, planetStates, hour) {
  const st = planetStates.find((s) => s.id === planet.id);
  const site = planet.sites[st.found];
  const bonus = inGoodWindow(planet, hour);
  const mult = bonus ? SCAN_BONUS_MULT : 1;
  const gain = {};
  for (const [k, v] of Object.entries(site.yield)) {
    gain[k] = Math.round(v * mult);
  }
  st.found += 1;
  if (st.found >= 1) st.scanned = true;
  const gainText = Object.entries(gain)
    .map(([k, v]) => `+${v} ${RESOURCES[k].name}`)
    .join(', ');
  const logText = `Menemukan ${site.name} di ${planet.name}, ${gainText}${bonus ? ' (jendela bagus)' : ''}`;
  return { planet, site, yield: gain, bonus, logText };
}

/** Satu entri log: { day, hour, text }. */
export function logEntry(day, hour, text) {
  return { day, hour, text };
}

/** Format waktu log: "H1 08:00". */
export function fmtTime(day, hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `H${day} ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Ambil sonda tua: sekali saja, beri resource + log. */
export function takeProbe() {
  return {
    logText: `Menemukan Sonda Tua di ujung sistem, +${PROBE.yield.he3} Helium-3, +${PROBE.yield.kristal} Kristal Kirana`,
    yield: { ...PROBE.yield },
  };
}

/** Biaya scan dalam fuel; false bila fuel tidak cukup. */
export function canAffordScan(ship) {
  return ship.fuel >= SCAN_FUEL_COST;
}

/** Keadaan scan yang sedang berjalan (progress ring). */
export function createScanState() {
  return { active: false, planet: null, t: 0 };
}

export function startScan(scanState, planet, ship) {
  if (!canAffordScan(ship)) return false;
  ship.fuel -= SCAN_FUEL_COST;
  scanState.active = true;
  scanState.planet = planet;
  scanState.t = 0;
  return true;
}

export function updateScan(scanState, dt) {
  if (!scanState.active) return false;
  scanState.t += dt;
  if (scanState.t >= SCAN_TIME) {
    scanState.active = false;
    return true; // selesai — panggil resolveScan
  }
  return false;
}
