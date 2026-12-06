// input.js — Keyboard + mouse untuk Kapal Arunika.
// WASD/panah thrust & belok, E scan, klik planet = pilih target + scan bila dekat,
// M peta, P jeda, R mulai ulang. Klik juga menutup jendela scan.

/** State input yang dibaca main.js tiap frame. */
export function createInput() {
  return {
    up: false, // thrust
    left: false,
    right: false,
    down: false, // rem (retro-thruster)
    scanPressed: false, // E ditekan (edge)
    mapPressed: false, // M ditekan (edge)
    pausePressed: false, // P ditekan (edge)
    restartPressed: false, // R ditekan (edge)
    click: null, // { x, y } posisi klik di layar (sekali pakai)
    mouse: { x: 0, y: 0 },
  };
}

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyS: 'down',
};

/** Pasang listener di window + canvas. Kembalikan fungsi lepas (untuk tes). */
export function bindInput(input, canvas) {
  const onKeyDown = (e) => {
    const mapped = KEYMAP[e.code];
    if (mapped) {
      input[mapped] = true;
      e.preventDefault();
      return;
    }
    if (e.repeat) return;
    if (e.code === 'KeyE') input.scanPressed = true;
    if (e.code === 'KeyM') input.mapPressed = true;
    if (e.code === 'KeyP') input.pausePressed = true;
    if (e.code === 'KeyR') input.restartPressed = true;
  };
  const onKeyUp = (e) => {
    const mapped = KEYMAP[e.code];
    if (mapped) input[mapped] = false;
  };
  const onMouseMove = (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  };
  const onClick = (e) => {
    const r = canvas.getBoundingClientRect();
    input.click = {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('click', onClick);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('click', onClick);
  };
}

/** Kontrol thrust/belok/rem dari state input (dipakai tiap frame). */
export function controlFromInput(input) {
  let turn = 0;
  if (input.left) turn -= 1;
  if (input.right) turn += 1;
  return { thrust: input.up, turn, brake: input.down };
}

/** Bersihkan sinyal sekali-pakai (edge) setelah dibaca main.js. */
export function clearEdges(input) {
  input.scanPressed = false;
  input.mapPressed = false;
  input.pausePressed = false;
  input.restartPressed = false;
  input.click = null;
}
