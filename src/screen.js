// Главная: «устройство» с каналами и полем из точек и символов.
import '@fontsource-variable/tektur/wght.css';
import '@fontsource/ibm-plex-sans/cyrillic-ext-400.css';
import '@fontsource/ibm-plex-sans/cyrillic-400.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import './screen.css';
import { setupPage, t, lang } from './common.js';
import { click } from './sound.js';

const root = document.documentElement;
const canvas = document.getElementById('field');
const ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let channel = 0;
let W = 0, H = 0, dots = [], box = null, shapeIndex = 0, timer = 0, jolt = 0;
const mouse = { x: -999, y: -999, nx: 0, ny: 0 };

// ---------- ASCII: символы от «светлых» к «плотным», заранее нарисованные в нужных цветах ----------
const RAMP = '.:-=+*oxe#%&$@';
const sprites = {};
let cell = { w: 7, h: 10 };
function sprite(color) {
  const key = color + cell.w;
  if (!sprites[key]) {
    const dpr = Math.min(devicePixelRatio, 2);
    const s = document.createElement('canvas');
    s.width = RAMP.length * cell.w * dpr; s.height = cell.h * dpr;
    const c = s.getContext('2d');
    c.scale(dpr, dpr); c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `700 ${cell.h + 1}px ui-monospace, "DejaVu Sans Mono", Menlo, Consolas, monospace`;
    [...RAMP].forEach((ch, i) => c.fillText(ch, i * cell.w + cell.w / 2, cell.h / 2));
    sprites[key] = { img: s, dpr };
  }
  return sprites[key];
}

// ---------- фигуры: рисуем на скрытом холсте и переводим в клетки с символами ----------
const SHAPES = {
  word: (c, w, h, text) => {
    c.font = `800 100px "Tektur Variable"`;
    const lines = text.split('|');
    const size = Math.min((w * 0.94 * 100) / Math.max(...lines.map((l) => c.measureText(l).width)), (h * 0.8) / lines.length);
    c.font = `800 ${size}px "Tektur Variable"`;
    lines.forEach((l, i) => c.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 0.98));
  },
  phone: (c, w, h) => {
    const ph = h * 0.9, pw = Math.min(ph * 0.5, w * 0.8), x = (w - pw) / 2, y = (h - ph) / 2;
    c.lineWidth = pw * 0.035; c.beginPath(); c.roundRect(x, y, pw, ph, pw * 0.14); c.stroke();
    const r = (rx, ry, rw, rh) => { c.beginPath(); c.roundRect(x + pw * rx, y + ph * ry, pw * rw, ph * rh, 6); c.fill(); };
    r(0.36, 0.04, 0.28, 0.018); r(0.1, 0.11, 0.8, 0.26); r(0.1, 0.42, 0.62, 0.035); r(0.1, 0.49, 0.48, 0.022);
    r(0.1, 0.56, 0.37, 0.16); r(0.53, 0.56, 0.37, 0.16); r(0.1, 0.8, 0.8, 0.075);
  },
  // ценник со знаком тенге
  tag: (c, w, h) => {
    const s = Math.min(w, h) * 0.86;
    c.translate(w / 2, h / 2); c.rotate(-0.32);
    c.lineWidth = s * 0.05; c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-s * 0.5, 0); c.lineTo(-s * 0.24, -s * 0.31); c.lineTo(s * 0.46, -s * 0.31);
    c.lineTo(s * 0.46, s * 0.31); c.lineTo(-s * 0.24, s * 0.31); c.closePath(); c.stroke();
    c.beginPath(); c.arc(-s * 0.27, 0, s * 0.055, 0, 7); c.stroke();
    const bar = (x, y, bw, bh) => c.fillRect(s * x, s * y, s * bw, s * bh);
    bar(-0.06, -0.2, 0.4, 0.065); bar(-0.06, -0.08, 0.4, 0.065); bar(0.1, -0.08, 0.08, 0.3);
  },
  // шестерёнка: проект под свою задачу
  gear: (c, w, h) => {
    const r = Math.min(w, h) * 0.42;
    c.translate(w / 2, h / 2);
    c.beginPath();
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const k = i % 5 < 3 ? r : r * 0.76;
      c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k);
    }
    c.closePath();
    c.moveTo(r * 0.34, 0);
    c.arc(0, 0, r * 0.34, 0, Math.PI * 2, true);
    c.fill('evenodd');
  },
  // два облачка переписки: вопрос и ответ
  chat: (c, w, h) => {
    const s = Math.min(w, h * 1.1);
    c.translate(w / 2 - s / 2, h / 2 - s * 0.42);
    c.lineWidth = s * 0.028; c.lineJoin = 'round';
    c.beginPath(); c.roundRect(0, 0, s * 0.68, s * 0.38, s * 0.09); c.stroke();
    c.beginPath(); c.moveTo(s * 0.1, s * 0.38); c.lineTo(s * 0.07, s * 0.5); c.lineTo(s * 0.23, s * 0.38); c.stroke();
    for (const x of [0.17, 0.34, 0.51]) { c.beginPath(); c.arc(s * x, s * 0.19, s * 0.045, 0, 7); c.fill(); }
    c.beginPath(); c.roundRect(s * 0.34, s * 0.5, s * 0.66, s * 0.28, s * 0.08); c.fill();
    c.beginPath(); c.moveTo(s * 0.76, s * 0.76); c.lineTo(s * 0.93, s * 0.9); c.lineTo(s * 0.92, s * 0.74); c.fill();
  },
  globe: (c, w, h) => {
    const R = Math.min(w, h) * 0.42; c.lineWidth = R * 0.022; c.translate(w / 2, h / 2);
    for (const k of [1, 0.68, 0.34]) { c.beginPath(); c.ellipse(0, 0, R * k, R, 0, 0, 7); c.stroke(); c.beginPath(); c.ellipse(0, 0, R, R * k * 0.55, 0, 0, 7); c.stroke(); }
  },
};
// главная крутит фигуры по кругу, у остальных каналов своя фигура
const sequence = () => [
  [['word', 'LIW'], ['phone'], ['word', t('shape')], ['globe']],
  [['phone']],
  [['tag']],
  [['gear']],
  [['chat']],
][channel];

function targets([name, text]) {
  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.round(box.w)); off.height = Math.max(1, Math.round(box.h));
  const c = off.getContext('2d', { willReadFrequently: true });
  c.fillStyle = c.strokeStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  SHAPES[name](c, off.width, off.height, text);
  const data = c.getImageData(0, 0, off.width, off.height).data;
  const pts = [];
  if (name === 'word') {
    const step = W < 700 ? 4 : 5;
    for (let y = 0; y < off.height; y += step) for (let x = 0; x < off.width; x += step) {
      if (data[(y * off.width + x) * 4 + 3] > 128) pts.push([box.x + x, box.y + y, -1]);
    }
    return pts;
  }
  for (let y = 0; y + cell.h <= off.height; y += cell.h) for (let x = 0; x + cell.w <= off.width; x += cell.w) {
    let sum = 0;
    for (let i = 1; i < 4; i++) for (let j = 1; j < 4; j++) {
      sum += data[(Math.floor(y + (cell.h * j) / 4) * off.width + Math.floor(x + (cell.w * i) / 4)) * 4 + 3];
    }
    const cover = sum / (9 * 255);
    if (cover < 0.2) continue;
    // «свет» по диагонали, чтобы внутри фигуры тоже были разные символы
    const light = 0.62 + 0.38 * Math.sin((x / off.width) * 5 + (y / off.height) * 7);
    const glyph = Math.min(RAMP.length - 1, Math.floor(cover * light * RAMP.length));
    pts.push([box.x + x, box.y + y, glyph]);
  }
  return pts;
}

function morph(i) {
  shapeIndex = (i + sequence().length) % sequence().length;
  const pts = targets(sequence()[shapeIndex]);
  if (!pts.length) return;
  while (dots.length < pts.length) dots.push({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0 });
  dots.length = pts.length;
  pts.sort(() => Math.random() - 0.5);
  dots.forEach((d, k) => {
    [d.tx, d.ty, d.g] = pts[k];
    d.z = Math.random() * 2 - 1;
    // у каждого символа свой радиус и своя дальность отлёта: край «дырки» получается мягким
    d.reach = 38 + Math.random() * 40;
    d.push = 6 + Math.random() ** 1.6 * 42;
    d.swerve = (Math.random() - 0.5) * 1.2;
    if (calm) { d.x = d.tx; d.y = d.ty; }
  });
  jolt = 1;
}

function resize() {
  const dpr = Math.min(devicePixelRatio, 2);
  W = canvas.clientWidth; H = canvas.clientHeight;
  cell = W < 700 ? { w: 5, h: 7 } : { w: 7, h: 10 };
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // место для фигуры: справа от текста, на узком экране над ним
  box = innerWidth > 900
    ? { x: W * 0.54, y: H * 0.14, w: W * 0.42, h: H * 0.72 }
    : { x: 16, y: 62, w: W - 32, h: H - 74 };
  morph(shapeIndex);
}

// ---------- провода с бегущими сигналами ----------
function wires(time, color) {
  ctx.lineWidth = 1;
  for (let i = 0; i < 7; i++) {
    const y0 = H * (0.04 + i * 0.045) + mouse.ny * i * 3;
    const y1 = H * (0.2 - i * 0.012);
    const sag = H * (0.1 + (i % 3) * 0.05) + Math.sin(time * 0.6 + i) * 4;
    const cx = W * (0.5 + mouse.nx * 0.05), cy = (y0 + y1) / 2 + sag;
    ctx.globalAlpha = 0.16; ctx.strokeStyle = color;
    ctx.beginPath(); ctx.moveTo(-20, y0); ctx.quadraticCurveTo(cx, cy, W + 20, y1); ctx.stroke();
    const k = (time * (0.05 + (i % 4) * 0.018) + i * 0.37) % 1;
    const q = (a, b, c) => (1 - k) * (1 - k) * a + 2 * (1 - k) * k * b + k * k * c;
    ctx.globalAlpha = 0.9; ctx.fillStyle = color;
    ctx.fillRect(q(-20, cx, W + 20) - 7, q(y0, cy, y1) - 1, 14, 2);
  }
}

function frame(ms) {
  const time = ms / 1000;
  const light = root.dataset.theme === 'light';
  const ink = light ? '#0b0f14' : '#e8f1ff';
  ctx.clearRect(0, 0, W, H);
  wires(time, ink);
  jolt *= 0.94;
  const cx = box.x + box.w / 2;
  const turn = Math.sin(time * 0.5) * 0.14 + mouse.nx * 0.5;
  const split = 1.2 + jolt * 9;
  const passes = [[-split, light ? '#00a6c8' : '#38e1ff', 0.4], [split, light ? '#e0245e' : '#ff3d6e', 0.32], [0, ink, 1]];
  const pos = dots.map((d) => {
    // цель символа мягко отодвигается от курсора
    let gx = d.tx, gy = d.ty;
    const mx = d.tx - mouse.x, my = d.ty - mouse.y, dist = Math.hypot(mx, my);
    if (dist < d.reach) {
      const f = (1 - (dist / d.reach) ** 2) ** 2;
      const angle = Math.atan2(my, mx) + d.swerve;
      gx += Math.cos(angle) * d.push * f;
      gy += Math.sin(angle) * d.push * f;
    }
    d.vx = (d.vx + (gx - d.x) * 0.014) * 0.84;
    d.vy = (d.vy + (gy - d.y) * 0.014) * 0.84;
    d.x += d.vx; d.y += d.vy;
    // лёгкий объёмный поворот
    const rx = d.x - cx;
    const x = cx + rx * Math.cos(turn) + d.z * 10 * Math.sin(turn);
    const glitch = jolt > 0.2 && Math.sin(d.ty * 0.09 + time * 40) > 0.93 ? jolt * 22 : 0;
    // изредка символ «мигает» соседним
    if (!calm && d.g >= 0 && Math.random() < 0.002) d.g = Math.max(0, Math.min(RAMP.length - 1, d.g + (Math.random() < 0.5 ? -1 : 1)));
    return [x + glitch, d.y + Math.sin(time * 2 + d.tx * 0.03) * 0.8, d.g];
  });
  for (const [dx, color, alpha] of passes) {
    const { img, dpr } = sprite(color);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    for (const [x, y, g] of pos) {
      if (g < 0) ctx.fillRect(x + dx, y, 2.4, 2.4);
      else ctx.drawImage(img, g * cell.w * dpr, 0, cell.w * dpr, cell.h * dpr, x + dx, y, cell.w, cell.h);
    }
  }
  ctx.globalAlpha = 1;
  if (!calm) requestAnimationFrame(frame);
}

// ---------- управление ----------
const HASH = ['', '#advantages', '#price', '#custom', '#faq'];
const NAMES = ['c0', 'c1', 'c2', 'cp', 'c3'];
const noise = document.getElementById('static');
const panels = [...document.querySelectorAll('.panel')];
const onChange = () => { if (calm) frame(0); };

function paint() {
  document.getElementById('ch-n').textContent = `CH 0${channel + 1}`;
  document.getElementById('ch-name').textContent = t(NAMES[channel]);
  document.querySelectorAll('[data-ch]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.ch) === channel)));
  panels.forEach((p, i) => p.classList.toggle('on', i === channel));
}
function auto() { clearInterval(timer); if (!calm && channel === 0) timer = setInterval(() => morph(shapeIndex + 1), 5200); }
function go(n) {
  channel = (n + HASH.length) % HASH.length;
  // короткая помеха и щелчок при смене канала
  noise.classList.remove('on');
  void noise.offsetWidth;
  noise.classList.add('on');
  click(true);
  shapeIndex = 0;
  paint();
  panels[channel].scrollTop = 0;
  history.replaceState(null, '', HASH[channel] || location.pathname);
  if (box) { morph(0); auto(); }
  if (phone()) {
    // на телефоне все каналы идут подряд: прокручиваем к нужному
    jumping = performance.now() + 900;
    const y = channel ? panels[channel].getBoundingClientRect().top + scrollY - canvas.clientHeight : 0;
    scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' });
  }
  onChange();
}

// ---------- телефон: фигура наверху меняется, пока листаешь ----------
const phone = () => innerWidth <= 900;
let jumping = 0;
function follow() {
  if (!phone() || performance.now() < jumping) return;
  const line = innerHeight * 0.68;
  let now = 0;
  panels.forEach((p, i) => { if (p.getBoundingClientRect().top < line) now = i; });
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) now = panels.length - 1;
  document.body.classList.toggle('scrolled', scrollY > 40);
  if (now === channel) return;
  channel = now;
  shapeIndex = 0;
  paint();
  history.replaceState(null, '', HASH[channel] || location.pathname);
  if (box) { morph(0); auto(); }
  onChange();
}
addEventListener('scroll', follow, { passive: true });

// в конце каждого раздела кнопка, чтобы было понятно, что есть продолжение
panels.slice(0, -1).forEach((panel, i) => {
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'next-ch';
  next.innerHTML = '<span></span><b></b>';
  next.addEventListener('click', () => go(i + 1));
  panel.append(next);
});
function paintNext() {
  panels.slice(0, -1).forEach((panel, i) => {
    panel.querySelector('.next-ch span').textContent = i ? t('m.next') : t('m.down');
    panel.querySelector('.next-ch b').textContent = t(NAMES[i + 1]);
  });
}

document.querySelectorAll('[data-ch]').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.ch))));
document.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => go(channel + Number(b.dataset.step))));
addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(channel + 1); if (e.key === 'ArrowLeft') go(channel - 1); });
addEventListener('hashchange', () => go(Math.max(0, HASH.indexOf(location.hash))));
const screenEl = canvas.parentElement;
screenEl.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  mouse.nx = mouse.x / W - 0.5; mouse.ny = mouse.y / H - 0.5;
});
screenEl.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; mouse.nx = mouse.ny = 0; });
screenEl.addEventListener('click', (e) => {
  if (channel === 0 && !e.target.closest('a, button')) { morph(shapeIndex + 1); auto(); }
});
// ---------- листание: колесо, тачпад и свайп переключают каналы ----------
// Сначала прокручивается текст канала, и только на его краю канал меняется.
const edge = (el, dir) => (dir > 0 ? el.scrollTop + el.clientHeight >= el.scrollHeight - 2 : el.scrollTop <= 1);
const step = (dir) => { const n = channel + dir; if (n >= 0 && n < HASH.length) go(n); };
let lastWheel = 0, sum = 0, locked = false;
addEventListener('wheel', (e) => {
  if (innerWidth <= 900 || e.ctrlKey) return;
  const now = performance.now();
  const quiet = now - lastWheel > 220; // инерция тачпада не должна пролистать всё сразу
  lastWheel = now;
  if (quiet) { sum = 0; locked = false; }
  const dir = Math.sign(e.deltaY);
  if (!dir || locked || !edge(panels[channel], dir)) return;
  sum += e.deltaY;
  if (Math.abs(sum) > 50) { locked = true; sum = 0; step(dir); }
}, { passive: true });

let touch = null;
addEventListener('touchstart', (e) => {
  const page = document.scrollingElement;
  const p = e.touches[0];
  touch = phone() || e.target.closest('.deck') ? null : { x: p.clientX, y: p.clientY, top: edge(page, -1), bottom: edge(page, 1) };
}, { passive: true });
addEventListener('touchend', (e) => {
  if (!touch) return;
  const dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
  if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  else if (innerWidth <= 900 && Math.abs(dy) > 80 && Math.abs(dy) > Math.abs(dx) * 1.5) {
    if (dy < 0 && touch.bottom) step(1);
    if (dy > 0 && touch.top) step(-1);
  }
  touch = null;
}, { passive: true });

let lastWidth = innerWidth;
let lastHeight = innerHeight;
addEventListener('resize', () => {
  // на телефоне адресная строка меняет только высоту: фигуру не пересобираем
  if (innerWidth <= 900 && innerWidth === lastWidth && innerHeight !== lastHeight) return;
  lastWidth = innerWidth; lastHeight = innerHeight;
  resize();
  onChange();
});

channel = Math.max(0, HASH.indexOf(location.hash));
setupPage(() => { paint(); paintNext(); if (box) { resize(); onChange(); } });
document.fonts.load('800 100px "Tektur Variable"', 'LIWВАШСАЙТ').finally(() => {
  resize(); auto(); requestAnimationFrame(frame);
  if (phone() && channel) go(channel);
});
