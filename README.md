# Kapal Arunika — Penjelajah Sistem Lentera

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/cszetmedia/arunika-space-exploration/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/cszetmedia/arunika-space-exploration/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Game eksplorasi luar angkasa 2D untuk bounty [Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200) di make.fun.

## Cerita

Kapal penjelajah **Arunika** menjelajahi **Sistem Lentera** — lima planet original
bernama Indonesia: **Kirana** (batu), **Tirta** (air), **Senja** (cincin),
**Bara** (vulkanik), dan **Mega** (gas dingin). Pindai planet untuk menemukan
situs bernama, kumpulkan resource, catat di Log Penemuan, dan kembali ke
**Stasiun Lentera** sebelum fuel atau lambung habis.

## Cara main

- **WASD / panah** — thrust (drift gratis, hemat fuel)
- **S / panah bawah** — rem (retro-thruster, boros fuel sedikit)
- **E atau klik planet** — scan saat cukup dekat (scan menemukan situs + resource)
- **Klik planet** — tandai sebagai target (garis + jarak)
- **M** — peta besar sistem · **P** — jeda · **R** — mulai ulang
- **Dock di Stasiun Lentera** — isi fuel & perbaiki hull

**Menang:** kelima planet terpindai + target resource tercapai (Helium-3 20,
Kristal Kirana 15, Air Tirta 20, Logam Bara 15), lalu dock di stasiun.
**Kalah:** hull habis, atau fuel habis dan terdampar jauh dari stasiun.

Ada yang membuat rute jadi keputusan: suar surya berkala (fuel boros 2x),
sabuk asteroid, badai di Tirta, komet melintas, dan Sonda Tua di ujung sistem.

Semua visual digambar prosedural di canvas — nebula berlapis, tiga lapis
bintang parallax berkelip, planet berhalo atmosfer dengan detail permukaan
(kawah berkilau kristal, mata badai, cincin debu emas, retakan lava pijar,
bintik badai raksasa), korona bintang berputar, stasiun bercincin jendela,
dan kapal bersayap oranye dengan api thrust dua lapis. Suara synth WebAudio,
tanpa aset luar, tanpa network.

## Menjalankan

```sh
node serve.ts   # lalu buka http://localhost:8080
```

Game statis di `game/` — tanpa network, tanpa build step. Screenshot
deterministik: `?shot=cover|scan|collect|win&seed=1`.

## Struktur

```
game/index.html        halaman game
game/src/config.js     konstanta: planet, situs, resource, tuning
game/src/main.js       loop game + state misi + hook screenshot
game/src/ship.js       kapal: thrust, drift, fuel, hull
game/src/world.js      sistem Lentera: asteroid, kristal, komet, suar
game/src/scan.js       pemindaian, penemuan, log
game/src/render.js     gambar: latar, planet, kapal, HUD, jendela
game/src/input.js      keyboard + mouse
game/src/audio.js      suara synth WebAudio (tanpa file luar)
main.ts                program hand-in (menulis /output + dossier.json)
serve.ts               server statis lokal
screenshots/           4 screenshot asli dari game
```

Lisensi: MIT.
