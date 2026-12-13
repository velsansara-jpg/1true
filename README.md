# 1True — Only real guests can review

Сайт для компьютера + сервер + база данных. Это прототип для **Lumora × Samsung IT Case Competition**, Case C «Trusted Recreation Information».

> ⚠️ **DEMO DATA.** Места на карте — реальные локации Ташкентской области (Чарвак, Чимган, Бричмулла, Бельдерсай…). Все названия заведений, люди, отзывы и цифры **выдуманы** для демо.

---

## 🚀 Запуск (одна команда)

1. Установи **Node.js LTS** с официального сайта https://nodejs.org (версия 22.13 или новее).
2. Распакуй архив, открой папку `1true` в терминале:
   - **Windows:** открой папку в Проводнике → в адресной строке напиши `cmd` → Enter
   - **Mac:** правый клик по папке → «Новый терминал по адресу папки»
3. Напиши:

```
npm start
```

В первый раз программа сама скачает нужные пакеты (1–2 минуты). Потом открой в браузере **http://localhost:3000**.

Остановить: `Ctrl + C` в терминале.
Начать демо с чистыми данными: `npm run reset`, потом снова `npm start`.

> Для карты нужен интернет (тайлы OpenStreetMap). Всё остальное работает без интернета.

---

## 🎤 Сценарий демо на сцене (2 минуты)

1. **Лендинг** → «Only real guests can review» → кнопка **Choose your profile**.
2. **Visitors** → Next → поиск мест: сортировка по trust score, карта, серые «Not verified».
3. Открой **Blue Lagoon Charvak Hotel** → вкладка **AI check of old reviews**: накрученные отзывы с причинами.
4. Во втором окне: **Organizers** → Dashboard → **Open reception kiosk** (живой код, меняется каждые 5 секунд).
5. Вернись к Нодире → **Check in** → выбери то же место → введи код с киоска → галочка **Demo: pretend I'm at this place** → **Verify my visit**.
6. Таймер «20 минут» → **Skip wait (demo only)** → **Write a review**: сначала «+50 points», только потом звёзды.
7. **Share today's status** → «Busy / Pool closed» → вкладка **Fresh in 24 hours**.
8. В кабинете Organizer видно новую отметку и отзыв.

---

## 📄 Страницы

| Адрес | Что там |
|---|---|
| `/` | Лендинг |
| `/choose` | Выбор профиля: Visitors / Organizers / Hostels |
| `/explore` | Поиск, фильтры, карта, сортировка по trust score |
| `/place/:slug` | Карточка места: Verified reviews · Fresh in 24 hours · AI check of old reviews · Deals |
| `/check-in` | Отметка визита: код с киоска + геолокация |
| `/me` | Профиль туриста: баллы, история |
| `/dashboard` | Кабинет Organizers / Hostels: обзор, график отметок, отзывы, скидки, статистика |
| `/kiosk/:slug?key=…` | Экран ресепшена: живой QR + 6-значный код |

## 🔐 Правила (проверяются на сервере, а не в браузере)

- Код киоска = HMAC(секрет места, текущее 5-секундное окно) → 6 цифр. Секрет никогда не уходит с сервера. Код принимается ещё ~15 секунд, чтобы успеть ввести или отсканировать.
- Отметка засчитывается только если код верный **и** человек в радиусе 500 м от места.
- Отзыв и «Today on site» открываются через **20 минут** после отметки. Один отзыв на визит.
- **Баллы за отзыв (+50) начисляются до выбора оценки** и одинаковы для плохого и хорошего отзыва.
- Скидки (Deals) показываются отдельно и не влияют на trust score.
- Trust score считается только по QR-подтверждённым отзывам. Вес отзыва зависит от числа подтверждённых визитов автора (×1.0 … ×2.5). Отзывы старше 6 месяцев весят вдвое меньше.
- Старые отзывы с карт и из Telegram проверяет AI-модуль (новый аккаунт, всплеск отзывов, одинаковый текст, «хайп»-слова) и пишет причину. В trust score они не входят.
- Демо-режим (кнопки «pretend I'm here» и «Skip wait») выключается так: `DEMO_MODE=false npm start`.

## 🧱 Стек

- **Сервер:** Node.js + Express (`server/index.js`)
- **База:** SQLite, встроенная в Node.js (`node:sqlite`), файл `data/1true.db`
- **Сайт:** React + Vite + Tailwind CSS, карта Leaflet + OpenStreetMap, графики Recharts
- **QR:** библиотека `qrcode`, генерируется на сервере

## 🔌 API (тот же сервер подойдёт будущему мобильному приложению или Telegram mini app)

```
GET  /api/places?q=&type=&area=&amenity=&verifiedOnly=1&sort=trust|fresh|price
GET  /api/places/:slug            /reviews   /live   /deals
GET  /api/kiosk/:slug?key=        → { code, qr, expiresInMs }
POST /api/visits/check-in         { slug, code, lat, lng }
POST /api/visits/:id/review/start → +50 points (before rating)
POST /api/visits/:id/review       { rating, text }
POST /api/visits/:id/live         { crowd, water, road, note, photo }
GET  /api/me
GET  /api/owner/places            /owner/places/:slug/stats
POST /api/owner/places/:slug/deals   PATCH /api/owner/deals/:id   POST /api/owner/reviews/:id/reply
```

## 📁 Структура

```
server/   index.js (API) · db.js (таблицы) · logic.js (код, trust score, AI) · seed.js (демо-данные)
client/   src/pages (страницы) · src/components · public/scenes (демо-иллюстрации)
scripts/  start.js (одна команда запуска)
data/     создаётся сама: база и загруженные фото
```
