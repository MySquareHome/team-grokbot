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
- `OWNER_AGENT_SDK_TOKEN` — Agent SDK alias token for Dave’s hosted role-pack bots
- `GROKBOT_LIVE_INVOKE` — `1` to force live; `0` to force mock (defaults to live when the token is set)
- `AGENT_SDK_BASE_URL` — optional override (default `https://api.cursor.com/v1/agent-sdk`)

Hosted role-pack deployments (repo `MySquareHome/msh-role-bots`): `msh-sales`, `msh-design`, `msh-admin`, `msh-pm`.

## What’s real vs mocked

| Piece | Status |
| --- | --- |
| Registration + own passwords | Real (Postgres / PGlite, salted PBKDF2) |
| Per-user login | Real (registered + bootstrap seeds; signed, expiring cookies) |
| Role home / grants allowlist | Real (in-memory grants) |
| Chat UI | Real |
| Bot replies | Live when token + deployments are up; otherwise mock stub |
| Live Agent SDK invoke | Wired to role-pack slugs under owner seat |
| Drive SOP retrieval | Not in MVP UI |
