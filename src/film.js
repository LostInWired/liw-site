// Телефон: весь экран это ASCII-фильм, прокрутка выбирает сцену.
import { setupPage } from './common.js';
import './film.css';

const film = document.getElementById('film');
const out = film.getContext('2d');
const low = document.createElement('canvas');         // кадр в «одна клетка = один пиксель»
const g = low.getContext('2d', { willReadFrequently: true });
const cards = [...document.querySelectorAll('.film__cards section')];
const track = document.getElementById('track');
const progress = document.getElementById('progress');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RAMP = ' .·:-~=+*#%@';
const CW = 6, CH = 9;
const SS = 3;          // каждую клетку считаем по 9 точкам: края не дрожат
const TONES = 12;
let W, H, cols, rows, atlas, seeds, dpr, active = -1;
let previous = 0, changed = -10, level, last = 0;

const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => { const x = clamp(v); return x * x * (3 - 2 * x); };
const grey = (v) => `rgb(${v},${v},${v})`;
const box = (x, y, w, h, r, v) => { g.fillStyle = grey(v); g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const word = (s, x, y, size, v) => { g.fillStyle = grey(v); g.font = `900 ${size}px "Tektur Variable"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };

// ---------- сцены. k: прогресс внутри сцены 0..1, t: время ----------
// Рисуем в обычных пикселях экрана, яркость превращается в символ.
const SCENES = [
  (k, t, cx, cy, s) => { // LIW с волной света
    const shine = g.createLinearGradient(cx - s, cy - s, cx + s, cy + s);
    const at = 0.5 + 0.42 * Math.sin(t * 0.7);
    shine.addColorStop(0, grey(150)); shine.addColorStop(clamp(at), grey(255)); shine.addColorStop(1, grey(165));
    g.fillStyle = shine; g.font = `900 ${s * 0.5 * (0.85 + k * 0.2)}px "Tektur Variable"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('LIW', cx, cy);
  },
  (k, t, cx, cy, s) => { // вращающийся глобус с настоящей тенью
    const R = s * 0.5 * (0.7 + 0.3 * ease(k * 1.6)), spin = t * 0.22 + k * 1.5;
    const light = g.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.05, cx, cy, R);
    light.addColorStop(0, grey(170)); light.addColorStop(0.7, grey(70)); light.addColorStop(1, grey(40));
    g.fillStyle = light; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    g.strokeStyle = grey(225); g.lineWidth = CW * 1.1;
    for (let i = 0; i < 4; i++) { const a = spin + (i * Math.PI) / 4; g.beginPath(); g.ellipse(cx, cy, Math.abs(Math.cos(a)) * R, R, 0, 0, 7); g.stroke(); }
    for (const y of [-0.55, 0, 0.55]) { g.beginPath(); g.ellipse(cx, cy + y * R, Math.sqrt(1 - y * y) * R, R * 0.07, 0, 0, 7); g.stroke(); }
    // метка «вы здесь»
    const px = cx + Math.cos(spin * 0.8) * R * 0.55, py = cy - R * 0.2;
    g.fillStyle = grey(255); g.beginPath(); g.arc(px, py, CW * (2.2 + Math.sin(t * 2.4) * 0.8), 0, 7); g.fill();
  },
  (k, t, cx, cy, s) => { // телефон выезжает, блоки сайта встают по одному
    const w = s * 0.62, h = s * 1.12, x = cx - w / 2, y = cy - h / 2 + (1 - ease(k * 3)) * s * 0.6;
    box(x, y, w, h, w * 0.14, 255); box(x + CW, y + CH, w - CW * 2, h - CH * 2, w * 0.11, 0);
    const blocks = [[0.1, 0.07, 0.4, 0.045, 255], [0.1, 0.15, 0.8, 0.26, 150], [0.1, 0.45, 0.65, 0.045, 255], [0.1, 0.53, 0.5, 0.03, 110], [0.1, 0.61, 0.37, 0.15, 90], [0.53, 0.61, 0.37, 0.15, 90], [0.1, 0.81, 0.8, 0.085, 255]];
    blocks.forEach(([bx, by, bw, bh, v], i) => {
      const a = ease(k * 9 - i * 0.8);
      if (a > 0) box(x + bx * w + (1 - a) * (i % 2 ? w : -w) * 0.6, y + by * h, bw * w, bh * h, CW, v);
    });
  },
  (k, t, cx, cy, s) => { // сообщения прилетают стопкой
    for (let i = 0; i < 4; i++) {
      const a = ease(k * 6 - i);
      if (a <= 0) continue;
      const w = s * 0.82, h = s * 0.2, side = i % 2 ? 1 : -1;
      const x = cx - w / 2 + side * s * 0.1 + side * (1 - a) * s, y = cy - s * 0.52 + i * s * 0.27 + Math.sin(t * 2 + i) * 3;
      box(x, y, w, h, h * 0.4, i === 3 ? 235 : 80);
      g.fillStyle = grey(i === 3 ? 0 : 255);
      g.beginPath(); g.arc(x + h * 0.5, y + h / 2, h * 0.24, 0, 7); g.fill();
      box(x + h, y + h * 0.26, w * 0.5, h * 0.16, 3, i === 3 ? 0 : 255);
      box(x + h, y + h * 0.58, w * 0.34, h * 0.14, 3, i === 3 ? 60 : 170);
    }
  },
  (k, t, cx, cy, s) => { // объёмная галочка покачивается
    const turn = Math.sin(t * 0.7) * 0.9, flat = Math.cos(turn);
    for (let d = 10; d >= 0; d--) {
      g.save(); g.translate(cx + Math.sin(turn) * d * CW * 0.55, cy); g.scale(Math.max(0.08, Math.abs(flat)), 1);
      g.strokeStyle = grey(d ? 55 : 255); g.lineWidth = s * 0.17; g.lineCap = g.lineJoin = 'round';
      g.beginPath(); g.moveTo(-s * 0.38, 0); g.lineTo(-s * 0.1, s * 0.28); g.lineTo(s * 0.4, -s * 0.26); g.stroke();
      g.restore();
    }
  },
  (k, t, cx, cy, s) => { // столбики растут
    for (let i = 0; i < 5; i++) {
      const h = s * (0.2 + i * 0.17) * ease(k * 4 - i * 0.35) * (1 + Math.sin(t * 2.4 + i) * 0.04);
      const x = cx - s * 0.48 + i * s * 0.2;
      box(x, cy + s * 0.5 - h, s * 0.14, h, CW, 90 + i * 40);
      box(x, cy + s * 0.5 - h, s * 0.14, CH, 2, 255);
    }
  },
  (k, t, cx, cy, s) => { // шестерёнка: проект под задачу
    const r = s * 0.46, turn = t * 0.25 + k;
    g.fillStyle = grey(230); g.beginPath();
    for (let i = 0; i < 40; i++) { const a = turn + (i / 40) * Math.PI * 2, q = i % 5 < 3 ? r : r * 0.76; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
    g.closePath(); g.moveTo(cx + r * 0.34, cy); g.arc(cx, cy, r * 0.34, 0, Math.PI * 2, true); g.fill('evenodd');
  },
  (k, t, cx, cy, s) => { // вопрос и ответ
    const bob = Math.sin(t * 1.4) * 4;
    box(cx - s * 0.44, cy - s * 0.38 + bob, s * 0.62, s * 0.32, s * 0.09, 110);
    for (const x of [-0.29, -0.13, 0.03]) box(cx + x * s - s * 0.04, cy - s * 0.26 + bob, s * 0.08, s * 0.08, s * 0.04, 255);
    box(cx - s * 0.18, cy + s * 0.04 - bob, s * 0.62, s * 0.3, s * 0.09, 220);
    box(cx - s * 0.08, cy + s * 0.12 - bob, s * 0.42, s * 0.04, 4, 0); box(cx - s * 0.08, cy + s * 0.22 - bob, s * 0.3, s * 0.04, 4, 0);
  },
  (k, t, cx, cy, s) => { // самолётик летит сквозь тоннель
    g.strokeStyle = grey(70); g.lineWidth = CW;
    for (let i = 0; i < 6; i++) { const z = (i / 6 + t * 0.09) % 1; g.strokeStyle = grey(Math.round(100 * Math.sin(Math.PI * z))); g.beginPath(); g.arc(cx, cy, z * z * s * 1.2, 0, 7); g.stroke(); }
    const a = ease(k * 2.5), px = cx + (1 - a) * -s, py = cy + Math.sin(t * 2) * 8;
    g.fillStyle = grey(255); g.beginPath(); g.moveTo(px + s * 0.44, py - s * 0.34); g.lineTo(px - s * 0.44, py - s * 0.02); g.lineTo(px - s * 0.08, py + s * 0.08); g.fill();
    g.fillStyle = grey(165); g.beginPath(); g.moveTo(px + s * 0.44, py - s * 0.34); g.lineTo(px + s * 0.16, py + s * 0.36); g.lineTo(px - s * 0.04, py + s * 0.13); g.fill();
  },
];

function resize() {
  dpr = Math.min(devicePixelRatio, 2);
  W = film.clientWidth; H = film.clientHeight;
  film.width = W * dpr; film.height = H * dpr;
  cols = Math.ceil(W / CW); rows = Math.ceil(H / CH);
  low.width = cols * SS; low.height = rows * SS;
  level = new Float32Array(cols * rows);
  // все символы рисуем один раз, потом только копируем: так телефону легче
  atlas = document.createElement('canvas');
  atlas.width = RAMP.length * CW * dpr; atlas.height = TONES * CH * dpr;
  const a = atlas.getContext('2d');
  a.scale(dpr, dpr); a.font = `700 ${CH}px ui-monospace, "DejaVu Sans Mono", Menlo, monospace`; a.textAlign = 'center'; a.textBaseline = 'middle';
  const light = document.documentElement.dataset.theme === 'light';
  const from = light ? [170, 182, 200] : [48, 62, 88];
  const to = light ? [8, 12, 20] : [244, 248, 255];
  for (let row = 0; row < TONES; row++) {
    const k = row / (TONES - 1);
    a.fillStyle = `rgb(${from.map((v, n) => Math.round(v + (to[n] - v) * k)).join(',')})`;
    [...RAMP].forEach((c, i) => a.fillText(c, i * CW + CW / 2, row * CH + CH / 2));
  }
  track.style.height = `${(cards.length - 1) * 90 + 100}vh`;
}

// zoom: сцена чуть приближается или отдаляется, alpha: насколько она проявлена
function render(scene, k, t, zoom, alpha) {
  const stage = H * 0.56, cx = W / 2, cy = 84 + (stage - 84) / 2;
  g.save();
  g.setTransform(SS / CW, 0, 0, SS / CH, 0, 0);
  g.translate(cx, cy); g.scale(zoom, zoom); g.translate(-cx, -cy);
  // чёрный фон под сценой, чтобы проявление шло поверх предыдущей
  const layer = g.globalAlpha;
  g.globalAlpha = alpha;
  SCENES[scene](k, t, cx, cy, Math.min(W * 0.9, (stage - 84) / 1.14, 440));
  g.globalAlpha = layer;
  g.restore();
}

const stageCanvas = document.createElement('canvas');
function frame(ms) {
  const t = calm ? 0 : ms / 1000;
  const max = document.documentElement.scrollHeight - innerHeight;
  const total = clamp(scrollY / (max || 1));
  // прокрутка только выбирает сцену, а переход идёт по времени и всегда доигрывается
  const i = Math.round(total * (cards.length - 1));
  if (i !== active) {
    previous = Math.max(0, active);
    changed = active < 0 ? -10 : ms / 1000;
    active = i;
    cards.forEach((c, n) => c.classList.toggle('on', n === i));
    document.body.classList.toggle('film-end', i === cards.length - 1);
  }
  const since = ms / 1000 - changed;
  const e = calm ? 1 : ease(since / 1.1);
  const k = calm ? 1 : 0.2 + 0.55 * ease(since / 2);

  // старая сцена уходит вперёд и гаснет, новая подплывает из глубины
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, low.width, low.height);
  if (e < 1) {
    render(previous, 0.75, t, 1 + e * 0.5, 1);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = ease(e * 1.4); g.fillStyle = '#000'; g.fillRect(0, 0, low.width, low.height);
    g.globalAlpha = 1;
  }
  // новая сцена рисуется на отдельном слое и накладывается целиком: полупрозрачность без «швов»
  if (stageCanvas.width !== low.width || stageCanvas.height !== low.height) { stageCanvas.width = low.width; stageCanvas.height = low.height; }
  const keep = g.getImageData(0, 0, low.width, low.height);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, low.width, low.height);
  render(i, k, t, 0.65 + 0.35 * e, 1);
  const fresh = g.getImageData(0, 0, low.width, low.height).data;
  const old = keep.data;
  const alpha = ease(e * 1.3 - 0.2);

  out.setTransform(1, 0, 0, 1, 0, 0);
  out.fillStyle = document.documentElement.dataset.theme === 'light' ? '#e9edf2' : '#05070a'; out.fillRect(0, 0, film.width, film.height);
  const cw = CW * dpr, ch = CH * dpr;
  // яркость каждой клетки догоняет цель постепенно: ничего не мигает
  const follow = calm ? 1 : 1 - Math.exp(-Math.min(0.1, (ms - last) / 1000) * 11);
  last = ms;
  const line = low.width * 4;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let sum = 0;
    const base = y * SS * line + x * SS * 4;
    for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
      const at = base + sy * line + sx * 4;
      sum += old[at] * (1 - alpha) + fresh[at] * alpha;
    }
    const n = y * cols + x;
    level[n] += (sum / (SS * SS * 255) - level[n]) * follow;
    const v = level[n];
    if (v < 0.07) continue;
    const glyph = Math.min(RAMP.length - 1, Math.max(1, Math.round(v * (RAMP.length - 1))));
    const tone = Math.min(TONES - 1, Math.round(Math.sqrt(v) * (TONES - 1)));
    out.drawImage(atlas, glyph * cw, tone * ch, cw, ch, x * cw, y * ch, cw, ch);
  }

  progress.style.transform = `scaleX(${total})`;
  requestAnimationFrame(frame);
}

// меню и адреса вида /#price ведут к нужной сцене
const CHANNELS = [0, 2, 4, 6, 7];
const HASH = ['', '#advantages', '#price', '#custom', '#faq'];
function go(scene, smooth = true) {
  const max = document.documentElement.scrollHeight - innerHeight;
  scrollTo({ top: (max * scene) / (cards.length - 1), behavior: smooth && !calm ? 'smooth' : 'auto' });
}
document.querySelectorAll('[data-ch]').forEach((b) => b.addEventListener('click', () => setTimeout(() => go(CHANNELS[b.dataset.ch]), 30)));
addEventListener('hashchange', () => { const n = HASH.indexOf(location.hash); if (n >= 0) go(CHANNELS[n]); });

// вопросы раскрываются и закрываются плавно, открыт всегда только один
const questions = [...document.querySelectorAll('.film__faq details')];
function slide(item, open) {
  const answer = item.querySelector('p');
  item.classList.toggle('open', open);
  answer.getAnimations().forEach((a) => a.cancel());
  if (open) item.open = true;
  if (!item.open) return;
  if (calm) { item.open = open; return; }
  const full = { height: `${answer.scrollHeight}px`, opacity: 1, paddingBottom: '10px' };
  const none = { height: '0px', opacity: 0, paddingBottom: '0px' };
  const motion = answer.animate(open ? [none, full] : [full, none], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)', fill: open ? 'none' : 'forwards' });
  if (!open) motion.onfinish = () => { item.open = false; motion.cancel(); };
}
for (const item of questions) {
  item.querySelector('summary').addEventListener('click', (e) => {
    e.preventDefault();
    const open = !item.classList.contains('open');
    for (const other of questions) if (other !== item && other.classList.contains('open')) slide(other, false);
    slide(item, open);
  });
}

let width = innerWidth;
addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; resize(); } });
let ready = false;
setupPage(() => { if (ready) resize(); });   // смена языка или темы
document.fonts.load('900 100px "Tektur Variable"', 'LIW').finally(() => {
  resize(); ready = true;
  const n = HASH.indexOf(location.hash);
  if (n > 0) go(CHANNELS[n], false);
  requestAnimationFrame(frame);
});
