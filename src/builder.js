// Конструктор: выбор, предпросмотр в телефоне, расчёт цены.
import '@fontsource-variable/onest/wght.css';
import '@fontsource-variable/geologica/wght.css';
import '@fontsource-variable/cormorant/wght.css';
import '@fontsource-variable/unbounded/wght.css';
import '@fontsource-variable/rubik/wght.css';
import '@fontsource-variable/montserrat/wght.css';
import '@fontsource-variable/playfair-display/wght.css';
import '@fontsource-variable/oswald/wght.css';
import '@fontsource-variable/comfortaa/wght.css';
import '@fontsource-variable/caveat/wght.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import '@fontsource-variable/lora/wght.css';
import { setupPage, t, waLink } from './common.js';
import { BASE, PRICES } from './prices.js';
import { click } from './sound.js';
import './builder.css';

const form = document.getElementById('build');
const mock = document.getElementById('mock');
const screen = document.getElementById('screen');
const biz = document.getElementById('biz');
const form_ = form;
const pickers = { '--a': document.getElementById('own'), '--bg': document.getElementById('own-bg'), '--fg': document.getElementById('own-fg') };
const totalEl = document.getElementById('total');
const send = document.getElementById('send');
const custom = {}; // свои цвета поверх палитры: --a, --bg, --fg
const added = new Set(); // функции, которые включились сами из-за другого выбора
const ownText = document.getElementById('own-text');
const EXPLAIN = ['online', 'delivery', 'booking', 'cart', 'reviews', 'certs', 'blog', 'admin', 'account'];
const box = (value) => form.querySelector(`input[name="ft"][value="${value}"]`);
const isShop = () => form.querySelector('input[name="type"]:checked').value === 'shop';

// связанные функции: магазину нужны каталог и корзина, корзине каталог, кабинету админ-панель
function link() {
  const need = new Set();
  if (isShop()) need.add('catalog').add('cart');
  if (box('cart').checked || need.has('cart')) need.add('catalog');
  if (box('account').checked) need.add('admin');
  for (const value of added) if (!need.has(value)) { box(value).checked = false; added.delete(value); }
  for (const value of need) if (!box(value).checked) { box(value).checked = true; added.add(value); }
}

// что входит в тип «магазин», отдельно не оплачивается
const priceOf = (group, value) => (group === 'ft' && isShop() && (value === 'catalog' || value === 'cart') ? 0 : PRICES[group][value]);
const ownSomewhere = (data) => ['style', 'font', 'hero', 'bg'].some((k) => data.get(k) === 'own');
const word = (prefix, value) => (value === 'own' ? t('own') : t(`${prefix}.${value}`));

function explain(data) {
  const items = data.getAll('ft').filter((f) => EXPLAIN.includes(f));
  if (isShop()) items.unshift('shop');
  document.getElementById('info').hidden = !items.length;
  document.getElementById('info-list').replaceChildren(...items.map((f) => el('li', '', t(`info.${f}`))));
  document.getElementById('own-box').hidden = !ownSomewhere(data);
}
let shown = BASE;
let frame = 0;

const money = (n) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₸`;
const el = (tag, cls, text) => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; return n; };
const many = (cls, count, tag = 'i') => { const box = el('div', cls); for (let i = 0; i < count; i++) box.append(el(tag, '')); return box; };

const BLOCKS = {
  online: () => many('v-cart', 2),
  video: () => many('v-video', 1), beforeafter: () => many('v-grid2', 2), blog: () => many('v-rows', 3),
  certs: () => many('v-promo', 1), delivery: () => many('v-map', 1), insta: () => many('v-grid3', 6),
  adv: () => many('v-rows', 3), about: () => many('v-quote', 3),
  prices: () => many('v-rows', 3), map: () => many('v-map', 1), faq: () => many('v-rows', 3),
  gallery: () => many('v-grid3', 6), reviews: () => many('v-quote', 3), promo: () => many('v-promo', 1),
  team: () => many('v-team', 4), catalog: () => many('v-grid2', 4), calc: () => many('v-range', 1),
  booking: () => { const box = el('div', 'v-slots'); ['10:00', '12:30', '15:00', '18:30'].forEach((s) => box.append(el('i', '', s))); return box; },
  cart: () => many('v-cart', 2), admin: () => many('v-bars', 7), account: () => many('v-rows', 2),
};

function total(data) {
  let sum = BASE;
  for (const group of ['type', 'anim', 'lang']) sum += PRICES[group][data.get(group)];
  for (const group of ['ft', 'extra']) for (const v of data.getAll(group)) sum += priceOf(group, v);
  return sum;
}

function countTo(target) {
  cancelAnimationFrame(frame);
  const from = shown;
  const start = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - start) / 450);
    shown = Math.round((from + (target - from) * (1 - (1 - k) ** 3)) / 100) * 100;
    totalEl.textContent = money(k === 1 ? target : shown);
    if (k < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

function preview(data) {
  for (const key of ['style', 'pal', 'font', 'shape', 'anim', 'size', 'head', 'hero', 'btn', 'cards', 'photo', 'bg']) mock.dataset[key] = data.get(key);
  for (const name of Object.keys(pickers)) {
    if (custom[name]) mock.style.setProperty(name, custom[name]); else mock.style.removeProperty(name);
  }
  mock.toggleAttribute('data-own', Boolean(custom['--bg'] || custom['--fg']));
  const top = el('div', 'v-top');
  top.append(el('b', '', biz.value.trim() || t('phone.name')));
  const langs = { one: '', two: 'RU ҚАЗ', three: 'RU ҚАЗ EN' }[data.get('lang')];
  if (langs) top.append(el('small', '', langs));
  if (data.get('head') === 'cta') top.append(el('em', 'v-btn', t('phone.btn')));
  const parts = [top];
  if (data.get('type') !== 'landing') {
    parts.push(many('v-menu', data.get('type') === 'shop' ? 4 : 3));
  }
  const cover = el('div', 'v-cover');
  if (data.get('hero') === 'split') cover.append(el('i', 'v-pic'));
  cover.append(el('strong', '', t(`niche.${data.get('niche')}`)), el('span', 'v-btn', t('phone.btn')));
  parts.push(cover);
  if (data.get('type') === 'shop') parts.push(many('v-grid2', 2));
  for (const f of data.getAll('ft')) {
    const block = el('section', 'v-block');
    block.dataset.f = f;
    block.append(el('h4', '', t(`ft.${f}`)), BLOCKS[f]());
    parts.push(block);
  }
  const contacts = data.getAll('contact');
  if (contacts.length) {
    const bar = el('div', 'v-contacts');
    contacts.forEach((c) => bar.append(el('span', 'v-btn', t(`cnt.${c}`))));
    parts.push(bar);
  }
  const y = screen.scrollTop;
  screen.replaceChildren(...parts);
  screen.scrollTop = y;
}

function message(data, sum) {
  const list = (name, prefix) => data.getAll(name).map((v) => t(`${prefix}.${v}`)).join(', ');
  const one = (name, prefix) => word(prefix, data.get(name));
  const line = (label, value) => value && `${t(label)}: ${value}`;
  return [
    t('b.msg'),
    line('b.name', biz.value.trim()),
    line('b.type', one('type', 'type')),
    line('b.niche', one('niche', 'niche')),
    line('b.style', one('style', 'style')),
    line('b.color', [one('pal', 'pal'), custom['--a'] && `${t('b.accent')} ${custom['--a']}`, custom['--bg'] && `${t('b.bgc')} ${custom['--bg']}`, custom['--fg'] && `${t('b.fg')} ${custom['--fg']}`].filter(Boolean).join(', ')),
    ...['size', 'head', 'hero', 'btn', 'cards', 'photo', 'bg'].map((k) => line(`b.${k}`, one(k, k))),
    line('b.contacts', list('contact', 'cnt')),
    line('b.font', one('font', 'font')),
    line('b.shape', one('shape', 'shape')),
    line('b.ft', list('ft', 'ft')),
    data.getAll('ft').includes('online') && `${t('ft.online')}: ${t('price.ask')}`,
    line('b.anim', one('anim', 'anim')),
    line('b.lang', one('lang', 'lang')),
    line('b.to', list('to', 'ch')),
    line('b.extra', list('extra', 'extra')),
    ownSomewhere(data) && `${t('own')}: ${ownText.value.trim() || t('own.chat')}`,
    line('b.total', money(sum)),
    line('b.link', shareLink()),
  ].filter(Boolean).join('\n');
}

// ---------- ссылка на набор: весь выбор лежит в адресе после #, на сервер он не уходит ----------
function shareLink() {
  const params = new URLSearchParams();
  const data = new FormData(form);
  for (const key of new Set([...form.elements].filter((i) => i.type === 'checkbox' || i.type === 'radio').map((i) => i.name))) {
    params.set(key, data.getAll(key).join('.'));
  }
  if (biz.value.trim()) params.set('n', biz.value.trim());
  if (ownText.value.trim()) params.set('own', ownText.value.trim());
  for (const [name, value] of Object.entries(custom)) params.set(name.slice(2), value.slice(1));
  return `${location.origin}${location.pathname}#${params}`;
}

function restore() {
  const params = new URLSearchParams(location.hash.slice(1));
  if (![...params].length) return;
  for (const input of form.querySelectorAll('input[type="radio"], input[type="checkbox"]')) {
    if (!params.has(input.name)) continue;
    const chosen = params.get(input.name).split('.').includes(input.value);
    if (input.type === 'checkbox' || chosen) input.checked = chosen;
  }
  biz.value = (params.get('n') || '').slice(0, 40);
  ownText.value = (params.get('own') || '').slice(0, 200);
  for (const name of Object.keys(pickers)) {
    const value = params.get(name.slice(2));
    if (/^[0-9a-f]{6}$/i.test(value || '')) { custom[name] = `#${value}`; pickers[name].value = custom[name]; }
  }
}

function paint() {
  link();
  labels();
  const data = new FormData(form);
  const sum = total(data);
  preview(data);
  explain(data);
  countTo(sum);
  // любая кнопка WhatsApp на этой странице несёт весь заказ
  paintChoices();
  const href = waLink(message(data, sum));
  send.href = href;
  document.querySelectorAll('[data-wa]').forEach((a) => { a.href = href; });
}

function labels() {
  document.querySelectorAll('input[name="pal"]').forEach((i) => { i.setAttribute('aria-label', t(`pal.${i.value}`)); i.parentElement.title = t(`pal.${i.value}`); });
  document.querySelectorAll('[data-price]').forEach((em) => {
    const [group, value] = em.dataset.price.split(':');
    const p = priceOf(group, value);
    em.textContent = value === 'online' ? t('price.ask') : p ? `+${money(p)}` : t('b.free');
  });
}

form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('input', (e) => {
  const picked = Object.keys(pickers).find((name) => pickers[name] === e.target);
  if (picked) custom[picked] = e.target.value;
  if (e.target.name === 'pal') clearColors();
  if (e.target.name === 'ft') added.delete(e.target.value);
  paint();
  // изменения дизайна видны на первом экране: возвращаем предпросмотр наверх
  if (['style', 'pal', 'font', 'size', 'head', 'hero', 'btn', 'bg', 'shape'].includes(e.target.name)) screen.scrollTo({ top: 0, behavior: 'smooth' });
  if (e.target.name === 'ft' && e.target.checked) {
    const block = screen.querySelector(`[data-f="${e.target.value}"]`);
    screen.scrollTo({ top: block.offsetTop - 60, behavior: 'smooth' });
  }
});
form.addEventListener('change', paint);
form.addEventListener('reset', () => { added.clear(); clearColors(); openTab('base'); setTimeout(paint); });

function clearColors() { for (const name of Object.keys(custom)) delete custom[name]; }
form_.querySelectorAll('[data-accent]').forEach((dot) => dot.addEventListener('click', () => {
  custom['--a'] = dot.dataset.accent;
  pickers['--a'].value = dot.dataset.accent;
  paint();
}));

// ---------- вкладки ----------
const tabs = [...form.querySelectorAll('[data-tab]')];
const next = document.getElementById('next');
function openTab(name) {
  click();
  tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === name)));
  form.querySelectorAll('[data-page]').forEach((p) => p.classList.toggle('on', p.dataset.page === name));
  next.hidden = name === tabs.at(-1).dataset.tab;
}
tabs.forEach((b) => b.addEventListener('click', () => openTab(b.dataset.tab)));
next.addEventListener('click', () => {
  const i = tabs.findIndex((b) => b.getAttribute('aria-pressed') === 'true');
  openTab(tabs[i + 1].dataset.tab);
  form.scrollIntoView({ block: 'start', behavior: 'smooth' });
});

const share = document.getElementById('share');
share.addEventListener('click', async () => {
  const link = shareLink();
  history.replaceState(null, '', link);
  try {
    await navigator.clipboard.writeText(link);
    share.textContent = t('b.copied');
  } catch {
    share.textContent = link; // буфер недоступен: показываем саму ссылку
  }
  setTimeout(() => { share.textContent = t('b.share'); }, 2500);
});

// ---------- на телефоне предпросмотр открывается на весь экран ----------
const preview_ = (open) => document.body.classList.toggle('viewing', open);
document.getElementById('view').addEventListener('click', () => preview_(true));
// на узком экране нажатие по маленькому телефону тоже разворачивает его
mock.addEventListener('click', () => { if (matchMedia('(max-width: 999px)').matches) preview_(true); });
document.getElementById('close').addEventListener('click', () => preview_(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape') preview_(false); });
addEventListener('hashchange', () => { restore(); paint(); });

// ---------- телефон: список настроек, открыт один пункт ----------
const narrow = matchMedia('(max-width: 900px)');
const groups = [...form.querySelectorAll('fieldset')];
function paintChoices() {
  for (const group of groups) {
    const chosen = [...group.querySelectorAll('input:checked')].map((i) => (i.name === 'pal' ? t(`pal.${i.value}`) : i.parentElement.querySelector('b')?.textContent)).filter(Boolean);
    group.querySelector('legend').dataset.value = chosen.length > 2 ? `${chosen.length}` : chosen.join(', ');
  }
}
function toggleGroup(group) {
  const open = !group.classList.contains('open');
  for (const other of groups) {
    other.classList.toggle('open', open && other === group);
    other.querySelector('legend').setAttribute('aria-expanded', String(open && other === group));
  }
  if (!open) return;
  // раскрытый пункт встаёт сразу под телефон
  const stage = document.querySelector('.stage').offsetHeight;
  scrollTo({ top: group.getBoundingClientRect().top + scrollY - stage - 8, behavior: 'smooth' });
}
for (const group of groups) {
  const legend = group.querySelector('legend');
  legend.tabIndex = 0;
  legend.setAttribute('role', 'button');
  legend.setAttribute('aria-expanded', 'false');
  legend.addEventListener('click', () => { if (narrow.matches) toggleGroup(group); });
  legend.addEventListener('keydown', (e) => { if (narrow.matches && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggleGroup(group); } });
}

// телефон в предпросмотре масштабируется под высоту экрана
const fit = () => mock.style.setProperty('--z', Math.min(0.46, Math.max(0.27, (innerHeight * 0.27) / 640)).toFixed(3));
addEventListener('resize', fit);
fit();

// телефон можно спрятать, и весь экран остаётся под выбор
const stageToggle = document.getElementById('stage-toggle');
stageToggle.addEventListener('click', () => {
  const hidden = document.body.classList.toggle('no-stage');
  stageToggle.dataset.i18n = hidden ? 'b.show' : 'b.hide';
  stageToggle.textContent = t(stageToggle.dataset.i18n);
});

// на телефоне ссылка на набор уезжает из нижней плашки под список, а кнопка отправки становится короче
const shareHome = document.getElementById('share').parentElement;
function place() {
  const shareButton = document.getElementById('share');
  if (narrow.matches) form.append(shareButton);
  else shareHome.insertBefore(shareButton, shareHome.querySelector('button[type="reset"]'));
  send.dataset.i18n = narrow.matches ? 'b.send.short' : 'b.send';
  send.textContent = t(send.dataset.i18n);
}
narrow.addEventListener('change', place);

restore();
setupPage(() => { labels(); paint(); });
place();
