# features.md — Product logic, MVP scope, feature specs

## MVP feature list (build these, nothing else)

| # | Feature              | Status   |
|---|----------------------|----------|
| 1 | Google OAuth login   | MVP      |
| 2 | Daily check-in form  | MVP      |
| 3 | Meal photo upload    | MVP      |
| 4 | Streak counter       | MVP      |
| 5 | Create pod           | MVP      |
| 6 | Join pod via link    | MVP      |
| 7 | Pod feed             | MVP      |
| 8 | AI weekly recap      | V2       |
| 9 | Nudge mechanic       | V2       |
| 10 | Bounce-back mode    | V2       |

## Check-in form — 7 hardcoded fields

Do NOT build a dynamic template engine. These fields are hardcoded for the fitness use case:

| Field         | Type    | Required | Visible to pod |
|---------------|---------|----------|----------------|
| steps         | number  | no       | yes (just ✓)   |
| workout       | boolean | yes      | yes            |
| weight_kg     | number  | no       | no (private)   |
| sleep_hours   | number  | no       | no             |
| water_cups    | number  | no       | no             |
| supplements   | boolean | no       | no             |
| off_plan      | boolean | no       | no             |
| meal_photo    | image   | no       | yes (thumbnail)|

## Meal photo feature — full spec

**Purpose:** Seeing what you ate, shared with your pod. Nothing changes behaviour faster than knowing your family sees your plate.

**Flow:**
1. Check-in form shows "📸 Add meal photo" tap target
2. On tap: device camera or photo picker opens (`capture="environment"`)
3. User picks photo → preview shown in form
4. On form submit: photo uploaded to Supabase Storage first, URL saved in checkin row
5. In pod feed: 64×64 thumbnail shown next to member row if `meal_photo_url` is set
6. Tap thumbnail → full-size image in a modal/sheet

**Upload path:** `meal-photos/{user_id}/{date}-{uuid}.jpg`
(User-scoped paths prevent naming conflicts)

**Error handling:**
- Upload fails → show error, allow submit without photo
- File too large (>5MB) → show "Photo too large, max 5MB" before upload attempt
- No photo → `meal_photo_url` is null, thumbnail not shown in feed

## Pod system — full spec

**Create pod:**
- User enters pod name (required) + goal text (optional)
- Backend generates `invite_token`: `crypto.randomBytes(9).toString('base64url')` (12 chars)
- Inserts pod row + pod_member row for creator
- Returns invite URL: `{base_url}/invite/{token}`

**Join pod via invite link:**
1. User visits `/invite/[token]`
2. Look up pod by token (if not found → 404 page)
3. If authenticated → insert pod_member → redirect to `/pod/[id]`
4. If not authenticated → store token in `sessionStorage` → redirect to `/login`
5. After login callback → check `sessionStorage` for pending token → complete join → clear storage

**Pod membership limits:** 2–8 members. Check count before inserting.

**What pod members see:**
- ✅ Each other's display name and avatar
- ✅ Streak count
- ✅ Today's check-in status (done / pending)
- ✅ Meal photo thumbnail (if shared)
- ❌ Weight, sleep hours, water, supplements, off-plan (all private)

## Streak logic

```typescript
// src/lib/streak.ts
// Input: array of date strings 'YYYY-MM-DD' from DB
// Output: integer streak count

export function computeStreak(checkinDates: string[]): number {
  if (!checkinDates.length) return 0

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const uniqueDays = [...new Set(checkinDates)]
    .map(d => new Date(d).setHours(0,0,0,0))
    .sort((a, b) => b - a)  // descending

  // Allow streak starting from today OR yesterday (if it's early and not yet checked in)
  const MS_PER_DAY = 86400000
  let streak = 0
  let expected = today.getTime()

  // If first entry is yesterday (not today), still count it
  if (uniqueDays[0] < expected) expected -= MS_PER_DAY

  for (const day of uniqueDays) {
    if (day === expected) {
      streak++
      expected -= MS_PER_DAY
    } else {
      break  // gap found, stop counting
    }
  }
  return streak
}
```

## AI weekly recap — V2 only

Do not build until week 3 and only if time allows. When building:
- Trigger: Vercel Cron Job every Sunday at 00:00 UTC
- Route: `src/app/api/recap/route.ts` (GET, secured with `CRON_SECRET` header)
- Model: `claude-haiku-4-5-20251001`, max_tokens: 800
- Input: last 7 days of checkins for the user
- Output: 2-3 insights + next week targets (JSON)
- Cache: store result in `weekly_recaps` table, don't regenerate until next Sunday
- Minimum data: skip if fewer than 3 check-ins in the week
