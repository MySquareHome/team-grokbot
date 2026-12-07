# Team Assist (My Square Home)

Role-gated web app for sales, design, admin, and PM to chat with Dave-owned bots via a **server-side owner-seat proxy**. Non-Dave roles never create, edit, or list-all bots. Admin includes Job Costing.

## Run locally

```bash
npm install
npm run dev
```

Open http://127.0.0.1:3000 and sign in with a seeded demo account.

Locally, `SESSION_SECRET` defaults to a dev-only value. For a published / production host, bind `SESSION_SECRET` (and optionally role password overrides). Demo account **usernames** appear on the sign-in screen; passwords are not shipped in the client or README — use your team credential sheet or bound secrets.

## Seeded usernames (no passwords here)

| Role | Usernames |
| --- | --- |
| Dave (owner) | `dave` |
| Sales | `alex`, `casey` |
| Design | `jordan`, `morgan` |
| Admin (+ Job Costing) | `toni`, `penny` |
| Project Manager | `sam`, `riley` |

Optional bound secrets for the published app:

- `SESSION_SECRET` — required to sign session cookies in production
- `AUTH_PASSWORD_DAVE` / `AUTH_PASSWORD_SALES` / `AUTH_PASSWORD_DESIGN` / `AUTH_PASSWORD_ADMIN` / `AUTH_PASSWORD_PM` — override role passwords when set
- `OWNER_AGENT_SDK_TOKEN` — later, for live owner-seat invoke

## What’s real vs mocked

| Piece | Status |
| --- | --- |
| Per-user login (username + password) | Real (seeded accounts, salted PBKDF2 hashes; signed session cookies) |
| Role home / grants allowlist | Real (in-memory grants) |
| Chat UI | Real |
| Bot replies | **Mocked** via `/api/chat` owner proxy stub |
| Live Agent SDK invoke | Stubbed — set `OWNER_AGENT_SDK_TOKEN` + `GROKBOT_LIVE_INVOKE=1` later |
| Drive SOP retrieval | Not in MVP UI |

Auth is structured for a later IdP swap (`authenticate()` in `src/lib/users.ts`).
