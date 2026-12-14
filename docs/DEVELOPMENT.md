# Development

## Requirements
- Node.js ≥ 18 (no npm dependencies)
- A GitHub Personal Access Token with `repo` scope

## Setup

```bash
cp .env.example .env   # fill GITHUB_TOKEN, GITHUB_USER, GITHUB_REPO
npm start              # http://localhost:3000
```

On first run the server creates `data.json` in the GitHub repo automatically.

## gstack workflow

This repo follows the gstack (Garry Tan, MIT) loop:

1. **Think** — `/office-hours` on the idea
2. **Plan** — `/autoplan` (CEO → design → eng review)
3. **Build** — implement in `server.js` / `public/index.html`
4. **Review** — `/review` on the diff
5. **Test** — `/qa` in a real browser
6. **Ship** — `/gstack-ship` (tests + PR)
7. **Reflect** — update this doc

## Adding an endpoint

1. Add a branch in `server.js`'s API switch.
2. Read/modify state via `readData()` / `writeData()` — never write files directly.
3. Add the client call through `api()` so the error banner works.
4. Update `docs/UX-FEATURES.md` if it touches the UI.

## Conventions
- No build step — keep `public/index.html` self-contained (inline CSS/JS).
- Replies: 5★/4★ warm · 3★ balanced · 1★/2★ careful.
- Nothing destructive without `confirmAction()`.
