# BudgetPilot - Home Budget Manager

A comprehensive home budget application built with React, Express, and TypeScript. Track bank transactions, credit card spending, debts, and savings goals — all in one place.

## Features

- **Dashboard** — KPI cards, income vs expense charts, spending breakdown
- **Accounts** — Manage bank accounts, credit cards, cash, and digital wallets
- **Transactions** — Add, search, and filter transactions with category tagging
- **Budget Categories** — Set monthly limits and track spending per category
- **Debts & Loans** — Track EMIs, interest rates, payoff progress for all loans
- **Savings Goals** — Set targets with deadlines, priority levels, and quick-add buttons
- **Dark/Light Mode** — Full theme support with system preference detection
- **Responsive** — Works on desktop and mobile

## Tech Stack

- **Frontend**: React + TypeScript + Tailwind CSS + shadcn/ui + Recharts
- **Backend**: Express + Drizzle ORM
- **Routing**: Wouter (hash-based)
- **Data Fetching**: TanStack Query

## Getting Started

```bash
npm install
npm run dev
```

The app runs on `http://localhost:5000`.

## Currency

Configured for INR (Indian Rupees) with Lakhs/Crores formatting by default.

## License

MIT
