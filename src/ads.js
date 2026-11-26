// Страница рекламы: клиент описывает бизнес, всё уходит одним сообщением на отдельный номер.
import { setupPage, t } from './common.js';
import { WHATSAPP_ADS } from './contacts.js';
import './builder.css';
import './ads.css';

const form = document.getElementById('ads-form');

function paint() {
  const data = new FormData(form);
  const text = (name) => String(data.get(name) || '').trim();
  const line = (key, value) => value && `${t(key)}: ${value}`;
  const message = [
    t('ads.msg'),
    line('ads.name', text('name')),
    line('ads.what', text('what')),
    line('ads.city', text('city')),
    line('ads.link', text('link')),
    line('ads.where', data.get('where') && t(`ads.w.${data.get('where')}`)),
    line('ads.goal', data.getAll('goal').map((v) => t(`ads.g.${v}`)).join(', ')),
    line('ads.site', data.get('site') && t(`ads.s.${data.get('site')}`)),
    line('ads.budget', text('budget')),
    line('ads.more', text('more')),
  ].filter(Boolean).join('\n');
  const href = `https://wa.me/${WHATSAPP_ADS}?text=${encodeURIComponent(message)}`;
  // все кнопки WhatsApp на этой странице ведут на номер для рекламы
  document.querySelectorAll('#ads-send, [data-wa]').forEach((a) => { a.href = href; });
}

form.addEventListener('input', paint);
form.addEventListener('change', paint);
form.addEventListener('submit', (e) => e.preventDefault());
setupPage(paint);
