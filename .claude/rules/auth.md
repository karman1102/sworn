# auth.md — Authentication flow, middleware, session handling

## How auth works

1. User hits `/login` → clicks "Continue with Google"
2. Supabase redirects to Google OAuth
3. Google redirects back to `/auth/callback`
4. Callback exchanges code for session, sets cookies
5. Redirect to `/today` (existing user) or `/onboard` (new user — no profile.display_name set)

## Key files

### `src/app/auth/callback/route.ts`
```typescript
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  if (!code) return NextResponse.redirect(`${origin}/login`)

  const cookieStore = cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { get: (n) => cookieStore.get(n)?.value, set: (n,v,o) => cookieStore.set(n,v,o), remove: (n,o) => cookieStore.delete({ name: n, ...o }) } }
  )
  await supabase.auth.exchangeCodeForSession(code)
  return NextResponse.redirect(`${origin}/today`)
}
```

### `src/middleware.ts`
```typescript
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const response = NextResponse.next()
  const supabase = createServerClient(/* ... */)
  const { data: { session } } = await supabase.auth.getSession()

  const isAuth = !!session
  const isAuthRoute = request.nextUrl.pathname.startsWith('/login')

  if (!isAuth && !isAuthRoute) {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  if (isAuth && isAuthRoute) {
    return NextResponse.redirect(new URL('/today', request.url))
  }
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|auth/callback).*)']
}
```

## Auto-create profile on signup

In Supabase dashboard → Database → Functions → Create:

```sql
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

## New user detection

After login, check if `display_name` has been customised (or use a separate `onboarded` boolean on profiles):

```typescript
const { data: profile } = await supabase
  .from('profiles')
  .select('display_name, onboarded')
  .eq('id', session.user.id)
  .single()

if (!profile?.onboarded) redirect('/onboard')
```

## Supabase dashboard setup checklist

- [ ] Enable Google provider in Auth → Providers
- [ ] Add Google OAuth credentials (from Google Cloud Console)
- [ ] Add `http://localhost:3000/auth/callback` to redirect URLs
- [ ] Add production URL to redirect URLs when deploying

## Gotchas

- **Cookie mismatch errors:** Always use `@supabase/ssr` (not `@supabase/auth-helpers-nextjs` which is deprecated). The cookie handling pattern above is the current correct one.
- **Session in Server Components:** Use `supabase/server.ts` client (creates a new instance per request). Never import the browser client in a server component.
- **Join after login:** If user clicks an invite link while logged out, save the token in `sessionStorage` before redirecting to login. After auth callback, check sessionStorage and complete the join.
