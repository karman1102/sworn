# security.md — Hard security rules. These are non-negotiable.

## Input validation

**Always validate on the server, never trust the client.**

Use Zod for all API route inputs:

```typescript
// Example: check-in API route
import { z } from 'zod'

const CheckinSchema = z.object({
  pod_id:      z.string().uuid(),
  steps:       z.number().int().min(0).max(100000).optional(),
  workout:     z.boolean(),
  weight_kg:   z.number().min(20).max(300).optional(),
  sleep_hours: z.number().min(0).max(24).optional(),
  water_cups:  z.number().int().min(0).max(20).optional(),
  supplements: z.boolean().optional(),
  off_plan:    z.boolean().optional(),
  meal_photo_url: z.string().url().optional(),
})

// In route handler:
const body = await request.json()
const result = CheckinSchema.safeParse(body)
if (!result.success) {
  return Response.json({ error: result.error.flatten() }, { status: 422 })
}
```

Install Zod: `npm install zod`

## Authentication checks in API routes

Every API route must verify the session before doing anything:

```typescript
import { createServerClient } from '@supabase/ssr'

export async function POST(request: Request) {
  const supabase = createServerClient(/* ... */)
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Always use session.user.id as the user_id — never accept it from the request body
  const userId = session.user.id
  // ...
}
```

**Never accept `user_id` from the request body.** Always derive it from the authenticated session.

## Pod membership verification

Before returning pod data, always verify the requesting user is a member:

```typescript
const { data: membership } = await supabase
  .from('pod_members')
  .select('user_id')
  .eq('pod_id', podId)
  .eq('user_id', userId)
  .single()

if (!membership) {
  return Response.json({ error: 'Forbidden' }, { status: 403 })
}
```

## File upload security

- **Validate file type client-side** before upload (check `file.type.startsWith('image/')`)
- **Validate file size client-side** before upload (check `file.size <= 5 * 1024 * 1024`)
- **Use UUID-based paths** — never use the original filename: `${userId}/${Date.now()}-${crypto.randomUUID()}.jpg`
- **Never expose `SUPABASE_SERVICE_ROLE_KEY` to the client.** It must only ever exist in server-side code or environment variables prefixed without `NEXT_PUBLIC_`.

## Never do these things

- ❌ Never write custom password hashing. Supabase Auth handles passwords if needed.
- ❌ Never put `SUPABASE_SERVICE_ROLE_KEY` or `ANTHROPIC_API_KEY` in any `NEXT_PUBLIC_` variable.
- ❌ Never trust `user_id`, `pod_id`, or any identity value from a request body — derive from session.
- ❌ Never skip Zod validation on API routes.
- ❌ Never use `eval()` or `new Function()` with user-supplied input.
- ❌ Never commit `.env.local` — verify it is in `.gitignore` before first push.

## Rate limiting (when adding to V2)

Use Upstash Redis + `@upstash/ratelimit` for API routes that can be abused:
- `/api/checkin` — max 5 requests per user per hour
- `/api/pod` (create) — max 3 per user per day
- `/invite/[token]` — max 20 lookups per IP per hour

## Secrets checklist

```
.env.local — never committed
NEXT_PUBLIC_SUPABASE_URL        ✅ safe to be public (it's the project URL)
NEXT_PUBLIC_SUPABASE_ANON_KEY   ✅ safe to be public (limited by RLS)
SUPABASE_SERVICE_ROLE_KEY       🔒 server only, never NEXT_PUBLIC_
ANTHROPIC_API_KEY               🔒 server only, never NEXT_PUBLIC_
CRON_SECRET                     🔒 server only (protects cron endpoints)
```
