# ReviewPilot ✈️

**AI Google Review Manager** — a SaaS that reads your Google reviews, drafts a
personalized reply in your voice, and posts it with one click.

Built with the **gstack** philosophy (Garry Tan's open-source workflow, MIT):
think → plan → build → review → test → ship → reflect.

---

## ✨ Features

- 📥 **Reviews Inbox** — all reviews in one place, with star rating & sentiment
- ✍️ **AI Draft Replies** — personalized replies in seconds (not generic templates)
- ✓ **One-click Approve & Post** — you stay in control
- ⚠️ **Negative-review alerts** — 1–2★ reviews flagged red
- 📊 **Dashboard stats** — pending, posted, reply rate, average rating
- 👥 **Customers** — business accounts on Starter / Pro plans
- ⚙️ **Settings** — auto-approve for positive reviews, reply language

---

## 🚀 Quick Start

```bash
# 1. Install
git clone https://github.com/Dady735/reviewpilot.git
cd reviewpilot
npm install          # no dependencies — pure Node.js

# 2. Configure
cp .env.example .env
#   GITHUB_TOKEN = your GitHub Personal Access Token
#   GITHUB_USER  = your GitHub username (Dady735)
#   GITHUB_REPO  = reviewpilot

# 3. Run
npm start
# → http://localhost:3000
```

The app uses the **GitHub REST API as its database** — reviews, drafts and
approvals are stored in `data.json` inside the repo. Zero backend setup.

---

## 🧠 How it works

```
New review arrives
      ↓
AI drafts a reply (tone matched to star rating)
      ↓
You approve / edit / ignore
      ↓
Posted to Google · saved to repo history
```

### AI reply engine

Offline, deterministic engine (`generateReply` in `server.js`):
- **5★/4★** → warm, grateful tone
- **3★** → balanced, acknowledges the gap
- **1★/2★** → careful, apologetic, moves to a private channel
- Picks a **specific detail** from the review (treatment, staff, wait, billing…)
  so replies never feel templated.

---

## 🗂️ Structure

```
reviewpilot/
├── server.js          # Node.js backend + GitHub API data layer
├── public/
│   └── index.html     # Single-page dashboard (no build step)
├── CLAUDE.md          # gstack workflow for AI-assisted work
├── package.json
├── .env.example
└── data.json          # created automatically on first run
```

---

## 🔌 API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/state` | Full app state (reviews, customers, settings) |
| POST | `/api/reply` | Generate AI draft `{reviewId}` |
| POST | `/api/approve` | Approve & post `{reviewId}` |
| POST | `/api/ignore` | Ignore review `{reviewId}` |
| POST | `/api/settings` | Update `{autoApprove, language}` |
| POST | `/api/seed` | Add 5 sample reviews |

---

## 📦 Pricing

| Plan | Price | Includes |
|---|---|---|
| Free | $0 | 1 location · 5 replies/mo |
| Starter | $19/mo | 1 location · unlimited replies |
| Pro | $49/mo | 10 locations · auto-approve · reports |

---

## 📄 License

MIT — like gstack. Use it, ship it, make it yours.
