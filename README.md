# LightWork AI — Operations Orchestration Agent

An intelligent operations layer for LightWork AI — a PropTech startup with 5 departments. Implements a full **OKR cascade** (Company Objective → Key Results → Department Goals → Projects → Tasks) with auto-computed, bottom-up progress tracking.

## Features

- 📊 **Command Centre** — One-glance dashboard with department status tiles, KPI metrics, and a risk inbox
- 🎯 **OKR Cascade** — Visual tree from company objective through KRs, department goals, projects, to individual tasks
- ⚠️ **Risk Detection** — Proactive flagging of approaching deadlines, stale tasks, blocked work, and pacing gaps
- 🤖 **AI Weekly Digest** — Claude-powered weekly summary covering completions, slippage, and recommended actions
- 👤 **Role-based Views** — Switch between users to see personalised task lists (prototype auth)
- 📱 **Mobile Responsive** — All views work on mobile devices

## Quick Start (Local Development)

### Prerequisites
- Node.js 18+
- A Neon Postgres database (free tier: https://console.neon.tech)
- An Anthropic API key (optional, for AI digest: https://console.anthropic.com)

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Create environment file
cp .env.example .env.local
# Edit .env.local with your Neon connection strings and Anthropic key

# 3. Run database migrations
npx prisma migrate dev --name init

# 4. Seed the database
npx prisma db seed

# 5. Start development server
npm run dev
```

Open http://localhost:3000 — you should see the Command Centre populated with seed data.

## 90-Second Demo Path

1. **Open the app** → Command Centre loads with 5 department tiles and risk inbox
2. **Check risks** → At least 4 risk items visible (MRI blocked, Greenfield contract, etc.)
3. **Click "OKRs"** → Expand the cascade tree to see the full hierarchy
4. **Click "Engineering"** department → See goals, projects, and tasks
5. **Mark a task as done** → Watch progress roll up through project → goal → KR → objective
6. **Click "Digest" → "Generate New"** → Get an AI-written weekly summary
7. **Switch user** (top-right dropdown) → e.g. switch to Sarah Kim, click "My Tasks" to see her filtered view

## Test Users

| Name | Role | Department |
|------|------|------------|
| Alex Morgan | Founder (CEO) | Management |
| **Priya Shah** | Founder's Associate | Management |
| Ben Carter | Dept Head | Engineering |
| Sarah Kim | IC | Engineering |
| Marcus Obi | IC | Engineering |
| Nadia Rossi | Dept Head | Product |
| Tom Fletcher | IC | Product |
| Leo Hartley | Dept Head | Commercial |
| Zara Iqbal | IC | Commercial |
| Mira Chen | Dept Head | Operations |

Default user is **Priya Shah** (Founder's Associate) who sees the full Command Centre view.

## Tech Stack

- **Framework**: Next.js 14 (App Router) + TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: PostgreSQL via Neon
- **ORM**: Prisma 6
- **AI**: Anthropic Claude API
- **Charts**: Recharts
- **Hosting**: Vercel + Neon Postgres

## Project Structure

```
src/
├── app/
│   ├── page.tsx                    # Command Centre (home)
│   ├── okrs/page.tsx               # OKR cascade tree
│   ├── departments/[slug]/page.tsx # Department detail view
│   ├── tasks/page.tsx              # My Tasks
│   ├── digest/page.tsx             # Weekly digest archive
│   ├── digest/new/page.tsx         # Generate new digest
│   └── api/                        # REST API routes
├── components/
│   ├── nav/top-nav.tsx             # Navigation + user selector
│   └── ui/                         # shadcn/ui primitives
├── context/
│   └── user-context.tsx            # Current user state
└── lib/
    ├── db.ts                       # Prisma client singleton
    ├── progress.ts                 # OKR rollup calculations
    ├── risk.ts                     # Risk classifier
    ├── claude.ts                   # Anthropic SDK wrapper
    └── digest.ts                   # Weekly digest builder
```

## Known Limitations

- **No real auth** — prototype uses a user-selector dropdown. Anyone with the URL can edit.
- **Single-tenant** — designed for LightWork AI only.
- **AI digest** requires `ANTHROPIC_API_KEY`. Without it, a fallback digest is generated from raw data.
- **No integrations** with Slack, email, or Jira in v1.

## Reset Demo Data

```bash
npx prisma db seed
```

This clears and reseeds all tables with the demo dataset.

## License

Private — LightWork AI internal use.
