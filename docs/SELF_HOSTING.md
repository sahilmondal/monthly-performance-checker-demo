# Self-Hosting, Local Development & Vercel Deployment Guide

This guide covers running **Crystal People (Lite)** locally, deploying to **Vercel**, or self-hosting on any Node.js / Bun server.

---

## 1. Prerequisites

- **Bun** `>= 1.3` (repo uses `bun@1.4.4` and `bun.lock`) or **Node.js** `>= 20.9.0`
- **Supabase Postgres** database (free tier works; use the **Transaction Pooler** connection string on port `6543`)
- **Google Gemini API Key** (free tier from Google AI Studio for `gemini-flash-lite-latest`; optional—app falls back cleanly if omitted)

---

## 2. Environment Variables

Copy `.env.example` to `.env`:

```env
# Supabase Postgres Transaction Pooler (port 6543) or Direct URL
DATABASE_URL=postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres

# Google Gemini API Key (server-only)
GEMINI_API_KEY=your_gemini_api_key_here

# HMAC secret for signing the cp_session cookie
SESSION_SECRET=replace-with-32-byte-random-hex-secret
```

Generate a strong `SESSION_SECRET`:
```bash
openssl rand -hex 32
```

---

## 3. Local Development

1. **Install dependencies** (also runs `postinstall` -> `next typegen`):
   ```bash
   bun install
   ```
2. **Apply database migrations & RLS hardening:**
   ```bash
   bun run db:migrate
   ```
   *(Optional)* Apply [db/rls.sql](../db/rls.sql) in the Supabase SQL Editor to enable RLS and revoke `anon`/`authenticated` Data API access.
3. **Seed the 20-employee dataset (idempotent):**
   ```bash
   bun run db:seed
   ```
   Creates `1` manager (`Priya Sharma`) + `20` employees across `5` departments and `94` monthly reviews (`2026-08` through `2026-12`, with `14/20` reviewed in December and `6` pending).
4. **Start the dev server:**
   ```bash
   bun run dev
   ```
   Visit `http://localhost:3000`.

---

## 4. Deploying to Vercel

The repository includes [vercel.json](../vercel.json) configured for Next.js + Bun (`bun install` and `bun run build`) and a `postinstall` (`next typegen`) hook.

1. **Import the GitHub repository** in Vercel.
2. **Add Environment Variables** in **Project Settings -> Environment Variables** (for Production & Preview):
   - `DATABASE_URL` — Use Supabase's **Transaction Pooler (port 6543)** URI (`db/index.ts` sets `prepare: false` for Supavisor compatibility).
   - `GEMINI_API_KEY` — Your Google AI Studio key.
   - `SESSION_SECRET` — A random 32+ character secret.
3. **Deploy!** Vercel runs `bun install` (`postinstall` -> `next typegen`) and `bun run build` (`next build`).
4. **Ensure your production Supabase DB is migrated & seeded** (one-time from your terminal pointing at the production `DATABASE_URL`):
   ```bash
   bun run db:migrate
   bun run db:seed
   ```

---

## 5. Self-Hosting (VPS / Docker / PM2 / systemd)

1. **Build the production bundle:**
   ```bash
   bun install --frozen-lockfile
   bun run build
   ```
2. **Start the production server:**
   ```bash
   PORT=3000 bun run start
   ```
3. **Reverse Proxy (Nginx / Caddy):**
   - Terminate TLS at your reverse proxy and forward `Host`, `X-Forwarded-For`, and `X-Forwarded-Proto` headers to `127.0.0.1:3000`.
   - `cp_session` uses `Secure` cookies automatically when `NODE_ENV === "production"`, so serve over HTTPS in production (for plain HTTP local testing, `bun run dev` or `NODE_ENV=development` is recommended).

---

## 6. Troubleshooting

- **`drizzle-kit push` error on existing Supabase DB:** Use `bun run db:migrate` (applies SQL migrations in `drizzle/` without introspecting Supabase internal schemas).
- **AI endpoints return `source: "fallback"`:** Verify `GEMINI_API_KEY` is set in `.env` (or Vercel Environment Variables) and restart the server.
- **Database connection pool exhaustion:** Ensure `DATABASE_URL` uses Supabase port `6543` (Transaction Pooler) rather than `5432` in serverless environments.
