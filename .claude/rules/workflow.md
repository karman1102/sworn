# workflow.md — VSCode agent workflow, task prompts, session structure

## The VSCode + Claude workflow

You work in VSCode. Claude lives in the browser (claude.ai).
Each build task is one focused Claude session. You stay in control of every file.

```
VSCode (editor)  ←→  claude.ai (agent)
      ↑                     ↑
  You write code       You describe tasks
  You review output    Claude explains then produces
  You run the app      Claude never runs anything autonomously
```

## How to start a session

1. Open `CLAUDE.md` in VSCode — keep it visible
2. Identify the next unchecked task in `BUILD-TODOS.md`
3. Open a new Claude message and paste:

```
[CONTEXT — paste CLAUDE.md]

[RULES — paste the relevant .claude/rules/ file for this task]

Current state:
- [list what's already been built]
- [paste any error message if debugging]

Task: [exact description from BUILD-TODOS.md]

Please explain what you're going to do before writing any code.
```

4. Claude explains the approach → you say "go ahead" or ask questions
5. Claude produces the complete file(s)
6. You create/replace the files in VSCode
7. Run `npm run dev` and test in browser
8. If it works: check the box in BUILD-TODOS.md, git commit
9. If it breaks: paste the error back to Claude in the same session

## Task prompt template

```
Context: [relevant sections from CLAUDE.md]

Task: Build [specific thing]

What exists:
- src/app/today/page.tsx ← already built, mock data
- src/lib/supabase/client.ts ← already built
- [list all files already created]

What I need:
- [specific file or component]
- [specific behaviour]

Constraints (from CLAUDE.md):
- Mobile-first (390px)
- shadcn/ui components only
- TypeScript strict
- Explain before coding
```

## Debugging session template

```
Context: [relevant CLAUDE.md section]

Error I'm getting:
[paste exact error message and stack trace]

File where it happens:
[paste the file contents]

What I was doing:
[describe the action that triggered it]

Please explain the cause before suggesting a fix.
```

## Session hygiene rules

- **One task per session.** Don't ask Claude to build the whole check-in form AND wire the database in one go. Do them separately.
- **Paste the error exactly.** Don't paraphrase. The exact error text is what Claude needs.
- **Don't modify tests to make them pass.** If a test fails, fix the implementation.
- **Commit after every working task.** Small, focused commits make rollbacks easy.
- **Update CLAUDE.md when decisions change.** If you switch a library or change an approach, update the relevant section immediately.

## Git commit convention

```bash
git add -A
git commit -m "feat: [what was built]"
# Examples:
git commit -m "feat: check-in form UI with meal photo upload (static)"
git commit -m "feat: wire google oauth with supabase auth"
git commit -m "fix: duplicate check-in 409 error handling"
git commit -m "feat: pod feed with real member data"
```

## When Claude produces something you don't understand

Ask before implementing. Template:
```
Before I add this to my project — can you explain:
1. What does [specific pattern/line] do?
2. Why did you choose [library/approach] over [alternative]?
3. What would break if I removed [part]?
```

Claude's agent rule requires it to explain before coding.
This question ensures you understand after, too.

## Common mistakes to avoid

| Mistake                          | Do this instead                              |
|----------------------------------|----------------------------------------------|
| Asking for "the whole app"       | One screen or one feature per session        |
| Skipping the explain step        | Always wait for Claude's explanation first   |
| Not committing between tasks     | Commit every working task before the next    |
| Debugging in a new session       | Continue in the same session where it broke  |
| Accepting code you don't understand | Ask Claude to explain every new pattern    |
