# CLAUDE.md — ReviewPilot

gstack-style workflow for this repo (think → plan → build → review → test → ship → reflect).

## Rules

1. **Never commit secrets.** `.env` holds `GITHUB_TOKEN` — it is gitignored. Never print it.
2. **GitHub API is the database.** All app state lives in `data.json` in this repo.
   Use the `gh()` helper in `server.js`; do not write files directly.
3. **No build step.** The UI is a single `public/index.html` (inline CSS/JS). Keep it that way.
4. **Reviews are append-first.** New reviews are added, never silently deleted.
5. **AI drafts are drafts.** Nothing posts without an explicit approve action
   (except when auto-approve is on for 4–5★ only).

## Commands

```bash
npm start          # run on :3000
```

## gstack skills (when installed)

- `/review` — review a diff for production bugs
- `/qa` — test the site in a real browser
- `/gstack-ship` — run tests + review panel, open the PR

## Conventions

- Reply tone: 5★/4★ warm · 3★ balanced · 1★/2★ careful
- Language setting: `en` | `ur`
- File names: `server.js`, `public/index.html`, `data.json`
