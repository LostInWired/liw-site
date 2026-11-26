// Общее для обеих страниц: шрифты, язык, тема, ссылки WhatsApp.
import '@fontsource-variable/tektur/wght.css';
import '@fontsource/ibm-plex-sans/cyrillic-ext-400.css';
import '@fontsource/ibm-plex-sans/cyrillic-400.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import './screen.css';
import { dict } from './i18n.js';
import { WHATSAPP } from './contacts.js';
import { setupSound, paintSound } from './sound.js';

export let lang = 'ru';
export const t = (key) => dict[lang][key] ?? key;
export const waLink = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

const root = document.documentElement;
const load = (key, fallback) => { try { return localStorage.getItem(key) || fallback; } catch { return fallback; } };
const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* ignore */ } };

export function setupPage(onChange = () => {}) {
  const paint = () => {
    root.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    document.querySelectorAll('[data-wa]').forEach((a) => { a.href = waLink(t(a.dataset.wa || 'wa.msg')); });
    document.getElementById('lang').textContent = lang === 'ru' ? 'ҚАЗ' : 'RU';
    document.getElementById('theme').textContent = t(root.dataset.theme === 'dark' ? 'light' : 'dark');
    paintSound(t);
    onChange();
  };
  lang = load('liw-lang', 'ru') === 'kk' ? 'kk' : 'ru';
  // тема как на устройстве посетителя, пока он сам не переключил
  const system = matchMedia('(prefers-color-scheme: light)');
  const theme = () => { const own = load('liw-theme', ''); return own === 'light' || own === 'dark' ? own : system.matches ? 'light' : 'dark'; };
  root.dataset.theme = theme();
  system.addEventListener('change', () => { root.dataset.theme = theme(); paint(); });
  setupSound(() => paintSound(t));
  document.getElementById('lang').addEventListener('click', () => { lang = lang === 'ru' ? 'kk' : 'ru'; save('liw-lang', lang); paint(); });
  document.getElementById('theme').addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    save('liw-theme', root.dataset.theme);
    paint();
  });
  paint();
}
