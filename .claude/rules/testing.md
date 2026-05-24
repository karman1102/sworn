# testing.md — Testing strategy and conventions

## Philosophy for this project

Testing comes after the product shape is confirmed, not before.
The MVP priority is: working > tested. Add tests as the codebase stabilises.

**Test pure logic immediately. Test UI after it stops changing.**

## What to test (and when)

| Code type            | Test when              | Tool                    |
|----------------------|------------------------|-------------------------|
| Pure utility functions | Write immediately    | Vitest                  |
| API route logic       | After route is stable  | Vitest + mock Supabase  |
| React components      | After UI is confirmed  | Vitest + RTL            |
| Auth flows            | E2E only               | Playwright              |
| Database queries      | Integration (later)    | Vitest + local Supabase |

## Setup

```bash
npm install -D vitest @vitejs/plugin-react jsdom
npm install -D @testing-library/react @testing-library/user-event @testing-library/jest-dom
```

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
  },
})
```

```typescript
// src/test-setup.ts
import '@testing-library/jest-dom'
```

## First test to write: streak logic

This is pure TypeScript with no dependencies — test it immediately:

```typescript
// src/lib/streak.test.ts
import { describe, it, expect } from 'vitest'
import { computeStreak } from './streak'

describe('computeStreak', () => {
  it('returns 0 for empty array', () => {
    expect(computeStreak([])).toBe(0)
  })

  it('counts consecutive days ending today', () => {
    const today = new Date().toISOString().slice(0, 10)
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
    expect(computeStreak([today, yesterday])).toBe(2)
  })

  it('stops counting at a gap', () => {
    const today = new Date().toISOString().slice(0, 10)
    const threeDaysAgo = new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10)
    expect(computeStreak([today, threeDaysAgo])).toBe(1)
  })
})
```

## Mocking Supabase in tests

Never hit the real Supabase in unit tests. Use `vi.mock`:

```typescript
vi.mock('@/lib/supabase/server', () => ({
  createServerComponentClient: vi.fn(() => ({
    from: vi.fn(() => ({
      select: vi.fn().mockResolvedValue({ data: [], error: null }),
      insert: vi.fn().mockResolvedValue({ data: null, error: null }),
    })),
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: { user: { id: 'test-user-id' } } } }),
    },
  })),
}))
```

## Test file location convention

Co-locate tests next to the file they test:
```
src/lib/streak.ts       → src/lib/streak.test.ts
src/lib/storage.ts      → src/lib/storage.test.ts
src/components/PodFeed  → src/components/PodFeed.test.tsx
```

## Run commands

```bash
npm run test          # run all tests once
npm run test:watch    # watch mode during development
```

Add to `package.json`:
```json
"test": "vitest run",
"test:watch": "vitest"
```

## What NOT to test in MVP

- Don't test Supabase internals — that's Supabase's job
- Don't test shadcn/ui components — they're already tested upstream
- Don't write snapshot tests — they break every time UI changes
- Don't aim for coverage metrics — aim for confidence on critical paths
