# Tsetsegly Backend API

Node.js + Express + MongoDB Atlas backend.

## Суулгах

```bash
cd server
npm install
cp .env.example .env   # дараа нь .env-ээ бөглөнө
npm run dev            # эсвэл npm start
```

## Файлын бүтэц
| Файл | Үүрэг |
|------|-------|
| `app.js` | Express app (listen-гүй) — routes, middleware |
| `index.js` | **Vercel serverless entry** (app-ийг export) |
| `server.js` | **Local dev entry** (DB холбож, порт сонсоно) |

## Vercel deploy

1. Кодоо GitHub-д push хийнэ
2. [Vercel](https://vercel.com) → **New Project** → repo-гоо сонгоно
3. **Root Directory** = `server` гэж заана (frontend биш!)
4. **Environment Variables** хэсэгт `.env`-ийн утгуудыг нэмнэ:
   - `MONGODB_URI`, `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`
   - ⚠️ `PORT` нэмэхгүй — Vercel өөрөө удирдана
5. MongoDB Atlas → **Network Access** дээр `0.0.0.0/0` зөвшөөрсөн эсэхээ шалгана
6. **Deploy** дарна

Deploy хийсний дараа frontend-ийн `.env`-д `VITE_API_URL`-г Vercel-ийн өгсөн
URL (жишээ нь `https://tsetsegly-api.vercel.app`) болгож солино.

## .env тохиргоо

| Хувьсагч | Тайлбар |
|----------|---------|
| `MONGODB_URI` | MongoDB Atlas холболтын URI |
| `JWT_SECRET` | JWT токены нууц түлхүүр |
| `PORT` | Серверийн порт (default 5000) |
| `ADMIN_USERNAME` | Admin нэвтрэх нэр (default `admin`) |
| `ADMIN_PASSWORD` | Admin нууц үг (заавал тохируулна) |

### Шинэ захиалгын мэдэгдэл (заавал биш)

Шинэ захиалга үүсэх болон QPay төлбөр баталгаажих үед Telegram ба/эсвэл
имэйлээр мэдэгдэл явна. Тохируулаагүй сувгийг алгасна.

| Хувьсагч | Тайлбар |
|----------|---------|
| `TELEGRAM_BOT_TOKEN` | @BotFather-аас авсан ботын token |
| `TELEGRAM_CHAT_ID` | Мэдэгдэл очих chat id (таслалаар олныг) |
| `RESEND_API_KEY` | resend.com-ийн API key |
| `NOTIFY_EMAIL_TO` | Мэдэгдэл хүлээн авах имэйл (таслалаар олныг) |
| `NOTIFY_EMAIL_FROM` | Илгээгч — Resend-д баталгаажсан домэйнтой хаяг |

**Telegram тохируулах:** @BotFather → `/newbot` → token хуулна. Ботдоо (эсвэл
ботыг нэмсэн group-д) нэг мессеж бичээд
`https://api.telegram.org/bot<TOKEN>/getUpdates` нээж `chat.id`-г олно.

**Имэйл тохируулах:** resend.com-д бүртгүүлж API key үүсгэнэ. Домэйн
баталгаажуулаагүй үед зөвхөн Resend бүртгэлийн имэйл рүүгээ илгээж чадна.

### Өнөөдрийн хүргэлтийн сануулга

Өглөө бүр 07:00–08:00 (УБ) хооронд тухайн өдөр хүргэх, хүргэгдээгүй захиалгуудыг нэг
имэйлээр `NOTIFY_EMAIL_TO` руу илгээнэ. Захиалгагүй өдөр илгээхгүй. Имэйл тохируулаагүй
эсвэл амжилтгүй бол Telegram-аар явна. `RESEND_API_KEY`, `NOTIFY_EMAIL_TO`, `CRON_SECRET` шаардлагатай.
Cron: `/api/admin/deliveries/cron` (23:00 UTC). Шалгах: Vercel → Settings → Cron Jobs → Run.

### Messenger + Instagram AI bot (заавал биш)

Facebook Page-ийн Messenger болон холбогдсон Instagram аккаунтын DM-д Claude-аар хариулдаг bot.
Webhook нэг (`object: page` → Messenger, `object: instagram` → Instagram), хариуг хоёуланд нь Page token-оор Send API-аар илгээнэ. Webhook: `POST /api/messenger/webhook`.

| Хувьсагч | Тайлбар |
|----------|---------|
| `MESSENGER_BOT_MODE` | `draft` (default) — хариуг харилцагчид илгээхгүй, санал болгох хариуг Telegram/имэйлээр явуулна. `auto` — шууд хариулна. `off` — унтраана |
| `MESSENGER_VERIFY_TOKEN` | Webhook баталгаажуулах дурын нууц үг |
| `META_APP_ID`, `META_APP_SECRET` | Meta App → Settings → Basic |
| `META_PAGE_ACCESS_TOKEN` | Meta App → Messenger → API Settings → Generate token |
| `ANTHROPIC_API_KEY` | console.anthropic.com → API Keys |
| `ANTHROPIC_MODEL` | Заавал биш, default `claude-haiku-5-5` |
| `MESSENGER_PAUSE_HOURS` | Заавал биш, default 12 |

Ажиллах зарчим:
- Bot каталогийг (бэлэн баглаа, цэцгийн үнэ, боолт) DB-ээс уншиж хариулна; үнэ зохиохгүй, захиалгыг сайт руу чиглүүлнэ.
- Гомдол, төлбөр, захиалгын явц, хүнтэй ярих хүсэлт гэх мэтэд bot хүнд шилжүүлж, тухайн харилцагчид `MESSENGER_PAUSE_HOURS` цаг хариулахгүй, Telegram-аар мэдэгдэнэ.
- `auto` горимд эзэн Page inbox-оос гараар хариулбал bot тухайн харилцагчид мөн түр чимээгүй болно.
- Харилцан ярианы сүүлийн 20 мессеж `conversations` collection-д хадгалагдана.

`META_APP_SECRET` нь 32 тэмдэгттэй (0–9, a–f) байх ёстой. Гарын үсэг таарахгүй бол Vercel Logs дахь `secretLength`-ийг шалгана.

**Meta тохиргоо:** developers.facebook.com → App үүсгэх (Business) → Messenger нэмэх →
Page-ээ холбож token авах → Webhooks: Callback URL = `https://<api-домэйн>/api/messenger/webhook`,
Verify token = `MESSENGER_VERIFY_TOKEN` → subscription: `messages`, `message_echoes`.
Олон нийтэд ажиллуулахын өмнө App Review-д `pages_messaging` эрх хүсэх шаардлагатай
(түүнээс өмнө зөвхөн App-ийн admin/tester хүмүүст хариулна).

### Пост хийдэг туслах (заавал биш)

Facebook Page + Instagram-д өдөр бүр пост бэлтгэж, Telegram-аар зөвшөөрүүлээд нийтэлнэ.

- **09:00 (УБ)** — Claude өдрийн сэдвээр caption бичнэ, Higgsfield зураг үүсгэнэ → Telegram-д товчтой ноорог ирнэ.
  ✅ Нийтлэх (FB + IG) · ✍️ Дахин бичих · 🖼 Шинэ зураг · ❌ Алгасах.
  Ноорог мессежид reply бичвэл caption-ыг тэр заавраар засна (`!`-ээр эхэлбэл яг тэр текст).
- **Telegram командууд:** `/post` (одоо ноорог), `/post сэдэв`, `/report`, `/help`.
- **Коммент:** FB/IG постын комментод богино хариулна; гомдол → Telegram-д мэдэгдэж хүнд үлдээнэ (`SOCIAL_COMMENT_MODE`).
- **Даваа 09:15** — 7 хоногийн тайлан (мессеж, захиалга, пост, like/коммент, Claude-ийн зөвлөмж).

Тохируулах:
1. Vercel env: `CRON_SECRET`, (заавал биш) `HF_API_KEY_ID`, `HF_API_KEY_SECRET`. Redeploy.
2. Page token-д `pages_manage_posts`, `instagram_content_publish`, `pages_manage_engagement`,
   `instagram_manage_comments`, `pages_read_user_content` эрх нэмэгдсэн байх ёстой (Meta App → Use cases).
3. Webhook талбар: Page → `feed`, Instagram → `comments` subscribe хийнэ.
4. Telegram webhook-ийг нэг удаа холбоно: `https://<api-домэйн>/api/social/setup?key=<CRON_SECRET>` хөтчөөр нээнэ.
   (Үүний дараа `getUpdates` ажиллахаа больдог — chat id-гаа өмнө нь олсон байх.)

Шалгах: Telegram ботод `/post` гэж бичихэд ноорог ирнэ.

Cron-ууд `vercel.json`-д: `/api/social/cron/daily`, `/cron/finalize`, `/cron/weekly`.

### MongoDB Atlas үнэгүй setup
1. https://www.mongodb.com/cloud/atlas/register дээр бүртгүүлнэ
2. Free (M0) cluster үүсгэнэ
3. Database Access → шинэ хэрэглэгч (нэр+нууц үг)
4. Network Access → `0.0.0.0/0` (бүх IP) нэмнэ
5. Connect → Drivers → URI хуулж `MONGODB_URI`-д тавина

## API Endpoints

### Public
| Method | Зам | Тайлбар |
|--------|-----|---------|
| `POST` | `/api/orders` | Захиалга үүсгэх (frontend) |
| `GET/POST` | `/api/messenger/webhook` | Facebook Messenger webhook |
| `GET`  | `/api/gift/:id` | NFC хуудасны мэдээлэл |

### Admin (Bearer token шаардлагатай)
| Method | Зам | Тайлбар |
|--------|-----|---------|
| `POST`  | `/api/auth/login` | Нэвтрэх → `{ token }` |
| `GET`   | `/api/orders` | Бүх захиалга (`?status=new` шүүлт) |
| `GET`   | `/api/orders/:id` | Нэг захиалгын дэлгэрэнгүй |
| `PATCH` | `/api/orders/:id/status` | Статус: `new → preparing → ready → delivered` |

### Жишээ: admin нэвтрэх
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"<нууц үг>"}'
```

### Жишээ: статус өөрчлөх
```bash
curl -X PATCH http://localhost:5000/api/orders/<id>/status \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"status":"preparing"}'
```
