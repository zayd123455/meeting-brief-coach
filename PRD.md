# Meeting Brief Coach: PRD

Written 1 December 2026 from an interview with my agent, after Professor Li
approved [PROPOSAL.md](PROPOSAL.md) on 30 November. The proposal says what the
app is and lists every state and its test. This file holds the decisions made
since then.

## The person and the need

Me first: I take sales calls for my own projects and interviews for
internships. I save sales advice from articles, YouTube and Instagram and never
go back to it. After a call I want a short brief that says what I did well and
what to fix, using the advice I already chose to trust.

## Decisions

Each one says what the agent recommended and what I decided.

| # | Question | Agent recommended | My decision | Why |
|---|---|---|---|---|
| 1 | What can I add to the coach? | Article links and pasted text only, by Wednesday | **Changed.** Articles, pasted text, YouTube and Instagram | The whole point is that my advice lives on YouTube and Instagram. An article-only coach is not the product |
| 2 | Sign-in | Email and password, Confirm email off | Accepted. This replaces the magic link in my proposal | Professor Li pointed out Supabase's built-in email only reaches my own organisation, so classmates could not sign in at the demo |
| 3 | Who decides the meeting type? | The model | Accepted | One less thing to do after a call. The brief is headed Sales call, Interview or Other |
| 4 | Which advice goes to the model? | A trimmed copy of every source | Accepted. This replaces the passages table and full-text search in my proposal | With a handful of sources the model can pick what fits. Search goes on the Later list until I have enough sources to need it |
| 5 | Granola auto-brief | Later list | **Changed.** In, but only if my current Granola plan already gives API keys and webhooks. If it costs extra, it goes on the Later list | I already pay for Granola. I will not pay more for a class demo |
| 6 | If YouTube or Instagram is not working by Wednesday night | Hide it and record the cut | **Changed.** Submit the link anyway and keep fixing until class on Thursday. The link does not change | The URL is what is due on Wednesday. The demo is Thursday |
| 7 | Built with | Plain HTML, CSS and JavaScript | Accepted, with one condition from me: it has to look great. Vercel and Supabase stay | I have to open my own code on Thursday and explain it. No build step means every file is one I can read |

## What version 1 does

1. Sign up and sign in with email and password. Signed out, a visitor sees
   what the app does and the sign-in box, and nothing else.
2. Build the coach: paste a link (article, YouTube video, Instagram post or
   reel) or paste text. The app reads it and saves a source with a title and a
   type. I can see my sources and remove one.
3. Bring in a meeting: upload a transcript file (.txt, .vtt, .md, up to 1 MB)
   or paste the text.
4. Get the brief: meeting type, three things that went well, three to fix,
   each with a quote from my call and the source it came from, then next steps.
   A point with no matching source says "general advice".
5. Briefs are saved and listed, newest first.

## Rules the app must keep

- A quote in a brief must be words that are really in the transcript. My code
  checks every quote against the transcript and marks any that it cannot find.
- A source named in a brief must be one of my sources. My code checks the name.
- No key in the repo or in the page. The page calls my own functions on
  Vercel, and those hold the keys.
- Every table has Row Level Security: a person sees only their own rows.
- My functions only work for a signed-in person, so nobody can use my model
  key from outside.

## Build order

So there is always a working live link:

1. Sign-in and the signed-out page, deployed.
2. Sources from article links and pasted text.
3. The brief, with every state from the proposal.
4. YouTube links.
5. Instagram links.
6. Granola, if decision 5 allows it.

## Later list

Ideas that came up and are not in version 1:

- Full-text search over passages, once there are too many sources to send whole
- Emailing the brief (needs Resend and a sending domain)
- Granola for other people's accounts, not only mine
- A way to correct the meeting type and write the brief again
- A browser extension that adds the page I am on as a source
- A domain of my own
- A starter pack: one button on the empty coach that adds a few short advice
  notes (the STAR method, questions to qualify a prospect), clearly labelled as
  starter notes, so a new person can get a first brief without hunting for
  links. My idea on 1 Dec, to build after my first test run

## Scope changes

Recorded here with the date when something moves between version 1 and the
Later list.

- 1 Dec: YouTube and Instagram both go through one transcript service
  (Supadata) with one key, not Supadata plus an Apify scraper as my proposal
  guessed. Its transcript endpoint reads Instagram reels too, and its metadata
  endpoint gives the title and the caption. One key to set and one bill to
  watch. A post with no speech is saved from its caption alone.
- 1 Dec: full-text search and the emailed brief moved from the proposal's
  features to the Later list (decision 4, and email needs a domain).
