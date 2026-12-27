# Postler — AI-powered social media scheduler

**Postler** (post + scheduler) by **MG World** helps creators, brands and agencies plan, write, schedule and publish social media content from one workspace. Write a caption with AI, attach media, pick your networks, and let Postler publish for you.

> © 2026 Postler by MG World. All rights reserved.

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Project structure](#project-structure)
4. [Quick start (local)](#quick-start-local)
5. [Demo mode](#demo-mode)
6. [Environment variables](#environment-variables)
7. [Configuring the integrations](#configuring-the-integrations)
8. [Database & Prisma](#database--prisma)
9. [Plans & limits](#plans--limits)
10. [API reference](#api-reference)
11. [Deployment](#deployment)
12. [Post-deploy checklist](#post-deploy-checklist)
13. [Assumptions & known limitations](#assumptions--known-limitations)

---

## Features

- **Marketing landing page** — hero, features, how it works, testimonials, pricing, FAQ and CTA with a fully responsive layout.
- **Authentication** — email + password accounts with JWT sessions and bcrypt password hashing.
- **Dashboard** — at-a-glance stats (scheduled posts, published posts, connected accounts, AI credits) plus a recent activity feed.
- **Connected accounts** — connect and disconnect X (Twitter), LinkedIn, Facebook and Instagram via Zernio's hosted OAuth flow; plan limits are enforced before starting a connection.
- **Scheduler** — compose once, publish to one or many platforms. Per-network character limits with a live counter, media uploads (drag & drop images/video, up to 4 files of 50 MB), a date & time picker that confirms when the post goes live in local time, cancel scheduled posts, and side-by-side *Upcoming* and *Published* lists. (The API additionally accepts `publishNow: true` to publish immediately.)
- **AI Composer** — generate captions, hooks and hashtags in five tones, optionally with an AI-generated image; copy the result or send it straight into the Scheduler. Keeps a generation history.
- **Plans & billing** — Starter (free), Pro ($29/mo) and Agency ($79/mo); 14-day Pro trial (once per account) and Razorpay checkout for paid upgrades.
- **Security** — Helmet, CORS allow-list, rate limits on auth and AI routes, Zod request validation, webhook signature verification and replay protection, idempotent webhook processing.
- **Demo mode** — a complete client-side sandbox that lets anyone explore every screen without a database or API keys.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 6, Tailwind CSS 3, React Router 6, Lucide icons |
| Backend | Node.js ≥ 20, Express 4, Prisma ORM 6, Zod, JWT, bcryptjs, Multer |
| Database | PostgreSQL (Neon serverless Postgres) |
| Social publishing | [Zernio](https://zernio.com) API v2 (account connection, media upload, scheduled publishing, webhooks) |
| AI captions | Google Gemini (free tier) → any OpenAI-compatible chat API → built-in offline template writer |
| AI images | [Pollinations](https://pollinations.ai) image URL (no API key required) |
| Payments | [Razorpay](https://razorpay.com) Orders API + Checkout + webhooks |
| Hosting | Backend on Render, frontend on Vercel |

**Repository layout:** npm workspaces monorepo (`client/` and `server/`), no Redis or other background worker needed — Zernio owns the publishing queue and Postler runs a lightweight status reconciler inside the API process.

---

## Project structure

```text
postler/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/         # DashboardLayout, UpgradeModal, Logo, PlatformIcon, Reveal…
│   │   │   └── landing/        # Navbar, Hero, Features, HowItWorks, Testimonials, Pricing, Cta, Footer
│   │   ├── context/            # AuthContext (login, signup, logout, refresh)
│   │   ├── lib/
│   │   │   ├── api.js          # fetch wrapper, token storage, demo-mode fallback
│   │   │   ├── demo.js         # localStorage demo backend
│   │   │   └── format.js       # date / number / text helpers
│   │   ├── pages/              # Landing, Auth, Legal, NotFound, Dashboard, Accounts, Scheduler, AIComposer
│   │   ├── App.jsx             # Routes & ProtectedRoute
│   │   └── main.jsx
│   ├── vercel.json             # SPA rewrites for Vercel
│   ├── tailwind.config.js      # Brand palette (brand red #FF3B4F, ink #0B1220)
│   └── .env.example
├── server/                     # Express + Prisma API
│   ├── prisma/schema.prisma    # Data model (Postgres / Neon)
│   ├── src/
│   │   ├── index.js            # App bootstrap, CORS, rate limits, routes, shutdown
│   │   ├── config.js           # Typed env access + feature flags
│   │   ├── lib/                # prisma, auth, zernio, razorpay, ai, billing, plans, sync, jobs, activity, errors
│   │   ├── middleware/error.js # 404 + central error handler (Zod, Prisma, ApiError)
│   │   └── routes/             # auth, accounts, posts, ai, dashboard, payments, webhooks
│   ├── .env.example
│   └── package.json
├── render.yaml                 # Optional Render Blueprint for the API
├── package.json                # Workspace scripts
└── README.md
```

---

## Quick start (local)

**Prerequisites:** Node.js 20+ and npm 10+, plus a Postgres database (Neon free tier works). No database yet? Skip straight to [Demo mode](#demo-mode) — the app works without it.

```powershell
# 1. Install all workspace dependencies
npm install

# 2. Create env files
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env

# 3. Add your DATABASE_URL and DIRECT_URL to server/.env (see below),
#    then create the tables
npm run prisma:migrate -w server -- --name init

# 4. Start the API (http://localhost:5000) and the web app (http://localhost:5173)
npm run dev
```

Open **http://localhost:5173**.

Useful root scripts:

| Script | What it does |
| --- | --- |
| `npm run dev` | Runs API and client together (Express :5000, Vite :5173 with `/api` proxy). |
| `npm run dev:server` / `npm run dev:client` | Run either side on its own. |
| `npm run build` | Production build of the client into `client/dist`. |
| `npm start` | Starts the API in production mode (`server/src/index.js`). |
| `npm run prisma:generate` | Regenerates the Prisma client. |
| `npm run prisma:migrate` | Creates/applies a dev migration (`prisma migrate dev`). |

Server-side only: `npm run prisma:deploy -w server` (apply migrations in production), `npm run prisma:studio -w server` (browse data).

Check the API is alive at **http://localhost:5000/api/health**. `database: false` means the server cannot reach Postgres — the client will automatically drop into demo mode instead of showing errors.

> **Windows note:** the server runs with plain `node src/index.js` rather than `node --watch` to avoid restart loops seen on Windows. Restart it manually after backend changes.

---

## Demo mode

Postler's frontend ships with a complete sandbox backend stored in `localStorage`, so the product is fully explorable with **no database, no API keys and no running server**.

Demo mode is entered automatically when:

- the API is unreachable (network error / backend not running), or
- the API answers `503 DATABASE_UNAVAILABLE` (database not configured/reachable), or
- `VITE_DEMO_MODE=true` is set at build time (forces it on).

What works in demo mode:

- Sign up and sign in — **any valid email and password** are accepted (demo login takes a few seconds if the local backend is running but the database is down).
- A seeded workspace with one connected X account (**Postler HQ**), three published posts and matching activity.
- Connecting / disconnecting platforms (plan limits apply: 2 accounts on Starter), scheduling, cancelling, AI caption + image generation, "Use in Scheduler", the 14-day Pro trial, and the upgrade modal (simulated order — no payment).

Details:

- Demo data lives under `localStorage` key `postler_demo_v1`; the session token is `demo-token` under `postler_token`.
- To reset the demo, clear those two keys in DevTools → Application → Local Storage, or run `localStorage.clear()` in the console and reload.
- Nothing is sent to your backend in demo mode. Real publishing, real payments and real OAuth require a real (non-demo) session.

---

## Environment variables

### Backend — `server/.env`

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | prod | `development` or `production`. Production requires `JWT_SECRET`. |
| `PORT` | no | API port (default `5000`; Render injects its own). |
| `CLIENT_URL` | prod | Comma-separated list of allowed frontend origins, e.g. `https://postler.vercel.app`. Also used to build the OAuth redirect (`/dashboard/accounts`; Zernio appends `connected` / `accountId` / `error`). |
| `SERVER_URL` | prod | Public base URL of this API, e.g. `https://postler-api.onrender.com`. |
| `APP_URL` | no | Public URL of the web app. |
| `JWT_SECRET` | prod | Long random string used to sign JWTs. |
| `JWT_EXPIRES_IN` | no | Session lifetime (default `7d`). |
| `DATABASE_URL` | yes | Neon **pooled** connection string (host contains `-pooler`). |
| `DIRECT_URL` | migrations | Neon direct (non-pooled) connection string used by Prisma migrations. |
| `ZERNIO_API_KEY` | for publishing | Zernio API key. Without it, account connection, media upload and scheduling return `503 ZERNIO_NOT_CONFIGURED`. |
| `ZERNIO_API_BASE` | no | Defaults to `https://api.zernio.com/v2`. |
| `ZERNIO_WEBHOOK_URL` | recommended | Public URL Zernio POSTs events to, e.g. `https://postler-api.onrender.com/api/webhooks/zernio`. When set, the server registers the webhook automatically on boot. |
| `ZERNIO_WEBHOOK_SECRET` | optional | Your own signing secret. If empty, Zernio generates one and the server stores it in `app_settings`. |
| `GEMINI_API_KEY` | optional | Google AI Studio key (recommended free option for captions). |
| `GEMINI_MODEL` | no | Defaults to `gemini-3.5-flash-lite` (fast and available to new API keys; older `gemini-2.5-flash` is rejected for new users). |
| `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` | optional | Alternative OpenAI-compatible chat completions provider (Groq, OpenRouter, OpenAI…). Used when no Gemini key is set. |
| `IMAGE_API_URL` | no | Base URL for AI images (default `https://image.pollinations.ai/prompt`). |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | for payments | Razorpay API credentials. Without them paid upgrades are disabled (the free trial still works). |
| `RAZORPAY_WEBHOOK_SECRET` | recommended | Secret configured on the Razorpay webhook. |
| `RAZORPAY_CURRENCY` | no | `USD` (default) or `INR`. |
| `RAZORPAY_PRO_AMOUNT` / `RAZORPAY_AGENCY_AMOUNT` | no | Plan prices in the smallest currency unit (defaults `2900` = $29, `7900` = $79; must match the currency). |
| `SYNC_INTERVAL_MS` | no | How often the in-process reconciler checks due posts (default `60000`, min `15000`). |

### Frontend — `client/.env`

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | prod | API base URL including `/api`, e.g. `https://postler-api.onrender.com/api`. Locally `/api` is proxied by Vite to `http://localhost:5000`. |
| `VITE_SALES_EMAIL` | no | Inbox used by "Talk to sales" (default `sales@mgworld.com`). |
| `VITE_DEMO_MODE` | no | `true` forces demo mode for this build. |

> Vite variables are baked in at build time — redeploy the frontend after changing them.

---

## Configuring the integrations

Everything below is optional for local UI exploration; each one switches on a real feature.

### 1. Database — Neon Postgres

1. Create a project at [neon.tech](https://neon.tech) and a database (e.g. `postler`).
2. Copy the **pooled** connection string into `DATABASE_URL` and the **direct** one into `DIRECT_URL` (both with `?sslmode=require`).
3. Run `npm run prisma:migrate -w server -- --name init` locally against that database (or let Render run `prisma migrate deploy` on deploy).

### 2. Social publishing — Zernio

1. Create a [Zernio](https://zernio.com) account and API key; put it in `ZERNIO_API_KEY`. The free tier includes 2 connected accounts.
2. For local development, Zernio redirects users back to `<CLIENT_URL>/dashboard/accounts?connected=…&accountId=…` (Zernio adds those query params itself). Postler then calls `sync` and picks up the new account (the webhook below keeps it in sync even if the user never returns).
3. In production set `SERVER_URL`, `CLIENT_URL`, and `ZERNIO_WEBHOOK_URL=https://<your-api>/api/webhooks/zernio`. On boot Postler registers the webhook and stores the generated signing secret (or uses `ZERNIO_WEBHOOK_SECRET` if you set one).
4. Publishing flow: **Connect** (`POST /api/accounts/connect` → Zernio hosted OAuth URL) → **Schedule** (`POST /api/posts` → Zernio creates the post and owns the publishing queue) → **Status** arrives through Zernio webhooks (`/api/webhooks/zernio`) and is reconciled every minute by the in-process job for due posts. Media files are uploaded through Postler and forwarded to Zernio (`POST /api/posts/media/upload`).

> Postler targets Zernio's API v2 (`https://api.zernio.com/v2`). The integration lives in `server/src/lib/zernio.js`; if Zernio changes a path or field, that is the only file to adjust.

### 3. AI captions & images

- **Captions:** set `GEMINI_API_KEY` (Google AI Studio, free tier) **or** `AI_API_KEY` + `AI_BASE_URL` + `AI_MODEL` for any OpenAI-compatible provider. With neither, a built-in offline template writer produces captions so the composer still works. `/api/health` shows the active provider (`gemini`, `openai` or `template`).
- **Images:** when the user enables "AI Image", Postler builds a Pollinations image URL from the post prompt — no key or extra storage needed.

### 4. Payments — Razorpay

1. Create a [Razorpay](https://razorpay.com) account (test mode works) and generate API keys → `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`.
2. Add a webhook pointing to `https://<your-api>/api/webhooks/razorpay` with events `payment.captured` and `payment.failed`, and put its secret in `RAZORPAY_WEBHOOK_SECRET`.
3. Set the currency and amounts (`RAZORPAY_CURRENCY`, `RAZORPAY_PRO_AMOUNT`, `RAZORPAY_AGENCY_AMOUNT`). Defaults are USD 29.00 and USD 79.00.
4. How upgrades work: `POST /api/payments/create-order` creates a Razorpay order → the client opens Razorpay Checkout → `POST /api/payments/verify` checks the signature and activates a 30-day paid period for Pro/Agency. The webhook does the same idempotently if the browser never calls verify. The **14-day Pro trial** (`POST /api/payments/trial`) is available once per account, needs no payment details, and works even when Razorpay is not configured.

---

## Database & Prisma

Schema: `server/prisma/schema.prisma` (PostgreSQL).

| Model | Purpose |
| --- | --- |
| `User` | Account, bcrypt hash, plan (`STARTER` / `PRO` / `AGENCY`), status (`ACTIVE` / `TRIALING`), trial flag, renewal date, Zernio profile id. |
| `SocialAccount` | Connected network account mirrored from Zernio (platform, username, avatar, connection status, reconnection flag). |
| `Post` | Mirrored Zernio post (content, platforms, media URLs, status, schedule time, publish time, error). |
| `Activity` | Activity feed entries shown on the dashboard. |
| `Generation` | AI composer history (prompt, tone, caption, hashtags, image URL, provider). |
| `Payment` | Razorpay order/payment records for plan upgrades. |
| `WebhookEvent` | Processed webhook event ids (replay protection). |
| `AppSetting` | Small key/value store (e.g. generated Zernio webhook secret). |

Common commands (run from the repo root):

```powershell
npm run prisma:generate                              # regenerate client after schema changes
npm run prisma:migrate -w server -- --name <change>  # create + apply a dev migration
npm run prisma:deploy -w server                      # apply committed migrations (production)
npm run prisma:studio -w server                      # visual data browser
```

Prisma uses `DATABASE_URL` at runtime and `DIRECT_URL` for migrations (required by Neon's pooler). The Render build command runs `prisma generate` and `prisma migrate deploy` so the production database is migrated on every deploy.

---

## Plans & limits

| | Starter — $0 | Pro — $29/mo | Agency — $79/mo |
| --- | --- | --- | --- |
| Connected accounts | 2 | Unlimited | Unlimited |
| Scheduled posts / month | 10 | Unlimited | Unlimited |
| AI credits / month | 5 | 200 | Unlimited |
| Free 14-day Pro trial | Yes (once) | — | — |
| AI image generation | ✓ | ✓ | ✓ |
| Client workspaces & priority support | — | — | ✓ |

The same limits are implemented in `server/src/lib/plans.js` and mirrored in `client/src/lib/demo.js` for demo mode. New accounts start on Starter; starting the trial switches the account to a `TRIALING` Pro plan for 14 days. After the trial, or after a paid period ends, the account falls back to Starter on the next read.

---

## API reference

Base URL: `/api`. Authenticated routes expect `Authorization: Bearer <jwt>`. Errors use `{ "success": false, "error": { "code": "...", "message": "..." } }`.

| Method & path | Auth | Description |
| --- | --- | --- |
| `GET /api/health` | — | Status + feature flags (`database`, `zernio`, `razorpay`, `ai`). |
| `POST /api/auth/register` | — | `{ name, email, password }` → user + JWT. |
| `POST /api/auth/login` | — | `{ email, password }` → user + JWT. Returns `503 DATABASE_UNAVAILABLE` if the DB is down. |
| `GET /api/auth/me` | ✓ | Current user, usage and limits. |
| `PATCH /api/auth/me` | ✓ | Update display name and/or password (`{ name?, currentPassword?, newPassword? }`). |
| `GET /api/accounts` | ✓ | Connected accounts + platform catalog (syncs with Zernio). |
| `POST /api/accounts/sync` | ✓ | Force re-sync from Zernio. |
| `POST /api/accounts/connect` | ✓ | `{ platform }` → `{ authUrl }` for Zernio hosted OAuth (or `connected: true`). Enforces the account limit. |
| `DELETE /api/accounts/:id` | ✓ | Disconnect an account (also removed at Zernio). |
| `GET /api/posts` | ✓ | Posts + status counts (refreshes due posts from Zernio). |
| `POST /api/posts/media/upload` | ✓ | `multipart/form-data` field `file` → uploaded media descriptor. |
| `POST /api/posts` | ✓ | Create a post: `{ content, platforms[], scheduledFor?, publishNow?, mediaItems[], accountIds?, timezone? }`. Validates limits, future date, Instagram media rule and Zernio config. |
| `DELETE /api/posts/:id` | ✓ | Cancel a scheduled post. |
| `POST /api/ai/generate` | ✓ | `{ prompt, tone?, includeImage? }` → caption, hashtags, optional image URL. Consumes one AI credit. |
| `GET /api/ai/generations` | ✓ | Generation history (`?limit=`). |
| `DELETE /api/ai/generations/:id` | ✓ | Remove a history entry. |
| `POST /api/ai/hashtags` | ✓ | `{ topic, count? }` → suggested hashtags. |
| `GET /api/dashboard` | ✓ | Stats, usage, recent activity, upcoming/published previews. |
| `GET /api/payments/plans` | — | Plan catalog, currency, `razorpayConfigured`, publishable `keyId`. |
| `POST /api/payments/create-order` | ✓ | `{ plan: "PRO" \| "AGENCY" }` → Razorpay order. |
| `POST /api/payments/verify` | ✓ | Verify Razorpay checkout signature and activate the plan. |
| `POST /api/payments/trial` | ✓ | Start the one-time 14-day Pro trial. |
| `GET /api/payments/usage` | ✓ | Current usage vs. plan limits. |
| `POST /api/webhooks/zernio` | signature | Zernio events (accounts, posts, test pings). |
| `POST /api/webhooks/razorpay` | signature | Razorpay `payment.captured` / `payment.failed`. |

---

## Deployment

Target setup: **frontend on Vercel**, **backend on Render**, **database on Neon**.

### 1. Database (Neon)

Create the project/database, then copy both connection strings. Nothing else to do — migrations run during the Render deploy (or run `npx prisma migrate deploy` yourself with `DIRECT_URL` pointing at the direct host).

### 2. Backend on Render

A `render.yaml` blueprint is included at the repo root. Either:

**Option A — Blueprint:** push the repo to GitHub → Render → *New* → *Blueprint* → select the repo. Render creates `postler-api` from `render.yaml`; fill in the `sync: false` environment variables in the dashboard.

**Option B — Manual Web Service:** *New* → *Web Service* → connect the repo, with:

| Setting | Value |
| --- | --- |
| Root directory | `server` |
| Runtime | Node |
| Build command | `npm install --include=dev && npx prisma generate && npx prisma migrate deploy` |
| Start command | `npm start` |
| Health check path | `/api/health` |

Environment variables to set on Render:

```text
NODE_ENV=production
DATABASE_URL=postgresql://…-pooler…neon.tech/postler?sslmode=require
DIRECT_URL=postgresql://…neon.tech/postler?sslmode=require
JWT_SECRET=<long random string>
CLIENT_URL=https://<your-app>.vercel.app
SERVER_URL=https://<your-service>.onrender.com
ZERNIO_API_KEY=…
ZERNIO_WEBHOOK_URL=https://<your-service>.onrender.com/api/webhooks/zernio
GEMINI_API_KEY=…
RAZORPAY_KEY_ID=…
RAZORPAY_KEY_SECRET=…
RAZORPAY_WEBHOOK_SECRET=…
RAZORPAY_CURRENCY=USD
RAZORPAY_PRO_AMOUNT=2900
RAZORPAY_AGENCY_AMOUNT=7900
```

Notes:

- `PORT` is provided by Render automatically — don't set it manually.
- Add every frontend origin you use (custom domain, preview URLs) to `CLIENT_URL`, comma-separated. `*.vercel.app` origins are already allowed by CORS.
- Flow: deploy the Render service first, then set `VITE_API_URL` on Vercel to `https://<your-service>.onrender.com/api`, then update `CLIENT_URL` on Render with the final Vercel domain.
- **Free instance type:** Render spins free services down after inactivity, so the first request (and the first sign-in) can take 50+ seconds while it wakes. On the free plan you may also set `SYNC_INTERVAL_MS=30000`; the reconciler is best-effort and Zernio's webhooks + on-demand sync keep statuses correct regardless.
- Verify with `GET https://<your-service>.onrender.com/api/health` → `database: true` and `zernio` / `razorpay` / `ai` flags as configured.

### 3. Frontend on Vercel

1. Push the repo to GitHub → Vercel → *Add New Project* → import the repo.
2. Set **Root Directory** to `client`. Vercel picks up `client/vercel.json` (framework Vite, build `npm run build`, output `dist`, SPA rewrite to `index.html`), so any route such as `/dashboard/scheduler` works on refresh.
3. Add environment variables (Production and Preview):

```text
VITE_API_URL=https://<your-service>.onrender.com/api
VITE_SALES_EMAIL=sales@mgworld.com
# optional: VITE_DEMO_MODE=true to force the demo sandbox
```

4. Deploy. Because Vite inlines `VITE_*` variables at build time, **redeploy after any env change**.
5. Go back to Render and make sure `CLIENT_URL` contains the Vercel production domain (and any custom domain) so CORS and the OAuth redirect URL are correct.

### 4. Third-party dashboards

- **Zernio:** with `ZERNIO_WEBHOOK_URL` set, the server registers the webhook on boot — check the Render logs for `[zernio]` lines. Postler sends `<first CLIENT_URL>/dashboard/accounts` as the connection `redirectUrl`; Zernio appends `connected`, `accountId` and `error` parameters itself (the redirect URL must not include them, or Zernio rejects the request with `invalid_field_value`). Make sure your Zernio app settings accept that redirect domain.
- **Razorpay:** webhook URL `https://<your-service>.onrender.com/api/webhooks/razorpay`, events `payment.captured` and `payment.failed`, secret copied to `RAZORPAY_WEBHOOK_SECRET`. Switch to live keys when you're ready to charge real customers.
- **Vercel custom domain:** add the domain in Vercel, then append it to `CLIENT_URL` on Render (comma-separated).

---

## Post-deploy checklist

- [ ] `GET /api/health` returns `status: "ok"`, `database: true`, `features.zernio: true`.
- [ ] Sign up on the Vercel URL → lands on `/dashboard` with a real JWT (not `demo-token` in `localStorage`).
- [ ] Connect an X or LinkedIn account → OAuth completes → returns to `/dashboard/accounts?connected=…` and the account appears.
- [ ] Schedule a post for a few minutes ahead → it appears under *Upcoming* → after the time passes it shows under *Published* (webhook or reconciler).
- [ ] Generate a caption in AI Composer → *Use in Scheduler* prefills the composer.
- [ ] Start the 14-day trial → topbar shows *Pro trial*; on Starter a third account connection is blocked with an upgrade prompt.
- [ ] Test a Razorpay payment in test mode → plan changes to Pro/Agency and a `Payment` row is `PAID`.
- [ ] Refresh deep links (`/dashboard/scheduler`, `/terms`) directly — Vercel rewrites must serve the SPA.

---

## Assumptions & known limitations

- **Verified against live services:** migrations applied on Neon, `/api/health` returns `database: true`, real signup/login + JWT, a full browser sign-in flow, Gemini caption/image generation, AI → Scheduler prefill, Starter plan limits and Zernio media upload were exercised with live Neon, Zernio and Gemini credentials. **Not yet exercised end-to-end:** completing Zernio's hosted account OAuth, real publishing/cancellation of a post to a social account, webhook deliveries (need a public URL), and Razorpay checkout/webhooks (no Razorpay keys configured yet). Work through the [post-deploy checklist](#post-deploy-checklist) with a real social account before launch.
- **Zernio API v2** calls follow its published v2 OpenAPI spec (Bearer API key, profiles, hosted connect sessions, `/posts`, media uploads, Standard Webhooks-signed v2 webhooks). Live responses matched for profiles, accounts, posts and media uploads; if a response shape differs in your account, adjust `server/src/lib/zernio.js` / `sync.js`.
- **Payments are one-time 30-day orders**, not Razorpay Subscriptions — Razorpay's Subscriptions product requires additional activation, so upgrades grant a 30-day paid period (renewable from the upgrade modal) and renewals are not auto-charged. Wire Razorpay Subscriptions later if you want automatic recurring billing. Trials are one per account and don't require payment details.
- **Brand colors & font** (brand red `#FF3B4F`, ink `#0B1220`, Inter) were chosen as defaults because no brand guide was supplied; change them in `client/tailwind.config.js` and `client/index.html`.
- **Plan prices** ($29 Pro / $79 Agency) are defaults; change the env amounts and the copy in the pricing components together.
- **Media:** uploads are held in memory (≤ 50 MB per file, up to 4 files) and forwarded to Zernio; Postler does not store media itself.
- **In-process reconciler:** the 60-second status check runs inside the API process and is skipped while a free Render instance is asleep; Zernio remains the source of truth for publishing.
- **Demo mode** accepts any credentials and never contacts the backend; never ship a production build with `VITE_DEMO_MODE=true` unless you intend to offer a no-signup demo.
- **Automated tests:** none are included in the repo yet.
- **No git repository** was initialised in the working folder; initialise one before pushing to GitHub for Render/Vercel.
