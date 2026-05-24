# ui.md — Design system, components, mobile-first rules

## Non-negotiable UI rules

- **Mobile-first always.** Design and test at 390px (iPhone 14) first. Desktop is a bonus.
- **Minimum touch target: 48px height** on all interactive elements. Critical for older users.
- **Use shadcn/ui primitives** — never build from scratch what shadcn already provides: Button, Card, Input, Switch, Label, Avatar, Badge, Separator, Sheet, Toast.
- **No raw numbers visible to pod members.** Only streak count and check-in status (done/pending) are shared. Weight, sleep, water — private.

## Color palette (use these exact values)

```css
/* tailwind.config.ts — extend colors */
colors: {
  brand: {
    dark:   '#0f2d1f',   /* deep forest green — headers, nav */
    mid:    '#1a4a2e',   /* primary buttons, active states */
    soft:   '#2d6b45',   /* secondary buttons, links */
    pale:   '#e8f5ee',   /* backgrounds, success states */
  },
  amber: {
    DEFAULT: '#e8a020',  /* accent, streak number, highlights */
    pale:    '#fdf3e0',  /* amber backgrounds */
  },
  cream: '#faf8f3',      /* page background */
}
```

## Typography

```typescript
// Use next/font — add to src/app/layout.tsx
import { DM_Sans, DM_Mono } from 'next/font/google'
const sans = DM_Sans({ subsets: ['latin'], variable: '--font-sans' })
const mono = DM_Mono({ subsets: ['latin'], weight: ['400','500'], variable: '--font-mono' })
```

## Screen-by-screen component guide

### `/login`
- Full-height centered layout
- App name in large Playfair Display or DM Sans 700
- Tagline in muted text below
- Single `<Button size="lg">` for Google sign-in — full width on mobile
- No other UI clutter

### `/today` (home screen)
- Top: greeting + streak `<StreakDisplay>` — the streak number should be 48px+ font size
- Middle: conditional — if checked in today → compact summary card. If not → big CTA button.
- Bottom: scrollable pod member list (`<PodFeed>`)

### `/checkin` (form)
- One field per visual row — not a dense grid
- `<Switch>` for boolean fields (workout, supplements, off-plan)
- Number fields: large `<Input type="number">` with unit label (kg, hrs, cups)
- Meal photo: dedicated `<MealPhotoUpload>` component — prominent, not an afterthought
- Submit button: full width, `size="lg"`, green, with loading spinner state

### `/pod/[id]`
- Pod name as page title, goal as subtitle
- Each member: `<Avatar>` (initials) + name + streak badge + status dot (green/grey)
- Meal photo thumbnail (64×64, rounded) if shared — tap to enlarge
- Bottom: "Invite to pod" button → copies link to clipboard + shows toast confirmation

### Meal photo component pattern
```tsx
// Touch-friendly, opens camera on mobile
<input
  type="file"
  accept="image/*"
  capture="environment"       // opens rear camera on mobile
  onChange={handlePhotoSelect}
  className="sr-only"         // visually hidden, triggered by button
  id="meal-photo"
/>
<label htmlFor="meal-photo">
  <Button variant="outline" asChild>
    <span>📸 Add meal photo</span>
  </Button>
</label>
{preview && <img src={preview} alt="meal" className="mt-2 w-20 h-20 rounded-lg object-cover" />}
```

## Status indicators

```tsx
// Checked in today
<Badge className="bg-green-100 text-green-800">✓ Done</Badge>

// Not yet
<Badge variant="outline" className="text-muted-foreground">Pending</Badge>

// Streak
<span className="text-2xl font-bold text-amber-500">{streak}</span>
<span className="text-xs text-muted-foreground ml-1">day streak</span>
```

## Loading states

Every async action must have a loading state. Pattern:
```tsx
const [loading, setLoading] = useState(false)
<Button disabled={loading}>
  {loading ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : null}
  {loading ? 'Saving...' : 'Submit check-in'}
</Button>
```

## Toast notifications

Use shadcn/ui `useToast` for all feedback:
- Check-in saved → success toast
- Already checked in → info toast with message
- Error → destructive toast with error text
- Invite link copied → success toast "Link copied!"
