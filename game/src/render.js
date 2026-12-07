// render.js — Semua gambar Kapal Arunika di canvas 2D: latar bintang berlapis,
// planet dengan detail permukaan, kapal dengan api thrust, stasiun, HUD, jendela
// scan, peta, dan layar akhir. Tanpa aset luar: semua digambar prosedural.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PLANETS, STAR, STATION, RESOURCES, TEXT } from './config.js';

/** Siapkan latar: 3 lapis bintang parallax + nebula + galaksi jauh. */
export function initBackground(rng) {
  const layers = [];
  const counts = [420, 300, 190];
  const parallax = [0.25, 0.5, 0.8];
  const starTints = ['#dfeaff', '#ffe9c4', '#ffd7e8', '#b8f4ff', '#ffffff'];
  for (let l = 0; l < 3; l++) {
    const stars = [];
    for (let i = 0; i < counts[l]; i++) {
      stars.push({
        x: rng() * WORLD_W,
        y: rng() * WORLD_H,
        r: 0.5 + rng() * (l + 1) * 0.85,
        tw: rng() * Math.PI * 2,
        tint: starTints[Math.floor(rng() * starTints.length)],
        sparkle: l === 2 && rng() > 0.82,
      });
    }
    layers.push({ stars, parallax: parallax[l] });
  }
  const nebulae = [
    { x: 1500, y: 1200, r: 950, color: '139, 92, 246' },
    { x: 4800, y: 1300, r: 1050, color: '45, 180, 190' },
    { x: 4200, y: 3400, r: 1150, color: '219, 84, 150' },
    { x: 1800, y: 3300, r: 850, color: '79, 110, 240' },
    { x: 3200, y: 2200, r: 1350, color: '124, 58, 237' },
    { x: 3200, y: 900, r: 800, color: '56, 189, 248' },
    { x: 900, y: 2600, r: 750, color: '244, 114, 182' },
    { x: 5500, y: 2400, r: 900, color: '52, 211, 153' },
  ];
  const galaxies = [
    { x: 900, y: 800, r: 46, angle: 0.6 },
    { x: 5600, y: 3400, r: 60, angle: -0.9 },
    { x: 5400, y: 700, r: 34, angle: 1.9 },
  ];
  return { layers, nebulae, galaxies };
}

/** Kamera: titik tengah dunia yang sedang dilihat. */
export function cameraFor(ship) {
  const x = Math.min(Math.max(ship.x, VIEW_W / 2), WORLD_W - VIEW_W / 2);
  const y = Math.min(Math.max(ship.y, VIEW_H / 2), WORLD_H - VIEW_H / 2);
  return { x, y };
}

function toScreen(cam, wx, wy) {
  return { x: wx - cam.x + VIEW_W / 2, y: wy - cam.y + VIEW_H / 2 };
}

function onScreen(sx, sy, margin) {
  return sx > -margin && sx < VIEW_W + margin && sy > -margin && sy < VIEW_H + margin;
}

/** '#rrggbb' + alpha -> rgba() untuk halo/glow. */
function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/** Panel HUD membulat dengan isian gradasi halus. */
function panel(ctx, x, y, w, h, border) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(10,16,38,0.86)');
  g.addColorStop(1, 'rgba(4,8,22,0.82)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.stroke();
}

// ---------------------------------------------------------------- latar

export function drawBackground(ctx, cam, bg, t) {
  // Langit dasar
  const base = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  base.addColorStop(0, '#070b1d');
  base.addColorStop(0.55, '#0a0f2a');
  base.addColorStop(1, '#120a24');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Nebula berlapis (parallax ringan): dua gumpalan bergeser per nebula
  // agar tepinya tidak bulat sempurna, plus inti yang lebih pekat.
  for (const n of bg.nebulae) {
    const s = toScreen({ x: cam.x * 0.4, y: cam.y * 0.4 }, n.x, n.y);
    if (!onScreen(s.x, s.y, n.r)) continue;
    for (const [ox, oy, rr, a] of [[0, 0, 1, 0.30], [n.r * 0.35, -n.r * 0.22, 0.62, 0.20], [-n.r * 0.3, n.r * 0.28, 0.5, 0.16]]) {
      const g = ctx.createRadialGradient(s.x + ox, s.y + oy, 0, s.x + ox, s.y + oy, n.r * rr);
      g.addColorStop(0, `rgba(${n.color},${a})`);
      g.addColorStop(0.55, `rgba(${n.color},${a * 0.45})`);
      g.addColorStop(1, `rgba(${n.color},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(s.x + ox - n.r * rr, s.y + oy - n.r * rr, n.r * rr * 2, n.r * rr * 2);
    }
  }

  // Galaksi jauh
  for (const gal of bg.galaxies) {
    const s = toScreen({ x: cam.x * 0.3, y: cam.y * 0.3 }, gal.x, gal.y);
    if (!onScreen(s.x, s.y, gal.r + 20)) continue;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(gal.angle);
    ctx.fillStyle = 'rgba(200,210,255,0.10)';
    ctx.beginPath();
    ctx.ellipse(0, 0, gal.r, gal.r * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 0, gal.r * 0.4, gal.r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Bintang parallax tiga lapis
  for (const layer of bg.layers) {
    for (const st of layer.stars) {
      const s = toScreen({ x: cam.x * layer.parallax, y: cam.y * layer.parallax }, st.x, st.y);
      if (!onScreen(s.x, s.y, 4)) continue;
      const twinkle = 0.6 + 0.4 * Math.sin(t * 1.7 + st.tw);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = st.tint;
      ctx.beginPath();
      ctx.arc(s.x, s.y, st.r, 0, Math.PI * 2);
      ctx.fill();
      // Bintang besar: halo + kilau silang empat arah
      if (st.sparkle) {
        const arm = 7 + 3 * Math.sin(t * 2.3 + st.tw);
        ctx.strokeStyle = st.tint;
        ctx.globalAlpha = twinkle * 0.55;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(s.x - arm, s.y); ctx.lineTo(s.x + arm, s.y);
        ctx.moveTo(s.x, s.y - arm); ctx.lineTo(s.x, s.y + arm);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
  // Vignette halus agar fokus ke tengah frame
  const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.45, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,10,0.38)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// ---------------------------------------------------------------- benda langit

/** Gambar satu planet dengan detail permukaan + shading siang/malam + rim atmosfer. */
export function drawPlanet(ctx, p, cam, t) {
  const s = toScreen(cam, p.x, p.y);
  if (!onScreen(s.x, s.y, p.r + 160)) return;
  const r = p.r;

  // Halo atmosfer berwarna planet — membuat planet "menyala" di ruang gelap
  const halo = ctx.createRadialGradient(s.x, s.y, r * 0.8, s.x, s.y, r * 1.9);
  halo.addColorStop(0, hexA(p.color, 0.34));
  halo.addColorStop(0.55, hexA(p.color, 0.13));
  halo.addColorStop(1, hexA(p.color, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r * 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Cincin Senja (di belakang planet)
  if (p.ring) drawRing(ctx, s, r, t);

  // Badan planet
  const g = ctx.createRadialGradient(s.x - r * 0.35, s.y - r * 0.4, r * 0.1, s.x, s.y, r);
  g.addColorStop(0, p.light);
  g.addColorStop(0.55, p.color);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
  ctx.fill();

  // Detail permukaan per jenis planet
  ctx.save();
  ctx.beginPath();
  ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
  ctx.clip();
  if (p.id === 'kirana') drawCraters(ctx, s, r, 0.35);
  if (p.id === 'tirta') drawStorm(ctx, s, r, t);
  if (p.id === 'senja') drawDunes(ctx, s, r);
  if (p.id === 'bara') drawLava(ctx, s, r, t);
  if (p.id === 'mega') drawBands(ctx, s, r, t);
  // Sisi malam (terminator): gelap dari arah berlawanan bintang
  const dx = (p.x - STAR.x) / Math.hypot(p.x - STAR.x, p.y - STAR.y);
  const dy = (p.y - STAR.y) / Math.hypot(p.x - STAR.x, p.y - STAR.y);
  const night = ctx.createRadialGradient(
    s.x + dx * r * 0.9, s.y + dy * r * 0.9, r * 0.2,
    s.x + dx * r * 0.4, s.y + dy * r * 0.4, r * 1.25,
  );
  night.addColorStop(0, 'rgba(2,4,14,0.55)');
  night.addColorStop(1, 'rgba(2,4,14,0)');
  ctx.fillStyle = night;
  ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
  ctx.restore();

  // Kilau specular di sisi menghadap cahaya
  const spec = ctx.createRadialGradient(s.x - r * 0.42, s.y - r * 0.46, 0, s.x - r * 0.42, s.y - r * 0.46, r * 0.55);
  spec.addColorStop(0, 'rgba(255,255,255,0.35)');
  spec.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = spec;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
  ctx.fill();

  // Rim atmosfer dua lapis
  ctx.strokeStyle = p.light;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r + 1.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r + 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Label dengan bayangan agar terbaca di atas nebula terang
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 6;
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText(p.name.toUpperCase(), s.x, s.y + r + 26);
  ctx.fillStyle = '#cdd9f5';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(p.kind, s.x, s.y + r + 44);
  ctx.shadowBlur = 0;
}

function drawCraters(ctx, s, r, alpha) {
  const spots = [[-0.35, -0.2, 0.22], [0.3, 0.15, 0.16], [0.05, -0.45, 0.13], [-0.1, 0.4, 0.18], [0.45, -0.35, 0.1], [-0.55, 0.3, 0.09], [0.15, 0.55, 0.11]];
  for (const [dx, dy, rr] of spots) {
    // Lantai kawah gelap + bibir terang di sisi cahaya + bayangan di sisi lawan
    ctx.fillStyle = `rgba(60,25,10,${alpha})`;
    ctx.beginPath();
    ctx.arc(s.x + dx * r, s.y + dy * r, rr * r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,225,190,0.55)';
    ctx.lineWidth = Math.max(1.5, rr * r * 0.16);
    ctx.beginPath();
    ctx.arc(s.x + dx * r, s.y + dy * r, rr * r, Math.PI * 0.9, Math.PI * 1.75);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40,15,5,0.5)';
    ctx.beginPath();
    ctx.arc(s.x + dx * r, s.y + dy * r, rr * r, -Math.PI * 0.1, Math.PI * 0.7);
    ctx.stroke();
  }
  // Bintik kristal berkilau di permukaan Kirana
  ctx.fillStyle = 'rgba(255,190,240,0.9)';
  for (const [dx, dy] of [[-0.2, 0.1], [0.35, -0.15], [0.05, 0.3], [-0.45, -0.4]]) {
    ctx.beginPath();
    ctx.arc(s.x + dx * r, s.y + dy * r, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStorm(ctx, s, r, t) {
  // Daratan samar di bawah awan
  ctx.fillStyle = 'rgba(46,160,120,0.35)';
  ctx.beginPath();
  ctx.ellipse(s.x - r * 0.35, s.y + r * 0.3, r * 0.34, r * 0.2, 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(s.x + r * 0.45, s.y + r * 0.45, r * 0.24, r * 0.15, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Awan pusaran: busur-busur putih kebiruan berputar pelan, dua lapis
  for (let i = 0; i < 4; i++) {
    const a0 = t * 0.12 + i * 1.7;
    ctx.strokeStyle = `rgba(230,245,255,${0.62 - i * 0.09})`;
    ctx.lineWidth = r * (0.11 - i * 0.012);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(s.x, s.y, r * (0.32 + i * 0.19), a0, a0 + 2.6);
    ctx.stroke();
  }
  // Mata badai + cincin awannya
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = r * 0.06;
  ctx.beginPath();
  ctx.arc(s.x + r * 0.25, s.y - r * 0.15, r * 0.17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(s.x + r * 0.25, s.y - r * 0.15, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
}

function drawDunes(ctx, s, r) {
  ctx.strokeStyle = 'rgba(120,80,10,0.35)';
  ctx.lineWidth = r * 0.06;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(s.x, s.y + i * r * 0.22, r * 0.9, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
}

function drawLava(ctx, s, r, t) {
  // Retakan lava menyala berdenyut: garis pijar lebar di bawah, inti kuning di atas
  const pulse = 0.6 + 0.4 * Math.sin(t * 2.2);
  const cracks = [
    [[-0.62, 0.1], [-0.15, -0.15], [0.25, 0.2], [0.62, -0.1]],
    [[-0.3, 0.55], [0.1, 0.35], [0.45, 0.6]],
    [[-0.45, -0.45], [-0.05, -0.3], [0.3, -0.5]],
  ];
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [width, style] of [
    [r * 0.13, `rgba(255,90,20,${0.4 * pulse})`],
    [r * 0.07, `rgba(255,${Math.floor(130 + 60 * pulse)},40,${0.85 * pulse})`],
    [r * 0.03, `rgba(255,230,160,${0.9 * pulse})`],
  ]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    for (const crack of cracks) {
      ctx.beginPath();
      crack.forEach(([dx, dy], i) => {
        if (i === 0) ctx.moveTo(s.x + dx * r, s.y + dy * r);
        else ctx.lineTo(s.x + dx * r, s.y + dy * r);
      });
      ctx.stroke();
    }
  }
  // Danau lava + titik gunung menyala dengan halo
  for (const [dx, dy, rr] of [[0.3, -0.45, 0.1], [-0.25, 0.25, 0.07]]) {
    const g = ctx.createRadialGradient(s.x + dx * r, s.y + dy * r, 0, s.x + dx * r, s.y + dy * r, rr * r * 2.6);
    g.addColorStop(0, `rgba(255,200,100,${0.85 * pulse})`);
    g.addColorStop(1, 'rgba(255,120,30,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s.x + dx * r, s.y + dy * r, rr * r * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBands(ctx, s, r, t) {
  const bands = [
    { y: -0.55, c: 'rgba(255,240,210,0.35)', h: 0.16 },
    { y: -0.15, c: 'rgba(60,90,80,0.35)', h: 0.2 },
    { y: 0.3, c: 'rgba(255,240,210,0.28)', h: 0.14 },
    { y: 0.65, c: 'rgba(60,90,80,0.3)', h: 0.16 },
  ];
  for (const b of bands) {
    ctx.fillStyle = b.c;
    ctx.fillRect(s.x - r, s.y + b.y * r - (b.h * r) / 2, r * 2, b.h * r);
  }
  // Bintik badai besar dengan cincin pusaran
  const bx = s.x + r * 0.35 + Math.sin(t * 0.3) * 4;
  ctx.fillStyle = 'rgba(226,110,80,0.75)';
  ctx.beginPath();
  ctx.ellipse(bx, s.y + r * 0.15, r * 0.24, r * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,200,0.65)';
  ctx.lineWidth = r * 0.03;
  ctx.beginPath();
  ctx.ellipse(bx, s.y + r * 0.15, r * 0.17, r * 0.095, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,240,225,0.85)';
  ctx.beginPath();
  ctx.ellipse(bx, s.y + r * 0.15, r * 0.08, r * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawRing(ctx, s, r, t) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(-0.35);
  // Tiga pita cincin dengan celah gelap di antaranya
  for (const [rad, wdt, style] of [
    [1.5, 0.07, 'rgba(214,170,80,0.55)'],
    [1.75, 0.11, 'rgba(232,194,90,0.8)'],
    [2.02, 0.045, 'rgba(255,233,168,0.55)'],
  ]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = r * wdt;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * rad, r * rad * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Partikel debu emas mengorbit di pita utama
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2 + t * 0.06 + Math.sin(i * 7.3) * 0.05;
    const rad = r * (1.68 + ((i * 37) % 10) / 10 * 0.18);
    ctx.fillStyle = `rgba(255,${225 + (i % 3) * 10},160,${0.55 + (i % 4) * 0.12})`;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rad, Math.sin(a) * rad * 0.24, 1.4 + (i % 3) * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Bintang Lentera: bola pijar + korona + zona bahaya. */
export function drawStar(ctx, cam, t) {
  const s = toScreen(cam, STAR.x, STAR.y);
  if (!onScreen(s.x, s.y, STAR.r + 320)) return;
  const flicker = 1 + 0.03 * Math.sin(t * 3.1);
  const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, STAR.r * 3.4 * flicker);
  g.addColorStop(0, 'rgba(255,214,120,0.95)');
  g.addColorStop(0.25, 'rgba(255,160,60,0.5)');
  g.addColorStop(0.6, 'rgba(255,110,40,0.12)');
  g.addColorStop(1, 'rgba(255,110,40,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(s.x, s.y, STAR.r * 3.4 * flicker, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(s.x - 30, s.y - 30, 10, s.x, s.y, STAR.r);
  core.addColorStop(0, '#fff6d8');
  core.addColorStop(0.6, '#ffb347');
  core.addColorStop(1, '#ff7a1a');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(s.x, s.y, STAR.r, 0, Math.PI * 2);
  ctx.fill();
  // Granulasi permukaan + lidah api korona berputar pelan
  ctx.save();
  ctx.beginPath();
  ctx.arc(s.x, s.y, STAR.r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,240,200,0.16)';
  for (let i = 0; i < 60; i++) {
    const a = i * 2.39996; // sudut emas: sebaran merata deterministik
    const d = STAR.r * 0.86 * Math.sqrt((i + 0.5) / 60);
    ctx.beginPath();
    ctx.arc(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, 3.5 + (i % 4) * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,170,70,0.5)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t * 0.07;
    const len = STAR.r * (0.28 + 0.16 * Math.sin(t * 1.9 + i * 1.7));
    ctx.lineWidth = 5 - (i % 3);
    ctx.beginPath();
    ctx.moveTo(s.x + Math.cos(a) * STAR.r * 0.98, s.y + Math.sin(a) * STAR.r * 0.98);
    ctx.quadraticCurveTo(
      s.x + Math.cos(a + 0.16) * (STAR.r + len * 0.6), s.y + Math.sin(a + 0.16) * (STAR.r + len * 0.6),
      s.x + Math.cos(a + 0.3) * (STAR.r + len), s.y + Math.sin(a + 0.3) * (STAR.r + len),
    );
    ctx.stroke();
  }
  // Zona bahaya (putus-putus)
  ctx.strokeStyle = 'rgba(255,120,60,0.5)';
  ctx.setLineDash([8, 10]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(s.x, s.y, STAR.dangerR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('LENTERA', s.x, s.y + STAR.r + 26);
  ctx.fillStyle = '#c9a06a';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Bintang — panas! Jangan terlalu dekat', s.x, s.y + STAR.r + 44);
}

/** Stasiun Lentera: cincin + lengan dok + panel surya + lampu berkedip. */
export function drawStation(ctx, cam, t) {
  const s = toScreen(cam, STATION.x, STATION.y);
  if (!onScreen(s.x, s.y, 220)) return;
  // Radius dock
  ctx.strokeStyle = 'rgba(127,231,255,0.4)';
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(s.x, s.y, STATION.dockR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Halo stasiun
  const sh = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 120);
  sh.addColorStop(0, 'rgba(127,231,255,0.22)');
  sh.addColorStop(1, 'rgba(127,231,255,0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(s.x, s.y, 120, 0, Math.PI * 2);
  ctx.fill();
  // Panel surya bergrid dengan rangka penghubung
  ctx.strokeStyle = '#8fa3c8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(s.x - 84, s.y); ctx.lineTo(s.x + 84, s.y);
  ctx.stroke();
  for (const px of [s.x - 86, s.x + 34]) {
    ctx.fillStyle = '#2456a8';
    ctx.fillRect(px, s.y - 13, 52, 26);
    ctx.strokeStyle = '#7fb2ff';
    ctx.lineWidth = 1;
    ctx.strokeRect(px, s.y - 13, 52, 26);
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(px + i * 13, s.y - 13); ctx.lineTo(px + i * 13, s.y + 13);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(px, s.y); ctx.lineTo(px + 52, s.y);
    ctx.stroke();
  }
  // Cincin stasiun beruas + jari-jari dok
  ctx.strokeStyle = '#c8d4f2';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(s.x, s.y, STATION.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#5a6f9e';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.05;
    ctx.beginPath();
    ctx.moveTo(s.x + Math.cos(a) * 12, s.y + Math.sin(a) * 12);
    ctx.lineTo(s.x + Math.cos(a) * (STATION.r - 4), s.y + Math.sin(a) * (STATION.r - 4));
    ctx.stroke();
  }
  ctx.fillStyle = '#16244a';
  ctx.beginPath();
  ctx.arc(s.x, s.y, STATION.r - 9, 0, Math.PI * 2);
  ctx.fill();
  // Jendela cincin menyala
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t * 0.05;
    ctx.fillStyle = i % 3 === 0 ? '#ffd166' : '#bfe9ff';
    ctx.beginPath();
    ctx.arc(s.x + Math.cos(a) * STATION.r, s.y + Math.sin(a) * STATION.r, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Inti berdenyut
  const corePulse = 10 + Math.sin(t * 2.4) * 1.6;
  ctx.fillStyle = '#7fe7ff';
  ctx.beginPath();
  ctx.arc(s.x, s.y, corePulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eafcff';
  ctx.beginPath();
  ctx.arc(s.x - 3, s.y - 3, 4, 0, Math.PI * 2);
  ctx.fill();
  // Lampu berkedip bergantian di empat arah
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 - Math.PI / 2;
    const on = Math.sin(t * 4 + i * Math.PI) > 0;
    ctx.fillStyle = on ? '#ff5a5a' : '#7a2020';
    ctx.beginPath();
    ctx.arc(s.x + Math.cos(a) * (STATION.r + 7), s.y + Math.sin(a) * (STATION.r + 7), 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STASIUN LENTERA', s.x, s.y - STATION.r - 16);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Dock di sini: isi fuel & perbaiki hull', s.x, s.y + STATION.r + 22);
}

/** Sabuk asteroid: poligon tak beraturan berbayang. */
export function drawAsteroids(ctx, rocks, cam) {
  for (const rock of rocks) {
    const s = toScreen(cam, rock.x, rock.y);
    if (!onScreen(s.x, s.y, rock.r + 10)) continue;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(rock.rot);
    const outline = new Path2D();
    const n = rock.verts.length;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = rock.r * rock.verts[i];
      if (i === 0) outline.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else outline.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    outline.closePath();
    ctx.beginPath();
    ctx.clip(outline);
    const shade = Math.floor(90 * rock.shade);
    const body = ctx.createLinearGradient(-rock.r, -rock.r, rock.r, rock.r);
    body.addColorStop(0, `rgb(${shade + 78},${shade + 62},${shade + 44})`);
    body.addColorStop(0.55, `rgb(${shade + 44},${shade + 34},${shade + 24})`);
    body.addColorStop(1, `rgb(${shade + 16},${shade + 12},${shade + 10})`);
    ctx.fillStyle = body;
    ctx.fill(outline);
    // Faset dalam: poligon lebih kecil bergeser ke arah cahaya
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = rock.r * rock.verts[i] * 0.58;
      const px = Math.cos(a) * rr - rock.r * 0.14;
      const py = Math.sin(a) * rr - rock.r * 0.14;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = `rgba(255,225,190,${0.10 + 0.12 * rock.shade})`;
    ctx.fill();
    // Kawah kecil di permukaan batu
    ctx.fillStyle = 'rgba(30,20,14,0.45)';
    for (const [dx, dy, rr] of [[-0.25, -0.1, 0.16], [0.3, 0.25, 0.12], [0.05, -0.4, 0.1]]) {
      ctx.beginPath();
      ctx.arc(dx * rock.r, dy * rock.r, rr * rock.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = `rgba(235,205,165,${0.4 * rock.shade + 0.2})`;
    ctx.lineWidth = 1.5;
    ctx.stroke(outline);
    ctx.restore();
  }
}

/** Kristal melayang: belah ketupat berkilau sesuai resource-nya. */
export function drawCrystals(ctx, crystals, cam, t) {
  for (const c of crystals) {
    if (c.taken) continue;
    const s = toScreen(cam, c.x, c.y);
    if (!onScreen(s.x, s.y, 30)) continue;
    const bob = Math.sin(t * 2 + c.phase) * 3;
    const res = RESOURCES[c.resource];
    // Halo berwarna resource agar kristal terbaca sebagai benda yang bisa diambil
    const halo = ctx.createRadialGradient(s.x, s.y + bob, 0, s.x, s.y + bob, 30);
    halo.addColorStop(0, hexA(res.color, 0.5));
    halo.addColorStop(1, hexA(res.color, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(s.x, s.y + bob, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(s.x, s.y + bob);
    ctx.rotate(Math.sin(t + c.phase) * 0.25);
    ctx.fillStyle = res.color;
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(9.5, 0);
    ctx.lineTo(0, 15);
    ctx.lineTo(-9.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(4, 0);
    ctx.lineTo(0, 3);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/** Komet: kepala pijar + ekor panjang. */
export function drawComet(ctx, comet, cam) {
  if (!comet.active) return;
  const s = toScreen(cam, comet.x, comet.y);
  if (!onScreen(s.x, s.y, 300)) return;
  const len = 160;
  const nx = -comet.vx / Math.hypot(comet.vx, comet.vy);
  const ny = -comet.vy / Math.hypot(comet.vx, comet.vy);
  const tail = ctx.createLinearGradient(s.x, s.y, s.x + nx * len, s.y + ny * len);
  tail.addColorStop(0, 'rgba(180,230,255,0.7)');
  tail.addColorStop(1, 'rgba(180,230,255,0)');
  ctx.strokeStyle = tail;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  ctx.lineTo(s.x + nx * len, s.y + ny * len);
  ctx.stroke();
  ctx.fillStyle = '#eaf7ff';
  ctx.beginPath();
  ctx.arc(s.x, s.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Komet — terbang dekat untuk +6 He-3', s.x, s.y + 24);
}

/** Sonda tua: kotak kecil berkedip. */
export function drawProbe(ctx, probe, cam, t) {
  if (probe.taken) return;
  const s = toScreen(cam, probe.x, probe.y);
  if (!onScreen(s.x, s.y, 60)) return;
  const blink = 0.6 + 0.4 * Math.sin(t * 3);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(0.4);
  ctx.fillStyle = '#c9cedb';
  ctx.fillRect(-9, -6, 18, 12);
  ctx.fillStyle = `rgba(255,90,90,${blink})`;
  ctx.beginPath();
  ctx.arc(12, -8, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#dfe6f5';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SONDA TUA', s.x, s.y + 30);
}

/** Kapal Arunika: segitiga ramping + api thrust + partikel knalpot. */
export function drawShip(ctx, ship, cam, t) {
  const s = toScreen(cam, ship.x, ship.y);
  // Partikel knalpot
  for (const p of ship.trail) {
    const a = p.life / p.max;
    ctx.fillStyle = `rgba(255,${Math.floor(140 + 80 * a)},40,${a * 0.8})`;
    ctx.beginPath();
    ctx.arc(p.x - cam.x + VIEW_W / 2, p.y - cam.y + VIEW_H / 2, 3.5 * a + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(ship.angle);
  // Glow mesin
  const glow = ctx.createRadialGradient(-18, 0, 0, -18, 0, 38);
  glow.addColorStop(0, 'rgba(255,150,50,0.55)');
  glow.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(-18, 0, 38, 0, Math.PI * 2);
  ctx.fill();
  // Api thrust berdenyut dua lapis (luar oranye, inti kuning-putih)
  if (ship.flame > 0.05) {
    const fl = (30 + 12 * Math.sin(t * 31)) * ship.flame;
    for (const [len, wid, c0, c1] of [
      [fl, 9, 'rgba(255,170,60,0.9)', 'rgba(255,70,15,0)'],
      [fl * 0.62, 5, 'rgba(255,245,200,0.98)', 'rgba(255,190,80,0)'],
    ]) {
      const fg = ctx.createLinearGradient(-17, 0, -17 - len, 0);
      fg.addColorStop(0, c0);
      fg.addColorStop(1, c1);
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-16, -wid);
      ctx.quadraticCurveTo(-17 - len * 0.55, -wid * 0.4, -17 - len, 0);
      ctx.quadraticCurveTo(-17 - len * 0.55, wid * 0.4, -16, wid);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Sayap oranye menyapu ke belakang
  ctx.fillStyle = '#ff8a2a';
  ctx.strokeStyle = '#ffd9ae';
  ctx.lineWidth = 1.4;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(2, side * 6);
    ctx.lineTo(-20, side * 21);
    ctx.lineTo(-24, side * 12);
    ctx.lineTo(-12, side * 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lampu ujung sayap
    ctx.fillStyle = side < 0 ? '#ff5a5a' : '#4ade80';
    ctx.beginPath();
    ctx.arc(-20, side * 20, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff8a2a';
  }
  // Badan kapal bergradasi dengan garis panel
  const hull = ctx.createLinearGradient(30, 0, -18, 0);
  hull.addColorStop(0, '#ffffff');
  hull.addColorStop(0.55, '#dbe6f7');
  hull.addColorStop(1, '#93a9cc');
  ctx.fillStyle = hull;
  ctx.strokeStyle = '#ff9a3c';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(32, 0);
  ctx.quadraticCurveTo(10, -10, -16, -9);
  ctx.lineTo(-11, 0);
  ctx.lineTo(-16, 9);
  ctx.quadraticCurveTo(10, 10, 32, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Strip oranye di punggung + garis panel
  ctx.strokeStyle = 'rgba(255,138,42,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(-8, 0);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90,110,150,0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(6, -8); ctx.lineTo(2, 8);
  ctx.moveTo(-6, -8); ctx.lineTo(-9, 8);
  ctx.stroke();
  // Kokpit kaca dengan kilau
  const cock = ctx.createRadialGradient(14, -2, 0, 15, 0, 7);
  cock.addColorStop(0, '#eafcff');
  cock.addColorStop(0.5, '#7fe7ff');
  cock.addColorStop(1, '#1d7ea8');
  ctx.fillStyle = cock;
  ctx.beginPath();
  ctx.ellipse(15, 0, 7.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Ring progress scan di sekitar kapal
  if (ship.scanProgress !== undefined && ship.scanProgress > 0 && ship.scanProgress < 1) {
    ctx.strokeStyle = 'rgba(127,231,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 34, -Math.PI / 2, -Math.PI / 2 + ship.scanProgress * Math.PI * 2);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- HUD

function bar(ctx, x, y, w, h, frac, fill, label, value) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 4);
  ctx.textAlign = 'right';
  ctx.fillText(String(value), x + w, y - 4);
}

/** Bar atas: judul, fuel/hull, hari/jam, misi, 4 resource dengan target. */
export function drawTopBar(ctx, game) {
  const g = game;
  const topGrad = ctx.createLinearGradient(0, 0, VIEW_W, 0);
  topGrad.addColorStop(0, 'rgba(16,12,34,0.9)');
  topGrad.addColorStop(0.5, 'rgba(6,12,32,0.88)');
  topGrad.addColorStop(1, 'rgba(20,10,30,0.9)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, VIEW_W, 62);
  ctx.fillStyle = 'rgba(255,154,60,0.55)';
  ctx.fillRect(0, 62, VIEW_W, 2);

  // Judul
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb347';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(TEXT.title, 18, 28);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(TEXT.subtitle, 18, 48);

  // Fuel & hull
  bar(ctx, 250, 22, 150, 12, g.ship.fuel / 100, g.ship.fuel < 25 ? '#ff5a5a' : '#ff9a3c', 'FUEL', Math.round(g.ship.fuel));
  bar(ctx, 250, 46, 150, 12, g.ship.hull / 100, g.ship.hull < 30 ? '#ff5a5a' : '#4ade80', 'HULL', Math.round(g.ship.hull));

  // Hari / jam + misi
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(`Hari ${g.day} · ${String(Math.floor(g.hour)).padStart(2, '0')}:${String(Math.floor((g.hour % 1) * 60)).padStart(2, '0')}`, 520, 26);
  const scanned = g.planetStates.filter((s) => s.scanned).length;
  ctx.fillStyle = '#b9c4e8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`Misi: ${scanned}/5 planet terpindai`, 520, 46);

  // Resource: angka besar + target
  let x = 640;
  for (const key of ['he3', 'kristal', 'air', 'logam']) {
    const res = RESOURCES[key];
    const have = g.resources[key];
    const done = have >= res.target;
    ctx.textAlign = 'left';
    ctx.fillStyle = res.color;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(res.short, x, 22);
    ctx.fillStyle = done ? '#4ade80' : '#ffffff';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText(`${have}/${res.target}`, x, 46);
    x += 118;
  }

  // Peringatan fuel rendah
  if (g.ship.fuel < 25 && !g.over) {
    ctx.textAlign = 'right';
    ctx.fillStyle = Math.sin(g.t * 6) > 0 ? '#ff6b6b' : '#ffb3b3';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText('⚠ FUEL RENDAH — kembali ke stasiun!', VIEW_W - 18, 84);
  }
}

/** Panel checklist misi di kiri: planet + resource. */
export function drawChecklist(ctx, game) {
  const g = game;
  const x = 14, y = 76, w = 208;
  const rows = 5 + 4;
  const h = 30 + rows * 22 + 12;
  panel(ctx, x, y, w, h, 'rgba(255,180,80,0.55)');
  ctx.fillStyle = '#ffb347';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CHECKLIST MISI', x + 12, y + 20);
  let ry = y + 44;
  for (const p of PLANETS) {
    const st = g.planetStates.find((s) => s.id === p.id);
    const done = st && st.scanned;
    ctx.fillStyle = done ? '#4ade80' : '#8fa3c8';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(done ? '✓' : '○', x + 12, ry);
    ctx.fillStyle = done ? '#d7e2ff' : '#8fa3c8';
    ctx.fillText(`${p.name} — ${p.kind}`, x + 32, ry);
    if (st && st.found === 2) {
      ctx.fillStyle = '#4ade80';
      ctx.fillText('★', x + w - 22, ry);
    }
    ry += 22;
  }
  ry += 4;
  for (const key of ['he3', 'kristal', 'air', 'logam']) {
    const res = RESOURCES[key];
    const have = Math.min(g.resources[key], res.target);
    ctx.fillStyle = res.color;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`${res.short} ${g.resources[key]}/${res.target}`, x + 12, ry);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(x + 108, ry - 9, 84, 8);
    ctx.fillStyle = res.color;
    ctx.fillRect(x + 108, ry - 9, 84 * (have / res.target), 8);
    ry += 22;
  }
}

/** Panel Log Penemuan di kanan. */
export function drawLogPanel(ctx, game) {
  const g = game;
  const w = 300, x = VIEW_W - w - 14, y = 76;
  const maxEntries = 8;
  const h = 30 + maxEntries * 20 + 10;
  panel(ctx, x, y, w, h, 'rgba(255,180,80,0.55)');
  ctx.fillStyle = '#ffb347';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LOG PENEMUAN', x + 12, y + 20);
  ctx.fillStyle = '#8fa3c8';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${g.log.length} entri`, x + w - 12, y + 20);
  ctx.textAlign = 'left';
  let ry = y + 44;
  const shown = g.log.slice(-maxEntries);
  for (const e of shown) {
    ctx.fillStyle = '#8fa3c8';
    ctx.font = '700 11px system-ui, sans-serif';
    const time = `H${e.day} ${String(Math.floor(e.hour)).padStart(2, '0')}:${String(Math.floor((e.hour % 1) * 60)).padStart(2, '0')}`;
    ctx.fillText(time, x + 12, ry);
    ctx.fillStyle = '#d7e2ff';
    ctx.font = '12px system-ui, sans-serif';
    wrapText(ctx, e.text, x + 64, ry, w - 76, 15);
    ry += 20;
  }
  if (g.log.length === 0) {
    ctx.fillStyle = '#8fa3c8';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('Belum ada penemuan. Terbang ke planet dan scan!', x + 12, ry);
  }
}

/** Teks melipat ke lebar maxW, satu baris saja (dipotong dengan …). */
function wrapText(ctx, text, x, y, maxW, lineH) {
  if (ctx.measureText(text).width <= maxW) {
    ctx.fillText(text, x, y);
    return;
  }
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  ctx.fillText(t + '…', x, y);
}

/** Bagi teks jadi beberapa baris sesuai maxW (maks maxLines, baris terakhir dipotong …). */
function wrapLines(ctx, text, maxW, maxLines) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    } else {
      line = test;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && line && lines[lines.length - 1] !== line) {
    let last = lines[lines.length - 1];
    while (last.length > 1 && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
    lines[lines.length - 1] = last + '…';
  }
  return lines;
}

/** Minimap sistem di kiri bawah. */
export function drawMinimap(ctx, game) {
  const g = game;
  const w = 190, h = 132, x = 14, y = VIEW_H - h - 40;
  panel(ctx, x, y, w, h, 'rgba(127,231,255,0.45)');
  ctx.fillStyle = '#7fe7ff';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PETA SISTEM LENTERA', x + 8, y + 15);
  const sx = (wx) => x + 10 + (wx / WORLD_W) * (w - 20);
  const sy = (wy) => y + 22 + (wy / WORLD_H) * (h - 32);
  // Orbit planet + sabuk asteroid di minimap
  ctx.strokeStyle = 'rgba(140,170,230,0.22)';
  ctx.lineWidth = 1;
  for (const p of PLANETS) {
    const orbitR = Math.hypot(p.x - STAR.x, p.y - STAR.y);
    ctx.beginPath();
    ctx.ellipse(sx(STAR.x), sy(STAR.y), (orbitR / WORLD_W) * (w - 20), (orbitR / WORLD_H) * (h - 32), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(220,190,150,0.35)';
  ctx.setLineDash([2, 3]);
  ctx.beginPath();
  ctx.ellipse(sx(STAR.x), sy(STAR.y), (1100 / WORLD_W) * (w - 20), (1100 / WORLD_H) * (h - 32), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Bintang
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(sx(STAR.x), sy(STAR.y), 5, 0, Math.PI * 2);
  ctx.fill();
  // Stasiun
  ctx.fillStyle = '#7fe7ff';
  ctx.fillRect(sx(STATION.x) - 3, sy(STATION.y) - 3, 6, 6);
  // Planet
  for (const p of PLANETS) {
    const st = g.planetStates.find((s) => s.id === p.id);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(sx(p.x), sy(p.y), st && st.scanned ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (st && st.scanned) {
      ctx.strokeStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(sx(p.x), sy(p.y), 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Kapal
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(sx(g.ship.x), sy(g.ship.y));
  ctx.rotate(g.ship.angle);
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-4, -4);
  ctx.lineTo(-4, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Lingkaran jangkauan scan di sekitar planet terdekat yang bisa dipindai. */
export function drawScanRange(ctx, game) {
  const g = game;
  if (g.over || g.scanState.active || g.scanResult) return;
  const p = nearestScannablePlanet(g);
  if (!p) return;
  const s = { x: p.x - g.cam.x + VIEW_W / 2, y: p.y - g.cam.y + VIEW_H / 2 };
  ctx.strokeStyle = 'rgba(127,231,255,0.45)';
  ctx.setLineDash([4, 10]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(s.x, s.y, p.r + 170, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#bfe9ff';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Tekan E untuk scan', s.x, s.y - p.r - 178);
}

function nearestScannablePlanet(g) {
  let best = null;
  let bestD = Infinity;
  for (const p of PLANETS) {
    const st = g.planetStates.find((s) => s.id === p.id);
    if (st && st.found >= 2) continue;
    const d = Math.hypot(g.ship.x - p.x, g.ship.y - p.y) - p.r;
    if (d < 170 && d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

/** Garis target putus-putus ke planet yang dipilih + jarak. */
export function drawTargetLine(ctx, game) {
  const g = game;
  if (!g.target) return;
  const cam = g.cam;
  const s1 = { x: g.ship.x - cam.x + VIEW_W / 2, y: g.ship.y - cam.y + VIEW_H / 2 };
  const s2 = { x: g.target.x - cam.x + VIEW_W / 2, y: g.target.y - cam.y + VIEW_H / 2 };
  ctx.strokeStyle = 'rgba(127,231,255,0.55)';
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(s1.x, s1.y);
  ctx.lineTo(s2.x, s2.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const d = Math.hypot(g.ship.x - g.target.x, g.ship.y - g.target.y);
  const mx = (s1.x + s2.x) / 2, my = (s1.y + s2.y) / 2;
  ctx.fillStyle = '#bfe9ff';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`→ ${g.target.name}: ${(d / 1000).toFixed(2)} ribu km`, mx, my - 8);
}

/** Baris bantuan di bawah layar. */
export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(4,8,22,0.6)';
  ctx.fillRect(0, VIEW_H - 26, VIEW_W, 26);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(TEXT.help, VIEW_W / 2, VIEW_H - 9);
}

/** Banner suar surya / ajakan pulang. */
export function drawBanner(ctx, game) {
  const g = game;
  let text = null;
  let color = '#ffb347';
  if (g.flare.phase === 'warn') {
    text = '⚠ SUAR SURYA SEBENTAR LAGI — fuel akan boros 2x lipat!';
    color = '#ffb347';
  } else if (g.flare.phase === 'active') {
    text = '☀ SUAR SURYA AKTIF — thrust menghabiskan fuel 2x!';
    color = '#ff7a3c';
  } else if (g.readyToReturn && !g.over) {
    text = '★ ' + TEXT.returnHint;
    color = '#4ade80';
  }
  if (!text) return;
  ctx.font = '700 15px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 36;
  const x = (VIEW_W - w) / 2, y = 72;
  ctx.fillStyle = 'rgba(4,8,22,0.85)';
  ctx.fillRect(x, y, w, 32);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, w, 32);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW_W / 2, y + 21);
  // Tepi layar oranye saat suar aktif
  if (g.flare.phase === 'active') {
    const grad = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.75);
    grad.addColorStop(0, 'rgba(255,120,40,0)');
    grad.addColorStop(1, 'rgba(255,120,40,0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

// ---------------------------------------------------------------- jendela scan

/** Jendela hasil scan: potret planet, nama situs, flavor, hasil resource. */
export function drawScanWindow(ctx, game) {
  const g = game;
  const r = g.scanResult;
  if (!r) return;
  const w = 560, h = 300, x = (VIEW_W - w) / 2 - 120, y = 190;
  // Bayangan + panel membulat bergradasi dengan aksen warna planet
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x + 8, y + 10, w, h, 16);
  ctx.fill();
  const wg = ctx.createLinearGradient(x, y, x + w, y + h);
  wg.addColorStop(0, 'rgba(10,20,44,0.97)');
  wg.addColorStop(1, 'rgba(8,10,30,0.97)');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#7fe7ff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = r.planet.color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 6, 3);
  ctx.fill();
  const p = r.planet;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7fe7ff';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(`HASIL PEMINDAIAN — ${p.name.toUpperCase()} · ${p.kind.toUpperCase()}`, x + 22, y + 32);
  // Potret planet mini
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + 70, y + 100, 42, 0, Math.PI * 2);
  ctx.clip();
  const pg = ctx.createRadialGradient(x + 55, y + 85, 5, x + 70, y + 100, 42);
  pg.addColorStop(0, p.light);
  pg.addColorStop(0.6, p.color);
  pg.addColorStop(1, p.dark);
  ctx.fillStyle = pg;
  ctx.fillRect(x + 28, y + 58, 84, 84);
  ctx.restore();
  if (p.ring) {
    ctx.strokeStyle = 'rgba(232,194,90,0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(x + 70, y + 100, 62, 14, -0.3, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Nama situs
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText(`✦ ${r.site.name}`, x + 140, y + 82);
  ctx.fillStyle = '#d7e2ff';
  ctx.font = '14px system-ui, sans-serif';
  const flavorLines = wrapLines(ctx, r.site.text, w - 162, 2);
  flavorLines.forEach((ln, i) => ctx.fillText(ln, x + 140, y + 110 + i * 20));
  // Hasil resource
  let ry = y + 170;
  for (const [k, v] of Object.entries(r.yield)) {
    ctx.fillStyle = RESOURCES[k].color;
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText(`+${v} ${RESOURCES[k].name}`, x + 22, ry);
    ry += 28;
  }
  if (r.bonus) {
    ctx.fillStyle = '#4ade80';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText('★ Jendela scan bagus — bonus +50%', x + 22, ry + 4);
  }
  ctx.fillStyle = '#8fa3c8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Tekan E atau klik untuk menutup', x + 22, y + h - 16);
}

// ---------------------------------------------------------------- peta besar

export function drawMapOverlay(ctx, game) {
  const g = game;
  ctx.fillStyle = 'rgba(3,5,16,0.92)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffb347';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PETA SISTEM LENTERA', VIEW_W / 2, 60);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Tekan M untuk kembali terbang', VIEW_W / 2, 86);
  const mapX = 190, mapY = 120, mapW = 900, mapH = 520;
  const sx = (wx) => mapX + (wx / WORLD_W) * mapW;
  const sy = (wy) => mapY + (wy / WORLD_H) * mapH;
  ctx.strokeStyle = 'rgba(127,231,255,0.3)';
  ctx.strokeRect(mapX, mapY, mapW, mapH);
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(sx(STAR.x), sy(STAR.y), 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Lentera', sx(STAR.x), sy(STAR.y) + 28);
  for (const p of PLANETS) {
    const st = g.planetStates.find((s) => s.id === p.id);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(sx(p.x), sy(p.y), 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(p.name + (st && st.scanned ? ' ✓' : ''), sx(p.x), sy(p.y) - 20);
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(p.kind, sx(p.x), sy(p.y) + 28);
  }
  ctx.fillStyle = '#7fe7ff';
  ctx.fillRect(sx(STATION.x) - 5, sy(STATION.y) - 5, 10, 10);
  ctx.fillStyle = '#bfe9ff';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Stasiun Lentera', sx(STATION.x), sy(STATION.y) - 14);
  // Kapal
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(sx(g.ship.x), sy(g.ship.y));
  ctx.rotate(g.ship.angle);
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-7, -7);
  ctx.lineTo(-7, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (g.target) {
    ctx.strokeStyle = 'rgba(127,231,255,0.6)';
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(sx(g.ship.x), sy(g.ship.y));
    ctx.lineTo(sx(g.target.x), sy(g.target.y));
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

// ---------------------------------------------------------------- layar akhir

export function drawEndScreen(ctx, game) {
  const g = game;
  ctx.fillStyle = 'rgba(2,4,12,0.8)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const won = g.over === 'win';
  if (won) {
    // Hujan bintang perayaan deterministik (posisi dari indeks, berkelip dengan t)
    const tints = ['#ffd166', '#7fe7ff', '#e9a7ff', '#4ade80', '#ffb066'];
    for (let i = 0; i < 90; i++) {
      const px = ((i * 137.5) % VIEW_W);
      const py = ((i * 89.3 + g.t * (14 + (i % 5) * 6)) % (VIEW_H + 40)) - 20;
      ctx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(g.t * 2 + i));
      ctx.fillStyle = tints[i % tints.length];
      ctx.beginPath();
      ctx.arc(px, py, 1.6 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'center';
  ctx.shadowColor = won ? 'rgba(74,222,128,0.65)' : 'rgba(255,107,107,0.6)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = won ? '#4ade80' : '#ff6b6b';
  ctx.font = '800 56px system-ui, sans-serif';
  ctx.fillText(won ? TEXT.winTitle : (g.over === 'fuel' ? 'TERDAMPAR' : 'KAPAL HANCUR'), VIEW_W / 2, 120);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#d7e2ff';
  ctx.font = '16px system-ui, sans-serif';
  const msg = won ? TEXT.winText : (g.over === 'fuel' ? 'Bahan bakar habis jauh dari Stasiun Lentera. Arunika melayang tanpa daya di gelapnya ruang.' : 'Lambung Arunika tak sanggup lagi. Sistem Lentera menyimpan namamu di lognya.');
  wrapCenter(ctx, msg, VIEW_W / 2, 158, 760, 24);
  if (won) {
    // 5 ikon planet bercentang
    let px = VIEW_W / 2 - 220;
    for (const p of PLANETS) {
      // Ikon planet mini bergradasi + halo, cincin untuk Senja
      const halo = ctx.createRadialGradient(px, 230, 10, px, 230, 44);
      halo.addColorStop(0, hexA(p.color, 0.45));
      halo.addColorStop(1, hexA(p.color, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(px, 230, 44, 0, Math.PI * 2);
      ctx.fill();
      const pg = ctx.createRadialGradient(px - 9, 220, 3, px, 230, 27);
      pg.addColorStop(0, p.light);
      pg.addColorStop(0.6, p.color);
      pg.addColorStop(1, p.dark);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(px, 230, 26, 0, Math.PI * 2);
      ctx.fill();
      if (p.ring) {
        ctx.strokeStyle = 'rgba(255,233,168,0.9)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(px, 230, 40, 10, -0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#4ade80';
      ctx.font = '800 22px system-ui, sans-serif';
      ctx.fillText('✓', px, 238);
      ctx.fillStyle = '#d7e2ff';
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillText(p.name, px, 272);
      px += 110;
    }
    // Angka akhir besar
    let rx = VIEW_W / 2 - 240;
    ctx.font = '800 24px system-ui, sans-serif';
    for (const key of ['he3', 'kristal', 'air', 'logam']) {
      const res = RESOURCES[key];
      ctx.fillStyle = res.color;
      ctx.fillText(`${res.short} ${g.resources[key]}`, rx, 330);
      rx += 130;
    }
    // Rekap log
    ctx.fillStyle = '#ffb347';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(`LOG PENEMUAN — ${g.log.length} entri`, VIEW_W / 2, 372);
    ctx.fillStyle = '#c9d4ef';
    ctx.font = '13px system-ui, sans-serif';
    let ly = 398;
    for (const e of g.log.slice(-8)) {
      ctx.fillText(`Hari ${e.day} · ${String(Math.floor(e.hour)).padStart(2, '0')}:${String(Math.floor((e.hour % 1) * 60)).padStart(2, '0')} — ${e.text}`, VIEW_W / 2, ly);
      ly += 22;
    }
  } else {
    ctx.fillStyle = '#c9d4ef';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`Penemuan tercatat: ${g.log.length} entri · Planet terpindai: ${g.planetStates.filter((s) => s.scanned).length}/5`, VIEW_W / 2, 300);
  }
  ctx.fillStyle = '#8fa3c8';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Tekan R untuk terbang lagi', VIEW_W / 2, VIEW_H - 60);
}

function wrapCenter(ctx, text, cx, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, cx, yy);
      line = w;
      yy += lineH;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, cx, yy);
}

/** Layar jeda. */
export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(2,4,12,0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('JEDA', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Tekan P untuk lanjut · R untuk mulai ulang', VIEW_W / 2, VIEW_H / 2 + 28);
}
