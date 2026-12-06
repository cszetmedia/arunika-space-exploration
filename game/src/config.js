// config.js — semua konstanta Kapal Arunika: dunia, planet, situs, resource, tuning.
// Satu file satu tugas: file ini hanya data. Tidak ada logika game di sini.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Dunia (satuan dunia; kamera mengikuti kapal)
export const WORLD_W = 6400;
export const WORLD_H = 4400;

// Bintang Lentera di tengah sistem
export const STAR = { x: 3200, y: 2200, r: 150, dangerR: 260, name: 'Lentera' };

// Stasiun Lentera — titik pulang: isi fuel + perbaiki hull
export const STATION = { x: 3200, y: 1680, r: 46, dockR: 150 };

// Kapal
export const SHIP = {
  radius: 15,
  thrustAccel: 260, // px/s^2
  maxSpeed: 330,
  turnRate: 3.4, // rad/s
  fuelMax: 100,
  fuelDrain: 2.1, // per detik thrust penuh
  hullMax: 100,
};

// Waktu game: 1 jam game = 18 detik nyata; misi mulai Hari 1 jam 08:00
export const TIME = { secondsPerHour: 18, startDay: 1, startHour: 8 };

// Resource + target misi
export const RESOURCES = {
  he3: { name: 'Helium-3', short: 'He-3', color: '#7fe7ff', target: 20 },
  kristal: { name: 'Kristal Kirana', short: 'Kristal', color: '#e9a7ff', target: 15 },
  air: { name: 'Air Tirta', short: 'Air', color: '#6fd3ff', target: 20 },
  logam: { name: 'Logam Bara', short: 'Logam', color: '#ffb066', target: 15 },
};

// Planet: posisi, ukuran, warna, resource yang diberikannya, jendela scan bagus (jam game).
// jendela bagus memberi bonus +50% pada hasil scan.
export const PLANETS = [
  {
    id: 'kirana', name: 'Kirana', kind: 'Planet Batu', x: 2680, y: 1960, r: 58,
    color: '#d97b4a', dark: '#8a4426', light: '#f2a878',
    resource: 'kristal', goodWindow: [6, 12],
    sites: [
      { name: 'Kawah Sinar', text: 'Kawah tua yang dindingnya berkilau kristal saat cahaya Lentera menyapu.', yield: { kristal: 8 } },
      { name: 'Dataran Pijar', text: 'Dataran batu panas tempat kristal tumbuh seperti rumput kaca.', yield: { kristal: 7 } },
    ],
  },
  {
    id: 'tirta', name: 'Tirta', kind: 'Planet Air', x: 3850, y: 1880, r: 72,
    color: '#3f8fd2', dark: '#1d4f80', light: '#8fd0ff',
    resource: 'air', goodWindow: [10, 16],
    sites: [
      { name: 'Danau Tirta', text: 'Danau tenang seluas laut; airnya jernih dan dingin.', yield: { air: 12 } },
      { name: 'Pusaran Badai', text: 'Badai air raksasa yang berputar pelan — di tengahnya, air paling murni.', yield: { air: 8 } },
    ],
  },
  {
    id: 'senja', name: 'Senja', kind: 'Planet Cincin', x: 4150, y: 2950, r: 64,
    color: '#e8c25a', dark: '#9a7420', light: '#ffe9a8',
    resource: 'he3', ring: true, goodWindow: [14, 20],
    sites: [
      { name: 'Cincin Debu Emas', text: 'Cincin debu keemasan; partikel helium-3 terperangkap antara butirannya.', yield: { he3: 15 } },
      { name: 'Lembah Senja', text: 'Lembah di bawah cincin yang selalu disinari senja keemasan.', yield: { he3: 10 } },
    ],
  },
  {
    id: 'bara', name: 'Bara', kind: 'Planet Vulkanik', x: 2380, y: 3120, r: 66,
    color: '#c94a2e', dark: '#6e1f10', light: '#ff9a6a',
    resource: 'logam', goodWindow: [18, 24],
    sites: [
      { name: 'Kawah Api Abadi', text: 'Kawah yang apinya tak pernah padam; logam murni mengendap di bibirnya.', yield: { logam: 10 } },
      { name: 'Sungai Lava', text: 'Sungai lava yang mengalir pelan — panasnya menempa logam terbaik.', yield: { logam: 8 } },
    ],
  },
  {
    id: 'mega', name: 'Mega', kind: 'Planet Gas Dingin', x: 4950, y: 2550, r: 112,
    color: '#7fb8a8', dark: '#3d6b5e', light: '#c4ece0',
    resource: 'he3', goodWindow: [0, 6],
    sites: [
      { name: 'Awan Pusaran Dingin', text: 'Pusaran awan raksasa yang dinginnya menyimpan helium-3.', yield: { he3: 12 } },
      { name: 'Danau Beku Mega', text: 'Danau beku di lapisan atas awan; di bawah esnya, gas berharga.', yield: { he3: 6, air: 4 } },
    ],
  },
];

// Sonda tua — penemuan sekali, di ujung sistem
export const PROBE = { x: 5350, y: 1250, name: 'Sonda Tua', yield: { he3: 5, kristal: 3 } };

// Sabuk asteroid: cincin di sekitar bintang
export const ASTEROID_BELT = { centerX: STAR.x, centerY: STAR.y, innerR: 950, outerR: 1250, count: 70 };

// Suar surya: tiap 100 dtk ada peringatan 10 dtk, lalu 20 dtk fuel boros x2
export const FLARE = { period: 100, warn: 10, duration: 20 };

// Komet: melintas tiap 80 dtk
export const COMET = { period: 80, speed: 240 };

// Jarak scan: planet bisa dipindai bila kapal dalam radius planet + ini
export const SCAN_RANGE = 170;
export const SCAN_TIME = 1.5; // detik, dengan progress ring
export const SCAN_FUEL_COST = 2;
export const SCAN_BONUS_MULT = 1.5; // pengali hasil saat jendela scan bagus

// Bahaya bintang: hull berkurang per detik di dalam zona bahaya
export const STAR_DANGER_DPS = 5;

// Rem (tombol S): retro-thruster yang mengerem drift, boros fuel sedikit
export const BRAKE_DRAIN = 0.8; // fuel per detik
export const BRAKE_DECEL = 240; // px/s^2

// Kristal melayang: dekat tiap planet, +2 resource planet itu
export const CRYSTAL_VALUE = 2;

// Pesan-pesan di layar
export const TEXT = {
  title: 'ARUNIKA',
  subtitle: 'Penjelajah Sistem Lentera',
  help: 'WASD / panah: thrust — drift gratis, hemat fuel    •    E atau klik planet: scan saat cukup dekat    •    Dock di Stasiun Lentera: isi fuel & perbaiki hull    •    M: peta besar    P: jeda    R: mulai ulang',
  winTitle: 'MISI SELESAI',
  winText: 'Kapal Arunika memindai kelima planet Sistem Lentera dan mengumpulkan semua resource target. Stasiun Lentera menyambutmu pulang.',
  loseFuelTitle: 'TERDAMPAR',
  loseFuelText: 'Bahan bakar habis jauh dari Stasiun Lentera. Arunika melayang tanpa daya di gelapnya ruang.',
  loseHullTitle: 'KAPAL HANCUR',
  loseHullText: 'Lambung Arunika tak sanggup lagi. Sistem Lentera menyimpan namamu di lognya.',
  returnHint: 'Semua target tercapai — kembali dan dock di Stasiun Lentera!',
};
