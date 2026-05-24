# CLAUDE.md — Sworn App

> Paste this file at the start of every session. For deep-dive context, read the relevant file in `.claude/rules/`.

---

## ⚡ AGENT RULE (always enforced)

Before writing any code:

1. **Explain** what files you will create/modify and why.
2. **Flag** any non-obvious pattern or gotcha before it bites.
3. **Wait** for approval unless the user says "go ahead."
   This rule exists so the developer learns from every session.

---

## WHAT — Stack & Layout

| Layer        | Choice                       |
| ------------ | ---------------------------- |
| Framework    | Next.js 14 (App Router)      |
| Language     | TypeScript (strict)          |
| UI           | shadcn/ui + Tailwind CSS     |
| Auth         | Supabase Auth (Google OAuth) |
| Database     | Supabase hosted Postgres     |
| File storage | Supabase Storage             |
| AI           | Anthropic claude-haiku-4-5   |
| Deployment   | Vercel (free tier)           |

```
sworn/
├── CLAUDE.md
├── .claude/rules/          ← deep-dive rules, read when relevant
│   ├── auth.md
│   ├── database.md
│   ├── features.md
│   ├── security.md
│   ├── testing.md
│   ├── ui.md
│   └── workflow.md
├── src/
│   ├── app/
│   │   ├── (auth)/login/page.tsx
│   │   ├── (app)/today/page.tsx
│   │   ├── (app)/checkin/page.tsx
│   │   ├── (app)/pod/[id]/page.tsx
│   │   ├── (app)/onboard/page.tsx
│   │   ├── invite/[token]/page.tsx
│   │   ├── auth/callback/route.ts
│   │   └── api/
│   │       ├── checkin/route.ts
│   │       └── pod/route.ts
│   ├── components/
│   │   ├── CheckinForm.tsx
│   │   ├── MealPhotoUpload.tsx
│   │   ├── PodFeed.tsx
│   │   └── StreakDisplay.tsx
│   ├── lib/
│   │   ├── supabase/client.ts
│   │   ├── supabase/server.ts
│   │   └── streak.ts
│   └── types/index.ts
└── supabase/setup.sql
```

---

## 📋 Build Progress Tracker

_(Update this section as tasks complete)_

### Week 1 — Auth + Check-in

- [x] Next.js project created with TypeScript + Tailwind
- [x] shadcn/ui initialized
- [x] Supabase project created (cloud) — URL and keys in .env.local
- [x] Login page with Google OAuth working
- [x] Profile auto-creation trigger in Supabase
- [x] Supabase checkins table + meal-photos storage bucket created
- [ ] Check-in form UI built (static, no backend)
- [ ] Meal photo upload component built (static)
- [ ] Check-in form saves real data to Supabase
- [ ] Meal photo uploads to Supabase Storage
- [ ] Streak computed from checkins, displayed on today screen
- [ ] Deployed to Vercel

### Week 2 — Pod System

- [ ] pods + pod_members tables created in Supabase
- [ ] Create pod page + invite token generation
- [ ] /invite/[token] join route
- [ ] Pod feed screen with real member data
- [ ] Meal photo thumbnails in pod feed
- [ ] Onboarding flow for new users

### Week 3 — Polish + AI

- [ ] Mobile layout polish pass
- [ ] Bug fixes from real family usage
- [ ] AI weekly recap (Claude API, Sundays)
- [ ] Shareable recap card
- [ ] 3 family members actively using it daily

---

---

## WHY — Key Architectural Decisions

- **Supabase hosted (not local):** Eliminates Docker/local DB errors — the primary failure mode on first attempts. Create at supabase.com, paste keys into `.env.local`.
- **shadcn/ui over custom components:** Solves the UI quality problem immediately. Polished, accessible, mobile-first defaults with zero design work.
- **Google OAuth only (no email/password):** Removes custom auth complexity. One Supabase pre-built component, working in 20 minutes.
- **Hardcoded fitness fields (no template engine):** Generalising too early was the mistake last time. Ship one thing that works.
- **Streak computed in TypeScript, not SQL:** Easier to test, debug, and reason about than a complex SQL window function.
- **UI facade first, backend second:** All screens are built with mock data before any database is touched. Catches UX problems early.

---

## HOW — Commands

```bash
npm run dev          # start dev server (requires .env.local)
npm run build        # production build — must pass before commit
npm run lint         # ESLint — fix all warnings before commit
npm run type-check   # tsc --noEmit — no type errors in main branch
```

**Env vars required in `.env.local`:**

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=
```

---

## Rules index — read these when working in the relevant area

| Working on...            | Read this file              |
| ------------------------ | --------------------------- |
| Database schema / RLS    | `.claude/rules/database.md` |
| Auth flow / middleware   | `.claude/rules/auth.md`     |
| UI components / design   | `.claude/rules/ui.md`       |
| Features / product logic | `.claude/rules/features.md` |
| Security / validation    | `.claude/rules/security.md` |
| Tests                    | `.claude/rules/testing.md`  |
| VSCode agent workflow    | `.claude/rules/workflow.md` |

## ⚠️ Known Gotchas

1. **Supabase Auth callback** — Add `http://localhost:3000/auth/callback` to allowed redirect URLs in Supabase dashboard before testing auth locally.
2. **Supabase Storage public URLs** — After uploading, use `getPublicUrl()` not the upload response to get the URL. Store this URL in the checkins table.
3. **One check-in per day** — The unique constraint `(user_id, pod_id, checked_in_at::date)` enforces this at the DB level. Handle the duplicate error in the API route with a clear user message.
4. **Mobile photo upload** — Use `accept="image/*" capture="environment"` on the file input to open the rear camera on mobile.
5. **Streak gaps** — If a user has checked in Mon, Tue, skip Wed, then Thu — the streak should be 2 (Mon+Tue), not 4. Process dates array in TypeScript, don't rely on a COUNT query.

---

_This file is the ground truth. If code conflicts with this file, update this file and explain why._
