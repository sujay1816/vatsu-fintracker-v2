# FinTrack — Family Finance Hub

A premium-quality, full-featured family expense and financial tracking web app. Built for local use with zero backend — all data stored in your browser's local storage.

## Features

- **Dashboard** — Complete financial overview with charts, health score, budget tracker, goals snapshot
- **Expenses** — Full CRUD with search, filters, grouped timeline, merchant tracking
- **Insights** — AI-style rule-based analytics, MoM trends, category breakdowns
- **Invest** — India-focused investment planning (SIP, PPF, NPS, gold, FD) with projections
- **Goals** — Goal tracking with progress rings, forecasting, deadline alerts
- **Auditor** — Offline rule-based financial Q&A with preset quick prompts
- **Members** — Family member management with per-member income/expense tracking
- **Budgets** — Category budgets with visual health indicators and radar chart
- **Settings** — Gamification (XP, levels, badges, challenges), data export/import, custom categories

## Stack

- **React 18** + **Vite 5**
- **Recharts** for all analytics charts
- **Tailwind CSS** for styling
- **date-fns** for date operations
- **Lucide React** for icons
- Browser **localStorage** for persistence

## Local Development

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Deploy to Vercel

### Option 1: Vercel CLI
```bash
npm install -g vercel
vercel
```

### Option 2: GitHub + Vercel Dashboard
1. Push this folder to a GitHub repository
2. Go to https://vercel.com and click "Add New Project"
3. Import your repository
4. Vercel auto-detects Vite — just click Deploy

Build settings (auto-detected):
- **Framework**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`

## Architecture

```
src/
├── store/
│   ├── AppContext.jsx    # Global state with useReducer + auto-save
│   └── storage.js       # localStorage layer + default data
├── utils/
│   ├── formatters.js    # Currency, date, color helpers
│   ├── calculations.js  # All financial computation (income, expenses, health score, goals)
│   └── auditor.js       # Rule-based query engine + quick prompts
├── components/
│   ├── Layout/
│   │   └── Sidebar.jsx  # Navigation + gamification sidebar
│   └── UI/
│       └── index.jsx    # Reusable: Modal, Input, Button, Badge, ProgressRing, etc.
├── views/               # One file per tab
│   ├── Dashboard.jsx
│   ├── Expenses.jsx
│   ├── Insights.jsx
│   ├── Invest.jsx
│   ├── Goals.jsx
│   ├── Auditor.jsx
│   ├── Members.jsx
│   ├── Budgets.jsx
│   └── Settings.jsx
├── App.jsx              # Shell with tab routing
├── main.jsx             # Entry point
└── index.css            # Global styles + design tokens
```

## Data Model

All data lives in a single localStorage key `fintrack_v2`:

```json
{
  "members": [{ "id", "name", "emoji", "color", "isMain" }],
  "expenses": [{ "id", "memberId", "amount", "category", "date", "merchant", "notes" }],
  "incomes": [{ "id", "memberId", "month", "amount", "source" }],
  "budgets": [{ "id", "category", "month", "limit" }],
  "goals": [{ "id", "name", "type", "targetAmount", "currentAmount", "deadline", "monthlyContribution", "completed" }],
  "challenges": [...],
  "settings": { "customCategories": [], ... },
  "xp": 0,
  "logStreak": 0,
  "badges": [],
  "lastLogDate": null
}
```

## INR Currency

All currency values are in Indian Rupees (₹). The Invest tab is India-focused with PPF, NPS, SGB, and mutual fund suggestions.
