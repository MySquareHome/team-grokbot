# Team Assist (My Square Home)

Role-gated web app for sales, design, admin, and PM to chat with Dave-owned bots via a **server-side owner-seat proxy**. Non-Dave roles never create, edit, or list-all bots. Admin includes Job Costing.

## Run locally

```bash
npm install
npm run dev
```

Open http://127.0.0.1:3000. Teammates can **Create account** (username + their own password + role). Bootstrap owner accounts still work with bound secrets.

Published apps get a Postgres database for registered users. Locally, PGlite is used automatically when `DATABASE_URL` is unset. `npm run dev` sets `ALLOW_DEV_SESSION_FALLBACK=1` for local session signing only.

## Bound secrets (published app)

- `SESSION_SECRET` — required to sign session cookies
- `AUTH_PASSWORD_DAVE` / `AUTH_PASSWORD_SALES` / `AUTH_PASSWORD_DESIGN` / `AUTH_PASSWORD_ADMIN` / `AUTH_PASSWORD_PM` — bootstrap seed logins (optional once people register)
- `OWNER_AGENT_SDK_TOKEN` — later, for live owner-seat invoke

## What’s real vs mocked

| Piece | Status |
| --- | --- |
| Registration + own passwords | Real (Postgres / PGlite, salted PBKDF2) |
| Per-user login | Real (registered + bootstrap seeds; signed, expiring cookies) |
| Role home / grants allowlist | Real (in-memory grants) |
| Chat UI | Real |
| Bot replies | **Mocked** via `/api/chat` owner proxy stub |
| Live Agent SDK invoke | Stubbed — set `OWNER_AGENT_SDK_TOKEN` + `GROKBOT_LIVE_INVOKE=1` later |
| Drive SOP retrieval | Not in MVP UI |
