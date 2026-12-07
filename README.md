# Team Assist (My Square Home)

Role-gated web app for sales, design, admin, and PM to chat with Dave-owned bots via a **server-side owner-seat proxy**. Non-Dave roles never create, edit, or list-all bots. Admin includes Job Costing.

## Run locally

```bash
npm install
npm run dev
```

Open http://127.0.0.1:3000 and sign in with a demo account.

## Demo logins

| Role | Usernames | Password |
| --- | --- | --- |
| Dave (owner) | `dave` | `booth-owner` |
| Sales | `alex`, `casey` | `sales-demo` |
| Design | `jordan`, `morgan` | `design-demo` |
| Admin (+ Job Costing) | `toni`, `penny` | `admin-demo` |
| Project Manager | `sam`, `riley` | `pm-demo` |

Also available under **Show demo accounts** on the sign-in screen.

## What’s real vs mocked

| Piece | Status |
| --- | --- |
| Per-user login (username + password) | Real (seeded accounts, hashed passwords) |
| Role home / grants allowlist | Real (in-memory grants) |
| Chat UI | Real |
| Bot replies | **Mocked** via `/api/chat` owner proxy stub |
| Live Agent SDK invoke | Stubbed — set `OWNER_AGENT_SDK_TOKEN` + `GROKBOT_LIVE_INVOKE=1` later |
| Drive SOP retrieval | Not in MVP UI |

Auth is structured for a later IdP swap (`authenticate()` in `src/lib/users.ts`).
