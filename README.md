# LIW — lost in wired

Сайт веб-разработчика: сайты на заказ. Главная (`index.html`) выглядит как устройство с каналами, конструктор с расчётом цены в `constructor.html` (сейчас скрыт: убран из `vite.config.js` и из ссылок, цены с сайта убраны). Страница рекламы: `ads.html`, у неё свой номер (`WHATSAPP_ADS` в `src/contacts.js`). Связь через WhatsApp.

**Цены конструктора:** `src/prices.js`. **Тексты RU/ҚАЗ:** `src/i18n.js`. **Фигуры из точек и символов:** `src/screen.js`.

Форма заявки убрана со страницы. Функция `netlify/functions/lead.cjs` и её тесты оставлены, чтобы вернуть форму позже.

## Запуск
```
npm install
npm run dev      # сайт на http://localhost:5173 (форма локально не отправляется: функция работает только на Netlify)
npm run build    # сборка в dist/
npm test         # проверка серверной функции (Telegram подменён)
```

## Секреты
Токены **не хранятся в коде и репозитории**. Они задаются только в Netlify → Site configuration → Environment variables:
- `TG_TOKEN` — токен бота от @BotFather
- `TG_CHAT_ID` — chat id, куда приходят заявки
- по желанию: `BRAND_NAME`, `LEAD_TIMEZONE` (по умолчанию `Asia/Almaty`)

Файл `.env` (если создаёте для локальных проверок) в репозиторий не попадает.

## Обновление сайта
Хостинг: Cloudflare Pages, https://liw-site-ae2.pages.dev (сборка `npm run build`, папка `dist`, заголовки в `public/_headers`).
`git add . && git commit -m "что изменил" && git push` — Cloudflare сам соберёт и опубликует ветку `main`.
