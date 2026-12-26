const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const system = matchMedia('(prefers-color-scheme: dark)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const theme = document.querySelector('#theme');
const scenes = [
  ['月照远山', ['#101933','#364d83','#cca6b2'], ['#95bce5','#d6e6f6','#ffe0c9']],
  ['青山薄雾', ['#0a202f','#245567','#9dd2cd'], ['#90c5c9','#d9f1ef','#fff4d9']],
  ['暮色微澜', ['#1b1235','#594079','#ffa094'], ['#bbaee3','#f7d5df','#ffc297']]
];
let scene = 0;
let override = null;

function paint() {
  const dark = override ?? system.matches;
  document.body.classList.toggle('dark', dark);
  theme.title = dark ? '切换到浅色' : '切换到深色';
  theme.setAttribute('aria-label', theme.title);
  document.querySelector('#caption').textContent = scenes[scene][0];

  const w = canvas.clientWidth, h = canvas.clientHeight;
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  ctx.scale(ratio, ratio);
  let seed = 193 + scene;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const portrait = w / h <= .8;
  const x = w * (portrait ? .56 : .74);
  const y = h * (portrait ? .52 : .39);
  const r = Math.min(w * .115, h * .116);
  const shore = Math.round(h * .755);
  const colors = scenes[scene][dark ? 1 : 2];
  function gradient(top, bottom, stops) {
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color));
    return g;
  }
  ctx.fillStyle = gradient(0, shore, colors);
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 3000; i++) {
    ctx.fillStyle = 'rgba(255,255,255,' + random() * (dark ? .8 : .48) + ')';
    const size = .5 + random() ** 4 * 1.6;
    ctx.fillRect(random() * w, random() * shore, size, size);
  }

  // A warm lunar disc with concentric atmospheric scattering.
  const halo = ctx.createRadialGradient(x, y, r, x, y, r * 3.7);
  halo.addColorStop(0, '#fff7df95');
  halo.addColorStop(.28, '#fff1df30');
  halo.addColorStop(1, '#fff1df00');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fillStyle = gradient(y - r, y + r, ['#ffffff', '#fff1db']);
  ctx.fill();

  // Sum progressively finer waves for ridgelines, leaving a valley below the moon.
  const ink = ['#0e213f', '#082e37', '#281939'][scene];
  for (let layer = 0; layer < 6; layer++) {
    const waves = Array.from({length: 9}, () => random() * 6.28);
    ctx.beginPath();
    ctx.moveTo(0, shore);
    for (let i = 0; i <= w; i++) {
      let noise = 0;
      for (let j = 0; j < waves.length; j++) {
        noise += Math.sin(waves[j] + i / h * 15 * 2 ** j) * .52 ** j;
      }
      const slope = Math.min(1, Math.abs(i - x) / w * 2.8);
      const rise = (.16 - .037 * layer + slope * (.11 + .04 * Math.sin(layer + scene))
        + noise * (.013 + .024 * slope)) * (portrait ? .56 : .84);
      const clearance = portrait ? 1 : .36 + .64 * Math.min(1,
        Math.max(0, (i / w - .46) * 5, 1 - i / w * 7));
      ctx.lineTo(i, shore - Math.max(0, rise * h * clearance));
    }
    ctx.lineTo(w, shore);
    ctx.closePath();
    ctx.globalAlpha = (.18 + layer * .125) * (dark ? 1 : .85);
    ctx.fillStyle = gradient(shore - h * .15, shore, [ink, layer < 4 ? colors[1] : ink]);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Reflect the painted shoreline in rippled strips.
  ctx.fillStyle = gradient(shore, h, [colors[2], colors[1], ink]);
  ctx.fillRect(0, shore, w, h - shore);
  for (let i = 0; i < h - shore; i++) {
    const t = i / (h - shore);
    const shift = (random() - .5) * (5 + 55 * t);
    ctx.globalAlpha = .8 - .6 * t;
    ctx.drawImage(canvas, 0, (shore - i - 2) * ratio, canvas.width, ratio,
      shift - 32, shore + i, w + 64, 1.2);
    ctx.globalAlpha = random() * .85;
    ctx.fillStyle = '#fff6dc';
    const width = random() * r * (.6 + t);
    ctx.fillRect(x - width / 2 + (random() - .5) * r * (1 + t * 3), shore + i, width, 1);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = gradient(shore, h, [ink + '18', ink + 'bb', ink]);
  ctx.fillRect(0, shore, w, h - shore);
}

function switchScene(step) {
  scene = (scene + step + scenes.length) % scenes.length;
  paint();
  if (!reduced.matches) canvas.animate([{opacity: .65}, {opacity: 1}], {duration: 420});
}
document.querySelector('#prev').onclick = () => switchScene(-1);
document.querySelector('#next').onclick = () => switchScene(1);
theme.onclick = () => {
  override = !(override ?? system.matches);
  paint();
};
system.addEventListener('change', () => { override = null; paint(); });
new ResizeObserver(paint).observe(canvas);
paint();
