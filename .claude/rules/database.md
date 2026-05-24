# database.md — Schema, Supabase setup, RLS

## Tables (create in Supabase Table Editor, or paste setup.sql)

```sql
-- Auto-created on Google signup via trigger (see auth.md)
profiles (
  id            uuid primary key,       -- mirrors auth.users.id
  display_name  text not null,
  avatar_color  text default 'green',
  created_at    timestamptz default now()
)

pods (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  goal          text,
  invite_token  text unique not null,   -- random 12-char base64url string
  created_by    uuid references profiles(id),
  created_at    timestamptz default now()
)

pod_members (
  pod_id     uuid references pods(id) on delete cascade,
  user_id    uuid references profiles(id) on delete cascade,
  joined_at  timestamptz default now(),
  primary key (pod_id, user_id)
)

checkins (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid references profiles(id),
  pod_id          uuid references pods(id),
  steps           int,
  workout         boolean default false,
  weight_kg       numeric(5,2),
  sleep_hours     numeric(4,2),
  water_cups      int,
  supplements     boolean default false,
  off_plan        boolean default false,
  meal_photo_url  text,
  checked_in_at   timestamptz default now(),
  -- One check-in per user per pod per calendar day
  unique (user_id, pod_id, (checked_in_at::date))
)
```

## Supabase Storage

- Bucket name: `meal-photos`
- Public: **yes** (URLs are UUID-based, not guessable)
- Max file size: 5MB
- Accepted types: `image/*`

## Streak computation

Never use SQL COUNT for streaks. Process in TypeScript:

```typescript
// src/lib/streak.ts
export function computeStreak(dates: string[]): number {
  // dates: array of 'YYYY-MM-DD' strings, sorted descending
  // Returns: count of consecutive days ending today (or yesterday)
  const sorted = [...new Set(dates)].sort().reverse()
  let streak = 0
  let expected = new Date()
  expected.setHours(0, 0, 0, 0)

  for (const d of sorted) {
    const day = new Date(d)
    const diff = Math.round((expected.getTime() - day.getTime()) / 86400000)
    if (diff === 0) { streak++; expected.setDate(expected.getDate() - 1) }
    else if (diff === 1 && streak === 0) { streak++; expected.setDate(expected.getDate() - 2) }
    else break
  }
  return streak
}
```

## Row Level Security (enable in Supabase dashboard)

```sql
-- profiles
alter table profiles enable row level security;
create policy "Own profile" on profiles for all using (auth.uid() = id);
create policy "Pod members see each other" on profiles for select using (
  exists (select 1 from pod_members a join pod_members b on a.pod_id = b.pod_id
          where a.user_id = auth.uid() and b.user_id = profiles.id)
);

-- pods
alter table pods enable row level security;
create policy "Members see their pods" on pods for select using (
  exists (select 1 from pod_members where pod_id = pods.id and user_id = auth.uid())
);
create policy "Auth users create pods" on pods for insert with check (auth.uid() = created_by);

-- pod_members
alter table pod_members enable row level security;
create policy "Members see pod membership" on pod_members for select using (
  exists (select 1 from pod_members pm where pm.pod_id = pod_members.pod_id and pm.user_id = auth.uid())
);
create policy "Users join pods" on pod_members for insert with check (auth.uid() = user_id);

-- checkins
alter table checkins enable row level security;
create policy "Own checkins" on checkins for all using (auth.uid() = user_id);
create policy "Pod members see checkins" on checkins for select using (
  exists (select 1 from pod_members where pod_id = checkins.pod_id and user_id = auth.uid())
);

-- meal-photos storage
create policy "Auth upload" on storage.objects for insert with check (auth.role() = 'authenticated');
create policy "Pod members read" on storage.objects for select using (auth.role() = 'authenticated');
```

## Gotchas

- **Duplicate check-in error:** The unique constraint throws a Postgres error (code `23505`). Catch it in the API route and return a 409 with a friendly message.
- **Photo URL:** After upload, call `supabase.storage.from('meal-photos').getPublicUrl(path)` — do not use the upload response URL directly.
- **Supabase types:** Run `npx supabase gen types typescript --project-id [id] > src/types/supabase.ts` whenever schema changes.
