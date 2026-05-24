# Sworn

Daily accountability with the people who matter.

A pod-based fitness check-in app. Log a daily check-in, share a meal photo, see your streak, and keep your family/friends honest.

## Stack

- Next.js 14 (App Router) + TypeScript (strict)
- Supabase (Postgres, Auth, Storage)
- shadcn/ui + Tailwind CSS
- Deployed on Vercel

## Local dev

```bash
npm install
cp .env.local.example .env.local   # fill in Supabase + Anthropic keys
npm run dev
```

Open http://localhost:3000.

## Project rules

See [`CLAUDE.md`](./CLAUDE.md) for the full agent rulebook. Detailed deep-dives in [`.claude/rules/`](./.claude/rules/).

## Database setup

Paste [`supabase/setup.sql`](./supabase/setup.sql) into the Supabase SQL Editor. It is idempotent — safe to re-run.
