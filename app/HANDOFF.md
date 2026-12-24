# PHYZIX — передача проекта на новый ПК

Этот файл — краткое, но полное описание проекта и инструкция для OpenCode на другом компьютере. Прочитай его целиком перед изменениями.

## 1. Что это за проект

**PHYZIX** — интерактивный практикум по физике для 7–11 классов: теория, формулы, словарь, задачи, тренировки, лаборатории, ИИ-помощник, учебная программа, соревнования и дуэли.

Приложение и веб-версия: **https://phyzix.tail67d4c3.ts.net/** (страница загрузки — **/download/**)

Зеркало страницы загрузки: **https://daforlck.github.io/phyzix-downloads/**

Исходный код: **https://github.com/DaForLcK/phyzix-downloads** (приложение лежит в `app/`).

## 2. Где лежит код

На старом ПК было две копии:

- `C:\Users\pgse\Documents\Codex\PHYZIX-apps\github` — рабочая копия без remote, с `node_modules` через junction. Для переноса на новый ПК она не нужна.
- `C:\Users\pgse\Documents\Codex\PHYZIX-apps\download-site` — клон `DaForLcK/phyzix-downloads`, ветка `main`. Именно сюда выгружались изменения в `app/`.

На новом ПК проще всего:

```sh
git clone https://github.com/DaForLcK/phyzix-downloads.git
cd phyzix-downloads/app
```

Все исходники приложения находятся в `app/`. Корень репозитория — страница загрузки.

## 3. Стек

- **Frontend:** React 19, Vite 8, TypeScript 7, Tailwind CSS 4, lucide-react, PWA.
- **Локальный сервер для разработки:** Express + Vite (`server.ts`), порт 3000.
- **Боевой сервер:** Cloudflare-style Worker (`worker/`), собирается в один ES-модуль `dist/server/index.js` со встроенными статическими ресурсами.
- **База:** D1 (SQLite), биндинг `DB`.
- **Аккаунты:** Supabase Auth (вход по почте) + D1-сессии; также поддерживается заголовок `oai-authenticated-user-id` от OpenAI Sites.
- **ИИ:** Gemini API (`GEMINI_API_KEY`), при отсутствии ключа работает справочный офлайн-режим.
- **Native:** `native/desktop` и `native/mobile`, сборки через GitHub Actions. К серверу отношения не имеют.

## 4. Что уже работает

- Главная страница в духе Chess.com: приветствие, карточка аккаунта, карточка учебной программы, карточка рейтинга.
- Учебная программа: класс, темп, цель, шаги, уроки, контрольные, итоговая работа, прогресс.
- Гостевая программа в `localStorage`, синхронизация с аккаунтом через `/api/learning`.
- Соло-раунды на время и дуэли, рейтинг соло и рейтинг дуэлей по контрольному режиму.
- ИИ-помощник с историей и подтверждением очистки.
- Выход из соло-раунда с подтверждением, попытка засчитывается при наличии ответов.
- PWA, офлайн-режим, страница загрузки, native-сборки.

Последние коммиты в `download-site`:

- `816794f` — убран пункт «Моя учебная программа» из окна аккаунта.
- `48de60d` — собственные диалоги подтверждения вместо `window.confirm`.
- `0cd5e95` — главная страница с рейтингом и следующим уроком.
- `3d2e98d` — карточка аккаунта на главной.

## 5. Требования к новому ПК

- **Git**
- **Node.js 22.12+** (лучше 24.x)
- **pnpm 11.25.0**

Установка pnpm:

```sh
corepack enable
corepack prepare pnpm@11.25.0 --activate
```

Либо:

```sh
npm install -g pnpm@11.25
```

Проверка:

```sh
node -v
pnpm -v
```

## 6. Локальный запуск

```sh
cd phyzix-downloads/app
pnpm install --frozen-lockfile
pnpm dev
```

Открыть: **http://localhost:3000**

Создать `.env` из `.env.example`:

```sh
copy .env.example .env
```

Минимум для ИИ:

```
GEMINI_API_KEY=ключ
```

Если ключа нет, помощник работает в справочном режиме.

### Важное ограничение локального сервера

`server.ts` реализует только:

- `POST /api/chat`
- `POST /api/quick-explain`
- `GET /api/status`
- `GET /api/health`

Маршруты аккаунта, учебной программы, профиля и дуэлей находятся в Worker и на `localhost` возвращают **404**. Это нормально. Не нужно «исправлять» это, добавляя заглушки: на боевом хостинге они работают через D1 и Supabase.

Если нужны все API локально или на домашнем сервере, используйте `pnpm serve:local` (после `pnpm build`) — он запускает Worker с локальной SQLite вместо D1 на http://127.0.0.1:8787.

## 7. Переменные окружения

Файл `.env.example`:

| Переменная | Назначение |
|---|---|
| `GEMINI_API_KEY` | ключ Gemini для ИИ-помощника |
| `APP_URL` | публичный адрес приложения |
| `LEARNING_SUPABASE_URL` | URL Supabase-проекта |
| `LEARNING_SUPABASE_PUBLISHABLE_KEY` | публикуемый ключ Supabase |
| `LEARNING_SUPABASE_JWKS` | публичный JWKS Supabase, если сервер не может достучаться до Auth |

Для Worker дополнительно используются:

- `DB` — биндинг D1 (не переменная `.env`, а привязка хостинга);
- `GEMINI_MODEL` — необязательно, по умолчанию `gemini-3.8-flash`.

**Секреты не коммитить.** `.gitignore` уже игнорирует `.env*`, кроме `.env.example`.

## 8. Сборка и проверки

```sh
pnpm lint       # tsc --noEmit
pnpm test       # tsx --test tests/*.test.ts
pnpm build      # vite build + scripts/build-worker.mjs
pnpm test:api   # API smoke-тесты
```

Что создаётся:

- `dist/client/` — статический клиент;
- `dist/server/index.js` — автономный Worker со встроенными ассетами;
- `dist/.openai/hosting.json` — конфиг хостинга.

Проверка собранного Worker:

```sh
node scripts/preview-worker.mjs
```

Открыть **http://127.0.0.1:4173**. Учти: preview запускает Worker с пустым окружением, без D1 и Supabase, поэтому аккаунты и рейтинги там работать не будут.

## 9. База данных

Миграции лежат в `drizzle/`:

1. `0000_learning_program.sql` — `learning_program`
2. `0001_learning_email.sql` — `learning_email_session`
3. `0002_public_profiles_and_duels.sql` — `public_profile`, `physics_duel`
4. `0003_duel_ratings.sql` — рейтинги дуэлей и триггер
5. `0004_control_ratings.sql` — рейтинги по контрольным режимам

На текущем хостинге уже есть D1-база с биндингом `DB` (см. `.openai/hosting.json`, проект `appgprj_6af58bb55d4c8191bd7d0ce1a8f22373`). При переезде на другой хостинг базу нужно создать заново и применить миграции.

## 10. API

Маршруты Worker (`worker/index.ts`):

| Маршрут | Назначение |
|---|---|
| `POST /api/chat` | ИИ-помощник, SSE |
| `POST /api/quick-explain` | быстрое объяснение формулы |
| `GET /api/status` | статус ИИ |
| `GET /api/health` | проверка сервера |
| `GET /api/account` | текущий аккаунт |
| `GET/POST /api/profile` | публичный профиль и имя |
| `GET/POST /api/learning` | учебная программа |
| `GET/POST/DELETE /api/learning/email` | вход по почте |
| `POST /api/duel` | дуэли |
| `GET /api/duel/rating` | рейтинг дуэлей по контролю |

Проверка после публикации:

- `/api/health` → `{"status":"ok","service":"PHYZIX"}`
- `/api/status` → статус ИИ
- `/api/account` → `{"account":null,"login":null}` для гостя
- `/api/learning` → `{"account":null}` для гостя
- `/api/duel/rating?control=8%3Aall%3Aall%3A5` → `{"leaders":[],"me":null}` при пустой базе

## 11. Как опубликовать сайт для всех

### Вариант A. OpenAI Sites (текущий)

Сайт уже опубликован. Нужен доступ к аккаунту OpenAI и проекту Sites. На новом ПК:

1. Войти в аккаунт, где создан проект.
2. Открыть проект Sites.
3. Собрать `pnpm build`.
4. Опубликовать сборку через Sites.

Плюс: ничего не нужно переписывать, D1 и Supabase уже подключены. Минус: нужен доступ к проекту; из текущего окружения деплой недоступен.

### Вариант B. Cloudflare Workers + D1

Подходит, если нужен свой хостинг и домен.

1. Создать аккаунт Cloudflare.
2. Установить Wrangler:
   ```sh
   pnpm dlx wrangler login
   ```
3. Создать D1:
   ```sh
   pnpm dlx wrangler d1 create phyzix-db
   ```
4. Создать `wrangler.toml`:
   ```toml
   name = "phyzix"
   main = "dist/server/index.js"
   compatibility_date = "2026-12-01"

   [[d1_databases]]
   binding = "DB"
   database_name = "phyzix-db"
   database_id = "ID_ИЗ_ШАГА_3"
   ```
5. Применить миграции:
   ```sh
   pnpm dlx wrangler d1 execute phyzix-db --remote --file=drizzle/0000_learning_program.sql
   pnpm dlx wrangler d1 execute phyzix-db --remote --file=drizzle/0001_learning_email.sql
   pnpm dlx wrangler d1 execute phyzix-db --remote --file=drizzle/0002_public_profiles_and_duels.sql
   pnpm dlx wrangler d1 execute phyzix-db --remote --file=drizzle/0003_duel_ratings.sql
   pnpm dlx wrangler d1 execute phyzix-db --remote --file=drizzle/0004_control_ratings.sql
   ```
6. Задать секреты:
   ```sh
   pnpm dlx wrangler secret put GEMINI_API_KEY
   pnpm dlx wrangler secret put LEARNING_SUPABASE_URL
   pnpm dlx wrangler secret put LEARNING_SUPABASE_PUBLISHABLE_KEY
   pnpm dlx wrangler secret put LEARNING_SUPABASE_JWKS
   ```
7. Собрать и опубликовать:
   ```sh
   pnpm build
   pnpm dlx wrangler deploy
   ```
8. Подключить домен в панели Cloudflare.

**Важный нюанс размера.** Собранный Worker сейчас весит около 25 МБ (≈5 МБ gzip, ≈3,4 МБ brotli). Бесплатный лимит Cloudflare — 3 МБ сжатого кода, платный Workers Paid ($5/мес) — 10 МБ. Варианты:

- взять платный тариф;
- вынести статику в Cloudflare Pages/R2, а в Worker оставить только API;
- уменьшить встроенные ассеты.

### Вариант C. VPS

Подойдёт Timeweb, Selectel, REG.RU, Beget, Aeza и аналоги. Ориентир — 200–500 ₽/мес.

Что нужно:

1. VPS с Ubuntu/Debian.
2. Node.js 24, pnpm, nginx, certbot.
3. Клонировать репозиторий, установить зависимости, собрать.
4. **Доработать сервер:** сейчас `server.ts` умеет только чат. Аккаунты, программа и дуэли используют D1 API Worker. Для VPS нужно:
   - сделать адаптер `DB` поверх SQLite (в Node 24 есть встроенный `node:sqlite`);
   - подключить `createWorker(assets)` из `worker/index.ts` к Node-серверу;
   - раздавать `dist/client`;
   - применить миграции к SQLite.
5. Настроить nginx как reverse proxy и HTTPS через Let's Encrypt.
6. Запускать через systemd или pm2.

Это самый гибкий, но и самый трудоёмкий вариант: «из коробки» VPS-версия не готова.

### Вариант D. Домашний сервер (ноль затрат)

В проекте уже есть запуск полного сервера на ПК с локальной SQLite вместо D1:

```sh
pnpm build
pnpm serve:local
```

Сервер откроется на http://127.0.0.1:8787, база — `data/phyzix.sqlite`, миграции из `drizzle/` применяются автоматически. Для входа по почте добавьте в `.env`:

```
LEARNING_SUPABASE_URL=...
LEARNING_SUPABASE_PUBLISHABLE_KEY=...
LEARNING_SUPABASE_JWKS=...
```

`GEMINI_API_KEY` необязателен: без него помощник работает в справочном режиме.

Чтобы открыть сервер в интернете без белого IP и покупки домена, используйте бесплатный туннель:

- **Tailscale Funnel** — даёт постоянный HTTPS-адрес вида `https://имя-пк.хвост.ts.net`;
- **Cloudflare Tunnel** — быстрый тест: `cloudflared tunnel --url http://localhost:8787` (адрес временный), постоянный адрес требует своего домена.

Если туннель не передаёт протокол, задайте `PUBLIC_ORIGIN=https://ваш-адрес` и перезапустите сервер. Это нужно для проверки Origin при сохранении программы и входа по почте. Cookie `__Host-phyzix-learning` работает только через HTTPS, поэтому открывать сайт по IP/HTTP для входа нельзя.

ПК должен быть включён постоянно, а файл `data/phyzix.sqlite` нужно регулярно копировать в резервную копию. Для автозапуска используйте Планировщик задач Windows или NSSM.

Ограничения: домашний интернет и электричество влияют на доступность, а один SQLite-файл не стоит использовать для большой публичной аудитории. Для класса, друзей или небольшого проекта это рабочий бесплатный вариант.

## 12. Правила работы над проектом

- Все изменения приложения выгружать только в `DaForLcK/phyzix-downloads`, в папку `app/`.
- Не создавать других репозиториев для приложения.
- Не удалять пользовательские данные и старые архивы.
- Сохранять существующую функциональность.
- Не коммитить `.env`, ключи и секреты.
- Перед коммитом прогонять `pnpm lint`, `pnpm test`, `pnpm build`.
- На Windows `core.autocrlf=true`: предупреждения Git про LF→CRLF нормальны.
- В старом `github`-репозитории нет remote; коммиты и пуш делались из `download-site`.

## 13. Известные тонкости

- **Два рейтинга.** На главной — соло-рейтинг из `localStorage` (`phyzix_solo_ratings_v1`) для текущих настроек (`phyzix_contest_settings`). В разделе «Соревнования → Рейтинг» — рейтинг дуэлей с сервера (`/api/duel/rating`). Не смешивать.
- **Локальный 404.** На `localhost` API аккаунта/программы/дуэлей отсутствует. Это не баг фронтенда.
- **Cookie.** Сессия использует `__Host-phyzix-learning`, поэтому нужен HTTPS. На обычном HTTP вход по почте работать не будет.
- **Гость.** Прогресс гостя хранится в `localStorage['phyzix-learning-guest-v1']`; после входа его можно перенести в аккаунт.
- **Шаги программы.** Следующий шаг открывается по московскому времени (`canOpenStep`), в полночь.
- **PWA.** Service worker включён только в production-сборке; в dev отключён.
- **Node modules.** На старом ПК `node_modules` был junction. На новом ПК просто выполни `pnpm install`.

## 14. Полезные файлы

| Файл | Что внутри |
|---|---|
| `src/App.tsx` | главная, навигация, провайдер аккаунта |
| `src/components/AccountContext.tsx` | состояние аккаунта |
| `src/components/AccountProfile.tsx` | окно профиля |
| `src/components/HomeAccountCard.tsx` | карточка аккаунта на главной |
| `src/components/HomeLearningCard.tsx` | карточка учебной программы |
| `src/components/HomeRatingCard.tsx` | карточка рейтинга |
| `src/utils/homeOverview.ts` | логика главной: рейтинг и следующий шаг |
| `src/components/LearningSection.tsx` | раздел учебной программы |
| `src/components/useLearningProgress.ts` | загрузка/сохранение программы |
| `src/data/schoolProgress.ts` | модель программы и шагов |
| `src/data/schoolCourse.ts` | курсы, темы, уроки |
| `src/components/ContestSection.tsx` | соревнования, соло, дуэли |
| `src/utils/contest.ts` | настройки контроля |
| `src/components/ConfirmDialog.tsx` | диалог подтверждения |
| `worker/index.ts` | маршруты Worker |
| `worker/learning.ts` | аккаунт и программа |
| `worker/contestDuel.ts` | дуэли и рейтинг |
| `worker/learningEmail.ts` | вход по почте |
| `drizzle/*.sql` | схема D1 |
| `scripts/build-worker.mjs` | сборка Worker |
| `scripts/preview-worker.mjs` | локальный preview Worker |

## 15. Чеклист на новом ПК

1. Установить Git, Node.js 24, pnpm 11.25.
2. Клонировать `phyzix-downloads`, перейти в `app/`.
3. Выполнить `pnpm install --frozen-lockfile`.
4. Создать `.env`, добавить `GEMINI_API_KEY`.
5. Запустить `pnpm dev`, проверить `http://localhost:3000`.
6. Прогнать `pnpm lint`, `pnpm test`, `pnpm build`.
7. Решить, где будет публичный сервер:
   - OpenAI Sites — если есть доступ к проекту;
   - Cloudflare — если нужен свой хостинг (учесть размер Worker);
   - VPS — если нужен полный контроль (нужна доработка под SQLite).
8. Для Cloudflare/VPS создать D1 или SQLite, применить миграции, задать секреты.
9. Опубликовать и проверить `/api/health`, `/api/account`, `/api/learning`, `/api/duel/rating`.
10. Проверить главную, вход по почте, создание программы, соло-раунд и дуэль.

## 16. Что уточнить у владельца проекта

- Есть ли доступ к OpenAI Sites и проекту `appgprj_6af58bb55d4c8191bd7d0ce1a8f22373`.
- Есть ли свой домен.
- Какой хостинг предпочтителен: Cloudflare, VPS или текущий Sites.
- Есть ли аккаунт Supabase и доступ к его настройкам.
- Есть ли действующий `GEMINI_API_KEY`.

Если чего-то нет, начинать с локального запуска и разработки, а публикацию отложить до получения доступов.
