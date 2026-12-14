# ReviewPilot — 20 SaaS UX Features

Implementation map. Every feature below is live in `public/index.html` + `server.js`.

| # | Feature | Where it lives |
|---|---|---|
| 1 | **Optimistic UI Updates** | `doAction()` / `bulkRun()` — UI updates instantly, `revert()` on failure |
| 2 | **Skeleton Loaders** | initial `#content` skeleton cards + shimmer keyframes |
| 3 | **Command Palette** | `openCmd()` / `renderCmd()` — `⌘K` / `Ctrl+K`, fuzzy filter |
| 4 | **Persistent Sidebar Navigation** | `.side` + `#sideNav`, active state, `localStorage('rp_view')`, mobile `#mnav` |
| 5 | **Loading and Empty States** | skeleton while loading; `.empty` states per tab |
| 6 | **Autosave Functions** | `startEdit()` — 500 ms debounced `POST /api/draft`, "Saving… / ✓ Saved" |
| 7 | **Debouncing** | search input 300 ms (`searchTimer`) |
| 8 | **Throttling** | refresh button 2 s min interval (`lastRefresh`) |
| 9 | **Smart Form Validation** | onboarding wizard `validate()` per step, inline `.field.err` |
| 10 | **Bulk Actions On List** | checkboxes + `#bulkBar` → approve / ignore / delete |
| 11 | **Reusable Data Table** | `renderCustomers()` — sortable columns, `SORT` state |
| 12 | **Advanced Data Filtering** | `filtered()` — status + stars + customer + negative + search |
| 13 | **Keyboard Shortcuts** | `j/k` navigate, `a` approve, `g` generate, `i` ignore, `/` search, `?` help, `Esc` close, `Space` select |
| 14 | **Tier-Based UI Indicators** | `.tier` badges (Free/Starter/Pro) + usage meter in sidebar |
| 15 | **Onboarding Data Capture** | 3-step wizard → `POST /api/onboarding`, autosaved to `localStorage` |
| 16 | **Referral and Affiliate Pages** | `renderReferral()` — link, copy, add-by-email, 3 tiers |
| 17 | **Custom 404 Page** | `public/404.html` served by `server.js` for unknown routes |
| 18 | **Mobile-Optimized SaaS Layouts** | `@media(max-width:860px)` — bottom nav, full-width search, 2-col stats |
| 19 | **Destructive Action Protection** | `confirmAction()` modal for bulk ignore/delete |
| 20 | **Graceful Error Recovery** | `api()` wrapper + `#errBanner` with Retry, offline/online events |

## Data flow

```
Browser ──fetch──▶ /api/* ──▶ server.js ──▶ GitHub REST API ──▶ data.json (in repo)
```

All mutations go through `writeData()` which updates `data.json` in the repo —
so every change is versioned by git history.

## Keyboard map

| Key | Action |
|---|---|
| `j` / `↓` | next review |
| `k` / `↑` | previous review |
| `a` | approve & post |
| `g` | generate draft |
| `i` | ignore |
| `Space` | toggle selection |
| `/` | focus search |
| `⌘K` / `Ctrl+K` | command palette |
| `?` | shortcuts |
| `Esc` | close modal / clear selection |
