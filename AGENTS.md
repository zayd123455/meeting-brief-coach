# Rules for the agent on this project

Read PROPOSAL.md, PRD.md and DESIGN.md before changing anything.

## What this is

Meeting Brief Coach: plain HTML, CSS and JavaScript pages, functions in
`api/` on Vercel, and Supabase for sign-in and data. No framework and no build
step. I have to open any file at my demo and explain it.

## Always

- One piece at a time, in the build order in PRD.md. Stop after each piece and
  say what changed and how to check it on the page.
- If an idea is not in PRD.md, put it on the Later list there. Do not build it.
- Every `fetch` sits inside `try/catch` and checks `response.ok` before
  reading the body.
- Every state in PROPOSAL.md must look the way it is described there. Do not
  merge two states into one message.
- Colours, type sizes and spacing come from the tokens in DESIGN.md. No colour
  values outside `:root` in `css/app.css`.
- Pin the exact version of anything loaded from a CDN, and name it in the
  README with the job it does.
- Before writing a function, search the repo for one that already does the
  job. The helpers `api/brief.js` and `api/prep.js` share live in
  `api/brief.js` and are imported, never copied. (Added 10 December: a review
  found `fail()` written twice, once in each file.)
- A number that sets a limit (how many, how long, how big) is a named `const`
  at the top of its file, with a comment saying what it limits.

## Never

- Never put a key, token or password in the repo, in the page, or in a commit
  message. Keys live only in Vercel's settings. The Supabase anon key is the
  one exception, because it is made to be public.
- Never let a function in `api/` answer someone who is not signed in. Check
  the Supabase session token first.
- Never show a quote in a brief as if it were mine unless the code found those
  words in the transcript. Never show a source title that is not one of the
  user's sources.
- Never create a table without Row Level Security and a policy that limits
  rows to `auth.uid()`.
- Never use `alert()`, `confirm()` or `innerHTML` with text that came from a
  user, a web page or the model. Use `textContent`.
- Never deploy. I run the Vercel deploy and I push to GitHub.

## The model

- The instructions for the model live in one place, `api/brief.js`. When they
  change, run the four AI test inputs in PROPOSAL.md again.
- Ask the model for JSON in a fixed shape and check the shape before using it.
  If the reply was cut off, say so on the page.

## Commits

Small, one piece each, with a message that says what the page can do now that
it could not do before.
