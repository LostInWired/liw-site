// ВСЕ ЦЕНЫ КОНСТРУКТОРА В ТЕНГЕ. Меняйте числа здесь, пересчёт произойдёт сам.
export const BASE = 40000; // визитка: преимущества, примеры, о клиенте, мастера/материалы, цены, заявка в WhatsApp

export const PRICES = {
  type: { landing: 0, multi: 20000, shop: 80000 },
  anim: { calm: 0, smooth: 5000, wow: 15000 },
  lang: { one: 0, two: 8000, three: 15000 },
  ft: {
    video: 3000, beforeafter: 5000, blog: 8000, certs: 8000, delivery: 8000, insta: 5000,
    online: 0, // цена обсуждается отдельно, в сумму не входит
    adv: 0, about: 0, gallery: 0, team: 0, prices: 0, map: 0, faq: 3000, reviews: 5000, promo: 5000,
    catalog: 8000, calc: 10000, booking: 12000, cart: 15000, admin: 30000, account: 35000,
  },
  extra: { texts: 8000, logo: 10000, domain: 0, seo: 8000, stats: 5000, qr: 2000 },
};
