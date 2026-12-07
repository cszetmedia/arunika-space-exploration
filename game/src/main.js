// main.js — Loop Kapal Arunika: state misi, update, gambar.
// Memainkan: thrust (WASD/panah), scan (E/klik), dock di stasiun, peta (M),
// jeda (P), mulai ulang (R). Menang: 5 planet terpindai + target resource
// tercapai + dock di Stasiun Lentera. Kalah: hull 0 atau fuel habis terdampar.
//
// Hook screenshot (?shot=cover|scan|collect|win&seed=N): menyiapkan state
// deterministik agar screenshot bisa diulang persis.

import { VIEW_W, VIEW_H, TIME, STATION, PLANETS, STAR, RESOURCES, SCAN_RANGE, CRYSTAL_VALUE, PROBE, STAR_DANGER_DPS } from './config.js';
import { createShip, updateShip, shipSpeed, distanceTo, isStranded } from './ship.js';
import { seededRandom, createPlanetStates, createAsteroids, updateAsteroids, createCrystals, createComet, updateComet, createFlare, updateFlare, createProbe, starDanger } from './world.js';
import { nearestScannable, resolveScan, logEntry, takeProbe, createScanState, startScan, updateScan } from './scan.js';
import { createInput, bindInput, controlFromInput, clearEdges } from './input.js';
import { ensureAudio, setThrustSound, playScan, playCollect, playDiscovery, playAlarm, playWin, playLose, playDock } from './audio.js';
import {
  initBackground, cameraFor, drawBackground, drawPlanet, drawStar, drawStation,
  drawAsteroids, drawCrystals, drawComet, drawProbe, drawShip, drawTopBar,
  drawChecklist, drawLogPanel, drawMinimap, drawTargetLine, drawScanRange, drawHelp, drawBanner,
  drawScanWindow, drawMapOverlay, drawEndScreen, drawPaused,
} from './render.js';

const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed') || 1);

function freshState() {
  const rng = seededRandom(SEED);
  return {
    t: 0,
    day: TIME.startDay,
    hour: TIME.startHour,
    ship: createShip(),
    planetStates: createPlanetStates(),
    asteroids: createAsteroids(rng),
    crystals: createCrystals(rng),
    comet: createComet(),
    flare: createFlare(),
    probe: createProbe(),
    resources: { he3: 0, kristal: 0, air: 0, logam: 0 },
    log: [logEntry(TIME.startDay, TIME.startHour, 'Berangkat dari Stasiun Lentera. Sistem Lentera menanti.')],
    scanState: createScanState(),
    scanResult: null,
    target: null,
    over: null,
    paused: false,
    showMap: false,
    readyToReturn: false,
    bg: initBackground(rng),
    cam: { x: 3200, y: 2200 },
    hitCooldown: 0,
    lastAlarm: 0,
    flareLogged: false,
  };
}

let game = freshState();
const input = createInput();

function addResource(g, gain) {
  for (const [k, v] of Object.entries(gain)) g.resources[k] = (g.resources[k] || 0) + v;
}

function pushLog(g, text) {
  g.log.push(logEntry(g.day, g.hour, text));
}

function allScanned(g) {
  return g.planetStates.every((s) => s.scanned);
}

function targetsMet(g) {
  return Object.entries(RESOURCES).every(([k, r]) => g.resources[k] >= r.target);
}

function checkReady(g) {
  g.readyToReturn = allScanned(g) && targetsMet(g);
}

/** Dock di stasiun: isi fuel + perbaiki hull; menang bila misi sudah siap. */
function updateDock(g, dt) {
  const d = distanceTo(g.ship, STATION.x, STATION.y);
  const inDock = d < STATION.dockR;
  const wasDocked = g.ship.docked;
  g.ship.docked = inDock && shipSpeed(g.ship) < 60;
  if (g.ship.docked && !wasDocked) playDock();
  if (g.ship.docked) {
    g.ship.fuel = Math.min(100, g.ship.fuel + 25 * dt);
    g.ship.hull = Math.min(100, g.ship.hull + 10 * dt);
    if (g.readyToReturn && !g.over) {
      g.over = 'win';
      playWin();
    }
  }
}

/** Tabrakan asteroid: kurangi hull, dorong kapal menjauh. */
function updateAsteroidHits(g, dt) {
  g.hitCooldown -= dt;
  if (g.hitCooldown > 0) return;
  for (const rock of g.asteroids) {
    const d = Math.hypot(g.ship.x - rock.x, g.ship.y - rock.y);
    if (d < rock.r + 13) {
      g.ship.hull -= 8;
      g.hitCooldown = 1;
      const push = Math.hypot(g.ship.x - rock.x, g.ship.y - rock.y) || 1;
      g.ship.vx += ((g.ship.x - rock.x) / push) * 160;
      g.ship.vy += ((g.ship.y - rock.y) / push) * 160;
      pushLog(g, `Menabrak asteroid di sabuk Lentera, hull -8.`);
      playAlarm();
      break;
    }
  }
}

function update(dt) {
  const g = game;
  if (g.over || g.paused) return;
  g.t += dt;

  // Waktu game berjalan
  g.hour += dt / TIME.secondsPerHour;
  if (g.hour >= 24) {
    g.hour -= 24;
    g.day += 1;
  }

  const ctrl = controlFromInput(input);
  const fuelMul = g.flare.active ? 2 : 1;
  updateShip(g.ship, dt, ctrl, fuelMul);
  setThrustSound(g.ship.thrusting);
  updateAsteroids(g.asteroids, dt);

  // Suar surya
  const prevPhase = g.flare.phase;
  updateFlare(g.flare, dt);
  if (prevPhase !== 'warn' && g.flare.phase === 'warn') {
    pushLog(g, 'Peringatan: suar surya mendekat. Thrust akan boros fuel.');
  }

  // Komet
  updateComet(g.comet, dt, seededRandom(SEED + Math.floor(g.t / 80)));
  if (g.comet.active && !g.comet.collected) {
    const d = Math.hypot(g.ship.x - g.comet.x, g.ship.y - g.comet.y);
    if (d < 70) {
      g.comet.collected = true;
      g.resources.he3 += 6;
      pushLog(g, 'Menangkap ekor komet, +6 Helium-3.');
      playCollect();
    }
  }

  // Sonda tua
  if (!g.probe.taken) {
    const d = Math.hypot(g.ship.x - g.probe.x, g.ship.y - g.probe.y);
    if (d < 70) {
      g.probe.taken = true;
      const r = takeProbe();
      addResource(g, r.yield);
      pushLog(g, r.logText);
      playDiscovery();
    }
  }

  // Kristal melayang
  for (const c of g.crystals) {
    if (c.taken) continue;
    const d = Math.hypot(g.ship.x - c.x, g.ship.y - c.y);
    if (d < 28) {
      c.taken = true;
      g.resources[c.resource] += CRYSTAL_VALUE;
      pushLog(g, `Mengumpulkan Kristal liar, +${CRYSTAL_VALUE} ${RESOURCES[c.resource].name}.`);
      playCollect();
    }
  }

  // Bahaya bintang
  if (starDanger(g.ship.x, g.ship.y)) {
    g.ship.hull -= STAR_DANGER_DPS * dt;
    if (g.t - g.lastAlarm > 2) {
      g.lastAlarm = g.t;
      playAlarm();
    }
  }

  updateDock(g, dt);
  updateAsteroidHits(g, dt);

  // Alarm fuel rendah
  if (g.ship.fuel < 25 && g.t - g.lastAlarm > 3) {
    g.lastAlarm = g.t;
    playAlarm();
  }

  // Scan: E ditekan, atau klik planet dalam jangkauan
  if (input.scanPressed && !g.scanResult) {
    const p = nearestScannable(g.ship, g.planetStates);
    if (p && startScan(g.scanState, p, g.ship)) {
      g.ship.scanTarget = p;
      playScan();
    }
  }
  if (g.scanState.active) {
    const done = updateScan(g.scanState, dt);
    g.ship.scanProgress = g.scanState.t / 1.5;
    if (done) {
      const p = g.scanState.planet;
      const r = resolveScan(p, g.planetStates, g.hour);
      addResource(g, r.yield);
      pushLog(g, r.logText);
      g.scanResult = r;
      g.ship.scanProgress = 0;
      playDiscovery();
      checkReady(g);
    }
  } else {
    g.ship.scanProgress = 0;
  }

  // Klik: tutup jendela scan, atau pilih target / scan planet
  if (input.click) {
    const cx = input.click.x;
    const cy = input.click.y;
    if (g.scanResult) {
      g.scanResult = null;
    } else {
      const wx = cx + g.cam.x - VIEW_W / 2;
      const wy = cy + g.cam.y - VIEW_H / 2;
      let picked = null;
      let bestD = 70;
      for (const p of PLANETS) {
        const d = Math.hypot(wx - p.x, wy - p.y);
        if (d < p.r + 30 && d < bestD + p.r) {
          picked = p;
          bestD = d;
        }
      }
      if (picked) {
        g.target = picked;
        const inRange = Math.hypot(g.ship.x - picked.x, g.ship.y - picked.y) - picked.r < SCAN_RANGE;
        const st = g.planetStates.find((s) => s.id === picked.id);
        if (inRange && st && st.found < 2 && startScan(g.scanState, picked, g.ship)) {
          g.ship.scanTarget = picked;
          playScan();
        }
      }
    }
  }

  // Peta / jeda / mulai ulang
  if (input.mapPressed) g.showMap = !g.showMap;
  if (input.pausePressed) g.paused = !g.paused;

  // Kamera mengikuti kapal
  g.cam = cameraFor(g.ship);

  // Status misi dihitung ulang tiap frame: target bisa tercapai lewat
  // scan, kristal, komet, atau sonda — bukan hanya lewat scan.
  checkReady(g);

  // Kalah?
  if (g.ship.hull <= 0) {
    g.ship.hull = 0;
    g.over = 'hull';
    playLose();
  } else if (isStranded(g.ship) && distanceTo(g.ship, STATION.x, STATION.y) > STATION.dockR) {
    g.over = 'fuel';
    playLose();
  }
}

function draw() {
  const g = game;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  // Saat jendela scan terbuka, geser kamera agar kapal tetap terlihat
  // di kanan jendela (tidak tertutup modal).
  const savedCam = g.cam;
  if (g.scanResult) g.cam = { x: g.cam.x - 230, y: g.cam.y };
  drawBackground(ctx, g.cam, g.bg, g.t);
  drawStar(ctx, g.cam, g.t);
  drawStation(ctx, g.cam, g.t);
  drawAsteroids(ctx, g.asteroids, g.cam);
  drawCrystals(ctx, g.crystals, g.cam, g.t);
  drawComet(ctx, g.comet, g.cam);
  drawProbe(ctx, g.probe, g.cam, g.t);
  for (const p of PLANETS) drawPlanet(ctx, p, g.cam, g.t);
  drawTargetLine(ctx, g);
  drawScanRange(ctx, g);
  drawShip(ctx, g.ship, g.cam, g.t);
  g.cam = savedCam; // kembalikan kamera asli untuk HUD (koordinat layar)
  drawTopBar(ctx, g);
  drawChecklist(ctx, g);
  drawLogPanel(ctx, g);
  drawMinimap(ctx, g);
  drawHelp(ctx);
  drawBanner(ctx, g);
  if (g.scanResult) drawScanWindow(ctx, g);
  if (g.showMap) drawMapOverlay(ctx, g);
  if (g.paused) drawPaused(ctx);
  if (g.over) drawEndScreen(ctx, g);
}

// ---------------------------------------------------------------- hook screenshot

/** Jejak knalpot + api menyala agar kapal terbaca sedang thrust di screenshot. */
function stageThrust(g) {
  g.ship.flame = 1;
  g.ship.thrusting = true;
  g.ship.trail = [];
  for (let i = 1; i <= 16; i++) {
    g.ship.trail.push({
      x: g.ship.x - Math.cos(g.ship.angle) * (24 + i * 13) + Math.sin(i * 2.7) * 4,
      y: g.ship.y - Math.sin(g.ship.angle) * (24 + i * 13) + Math.cos(i * 2.3) * 4,
      life: 0.45 * (1 - i / 20),
      max: 0.45,
    });
  }
}

function applyShot(shot) {
  const g = game;
  g.t = 2.5; // fase kedip bintang/denyut yang enak dilihat, tetap deterministik
  if (shot === 'cover') {
    // Kapal thrust dari stasiun menuju Tirta; Kirana, stasiun, bintang terlihat
    g.ship.x = 3205; g.ship.y = 1895; g.ship.angle = -0.32;
    g.resources = { he3: 10, kristal: 8, air: 6, logam: 4 };
    g.day = 1; g.hour = 10;
    stageThrust(g);
    const kirana = g.planetStates.find((s) => s.id === 'kirana');
    const senja = g.planetStates.find((s) => s.id === 'senja');
    kirana.found = 1; kirana.scanned = true;
    senja.found = 1; senja.scanned = true;
    g.log = [
      logEntry(1, 8, 'Berangkat dari Stasiun Lentera. Sistem Lentera menanti.'),
      logEntry(1, 9, 'Menemukan Kawah Sinar di Kirana, +8 Kristal Kirana.'),
      logEntry(1, 10, 'Memindai Cincin Debu Emas di Senja, +10 Helium-3.'),
      logEntry(1, 10, 'Mengumpulkan Kristal liar, +2 Kristal Kirana.'),
    ];
    g.target = PLANETS.find((p) => p.id === 'tirta');
    g.cam = cameraFor(g.ship);
  } else if (shot === 'scan') {
    // Kapal dekat Senja, jendela scan terbuka, api thrust terlihat di kanan
    g.ship.x = 4080; g.ship.y = 2830; g.ship.angle = Math.PI * 0.6;
    g.resources = { he3: 15, kristal: 8, air: 12, logam: 5 };
    stageThrust(g);
    g.day = 2; g.hour = 19;
    const tirta = g.planetStates.find((s) => s.id === 'tirta');
    tirta.found = 1; tirta.scanned = true;
    const senja = g.planetStates.find((s) => s.id === 'senja');
    senja.found = 1; senja.scanned = true;
    const p = PLANETS.find((pl) => pl.id === 'senja');
    g.scanResult = {
      planet: p,
      site: p.sites[0],
      yield: { he3: 15 },
      bonus: true,
      logText: 'Menemukan Cincin Debu Emas di Senja, +15 Helium-3 (jendela bagus)',
    };
    g.log = [
      logEntry(1, 8, 'Berangkat dari Stasiun Lentera. Sistem Lentera menanti.'),
      logEntry(2, 18, 'Menemukan Danau Tirta di Tirta, +12 Air Tirta.'),
      logEntry(2, 19, 'Menemukan Cincin Debu Emas di Senja, +15 Helium-3 (jendela bagus).'),
    ];
    g.cam = cameraFor(g.ship);
  } else if (shot === 'collect') {
    // Kapal thrust di atas Bara, kristal logam di sekitar, log bertambah
    g.ship.x = 2470; g.ship.y = 2990; g.ship.angle = -Math.PI * 0.32;
    g.resources = { he3: 10, kristal: 12, air: 6, logam: 12 };
    stageThrust(g);
    g.day = 3; g.hour = 3;
    const bara = g.planetStates.find((s) => s.id === 'bara');
    bara.found = 1; bara.scanned = true;
    g.log = [
      logEntry(1, 8, 'Berangkat dari Stasiun Lentera. Sistem Lentera menanti.'),
      logEntry(3, 2, 'Menemukan Kawah Api Abadi di Bara, +10 Logam Bara.'),
      logEntry(3, 3, 'Mengumpulkan Kristal liar, +4 Kristal Kirana.'),
    ];
    g.target = PLANETS.find((p) => p.id === 'bara');
    g.cam = cameraFor(g.ship);
  } else if (shot === 'win') {
    // Layar misi selesai penuh; latar Senja + Mega agar ikon tidak bertumpuk stasiun
    g.ship.x = 4550; g.ship.y = 2680; g.ship.angle = -0.5;
    stageThrust(g);
    g.resources = { he3: 24, kristal: 19, air: 24, logam: 18 };
    for (const s of g.planetStates) { s.found = 2; s.scanned = true; }
    g.log = [
      logEntry(2, 7, 'Menemukan Dataran Pijar di Kirana, +8 Kristal Kirana.'),
      logEntry(2, 19, 'Menemukan Cincin Debu Emas di Senja, +15 Helium-3 (jendela bagus).'),
      logEntry(3, 2, 'Menemukan Kawah Api Abadi di Bara, +10 Logam Bara.'),
      logEntry(3, 3, 'Mengumpulkan Kristal liar, +4 Kristal Kirana.'),
      logEntry(3, 15, 'Menemukan Pusaran Badai di Tirta, +12 Air Tirta.'),
      logEntry(4, 8, 'Menemukan Awan Pusaran Dingin di Mega, +14 Helium-3.'),
      logEntry(4, 9, 'Menemukan Lembah Senja di Senja, +10 Helium-3.'),
      logEntry(4, 11, 'Menemukan Sungai Lava di Bara, +10 Logam Bara — target tercapai!'),
    ];
    g.readyToReturn = true;
    g.over = 'win';
    g.cam = cameraFor(g.ship);
  }
}

// ---------------------------------------------------------------- boot

function boot() {
  const canvas = document.getElementById('game');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  bindInput(input, canvas);
  canvas.addEventListener('pointerdown', () => ensureAudio(), { once: true });
  window.addEventListener('keydown', () => ensureAudio(), { once: true });

  const shot = params.get('shot');
  if (shot) applyShot(shot);

  // Untuk play-test otomatis: state game bisa dibaca dari luar.
  window.__arunika = game;

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (input.restartPressed) {
      game = freshState();
      window.__arunika = game;
      if (shot) applyShot(shot);
    }
    // Mode screenshot: bekukan simulasi agar frame deterministik persis
    // seperti staging (api thrust & jejak tidak sempat padam).
    if (!shot) update(dt);
    draw();
    // Sinyal sekali-pakai dibersihkan SETELAH update membacanya.
    clearEdges(input);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

document.addEventListener('DOMContentLoaded', boot);
