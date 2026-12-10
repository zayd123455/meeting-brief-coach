# Meeting Brief Coach

A coach that learns from links you give it and turns any meeting transcript into a brief. Final project for OIM3690.

**Live:** https://meeting-brief-coach.vercel.app

The plan is in [PROPOSAL.md](PROPOSAL.md), the decisions since then are in [PRD.md](PRD.md), the look is in [DESIGN.md](DESIGN.md), and the rules for my agent are in [AGENTS.md](AGENTS.md).

## The person and the need

The person is me, Zayd. I take sales calls for my own projects and interviews for internships. I save sales advice from articles, YouTube and Instagram all the time and never go back to it. I record my calls, but the summary only says what happened, not what I should have done differently.

The need: right after a call, a short brief that says what I did well and what to fix, using the advice I already chose to trust. And before the next call, a reminder of what went wrong last time.

## What it does

- **Coach:** I paste a link to an article, a YouTube video or an Instagram post, or paste text. The app reads it and saves it as a source. Twenty starter sources (real articles and videos on sales calls and interviews) are built in, each with an on/off switch.
- **Briefs:** I paste or upload a transcript (.txt, .vtt or .md, up to 1 MB). The AI decides what kind of meeting it was (Sales call, Interview or Other) and writes what went well, what to fix and the next steps. Every point quotes my call and names the source the advice came from. My code checks that each quote is really in the transcript and that each source is really one of mine. Each brief gets its own page that fits on one laptop screen, and can be printed to PDF.
- **Prep:** I describe my next meeting in one box and get a to-do list, questions to ask, and "watch for" reminders built from the mistakes my past briefs found in the same kind of meeting.

Everything is saved per person behind an email and password sign-in.

## How to use it

1. Open the live link and create an account with your email and a password.
2. **Coach** tab: paste a link to advice you trust and press Add, or leave the 20 starters on.
3. **Briefs** tab: paste a transcript, upload a file, or pick one from *Use a sample transcript*. Press **Write my brief**. After about 20 seconds you land on the brief's page.
4. **Prep** tab: describe your next meeting, or pick one from *Use a sample meeting*, and press **Write my prep notes**.
5. Press **Print** on a brief or a prep note to save it as a PDF.

## What I learned

<!-- DRAFT, Zayd: rewrite this in your own words. Keep only what you can talk about. -->

- **Check the AI's answer in code, not just in the instructions.** Telling the model "only quote the transcript" was not enough. The code now checks every quote against the transcript, every source title against my list, and every Prep reminder against the kind of meeting.
- **Read the error before guessing.** YouTube links failed on the live site. I made the function return the service's real error, and it turned out to be the free plan allowing one request a second, while my code sent two at once.
- **Supabase does not give a new table to signed-in users by itself.** My policies were right, but saving a source failed until I added a `grant` for authenticated users.
- **Using it changed the plan.** After my first real run, the content of a brief was fine but reading it was not, so every brief got its own page (decisions 16 to 18 in PRD.md). Most of my decisions in PRD.md are ones where I changed what the agent recommended.

## Built with

- **supabase-js 2.45.4**, loaded from jsDelivr: sign-in, and saving and reading each person's sources, briefs and prep notes.
- **Geist** (Google Fonts): the interface text.
- **Newsreader** (Google Fonts): headings, and quotes from your own call in italic, so your words look different from the coach's.
- **OpenRouter** (an outside service, called only from `api/brief.js` and `api/prep.js`): the AI model. Its key lives in Vercel as `OPENROUTER_API_KEY`.
- **Supadata** (an outside service, called only from `api/_video.js`): gets the transcript and title of a YouTube video or an Instagram post. Its key lives in Vercel as `SUPADATA_API_KEY`.

No framework and no build step: plain HTML, CSS and JavaScript, with functions on Vercel.

## Tests

**Run on 10 December 2026, on the live link, after my last change to the code** (commit 2221eca, the Prep fix below). Earlier runs on 9 and 10 December found the problems listed at the end, which I fixed before this run. Every test ran in a fresh browser with no saved sign-in, the same as a private window, signed up as a brand-new test account. My agent wrote a script that clicks through each test, and I read the results and the screenshots. Every test from PROPOSAL.md and PRD.md is here.

Two kinds of test could not be done for real, so they were faked on purpose, as PRD.md says: the AI being busy, out of credit or giving an unusable answer (the reply from my function was swapped for that error), and being offline (the browser was set offline).

### From PROPOSAL.md

| Test | Result | What happened |
|---|---|---|
| Signed out | Pass | The sign-in box and what the app does. No sources, no briefs |
| Empty | Pass, wording changed | Coach says "Your coach knows nothing yet" with the link box. The old hint on the New brief box ("a brief works better with a few sources") was replaced by the coach line from the user test (decision 23) |
| Loading, adding a link | Pass | "Reading the video…" with Add disabled, then the video appeared in the list with its real title. An article link showed "Reading the page…" and was saved as "Mastering the talk-to-listen ratio in sales calls" |
| Loading, a brief | Pass | "Writing your brief…" with the button disabled |
| In use | Pass, one difference | A brief headed "Sales call", every point with a quote and a source, then next steps. It had 3 to fix and 1 went well, not 3: the instructions say "at most 3", so the AI does not pad a point that is not there. That transcript is a call that mostly went badly |
| Invalid input, link | Pass | `hello` and a PDF link both gave "That is not a link I can read. Try an article, a YouTube video or an Instagram post." Nothing saved |
| Invalid input, transcript | Pass | Empty file: "That file is empty." An image: "That file is not a transcript. Use a .txt, .vtt or .md file." Over 1 MB: "That file is over 1 MB. Use a smaller transcript." Nothing sent to the AI |
| Error, a link | Pass | A page that answers 404 gave "Could not read that page." The list stayed the same. A private Instagram post was not tried: I do not have one to test with |
| Error, the model | Pass | Offline: "You're offline. Check your connection, then press Retry. Your transcript is kept." Back online, Retry wrote the brief. (Decision 22 replaced the proposal's one message with one per cause) |
| Long answer | Pass | A 73,000-character transcript: the brief kept its shape and said "Your transcript was very long, so only its first 60,000 characters were used." A reply cut off by the AI's own limit never happened, so that message was not seen |
| Granola, both tests | Not built | Cut on 9 December: Granola's API needs its $14 Business plan (PRD.md, Scope changes) |

### AI test inputs from PROPOSAL.md (run again because the instructions changed)

| Input | Result | What the brief said |
|---|---|---|
| Sales call, never asks about budget | Pass | "You agreed to filming, email, and more without checking budget or scope. Ask how he's paid for similar help before and who controls spending…", citing my own source on asking about budget |
| Interview, rambling answer | Pass | Headed Interview: "Your first behavioral answer ran long and buried the result", quoting the start of the answer, citing the STAR-style starters |
| Group project meeting | Pass | Headed "Other", a short brief, every source "General advice", no sales advice |
| No source that fits (all starters off) | Pass | All six points said "General advice" |

### From PRD.md

| Test | Result | What happened |
|---|---|---|
| Starters | Pass | 20 rows, all on, each with a type, a title and a link |
| Starter off | Pass | Still off after a reload. A brief written after switching off the four starters an earlier brief used named none of them. (The test flagged one, but that title was my own gong.io article, which has the same title as a starter) |
| Tabs | Pass | Prep still showing after a reload |
| Print | Pass | Only the brief, on white, with no band or buttons |
| Prep, empty | Pass | The box and "No prep notes yet" |
| Prep, invalid | Pass | Empty, and 19 characters: "Tell us a bit more about the meeting first." Nothing sent |
| Prep, loading | Pass | "Writing your prep notes…" with the button disabled |
| Prep, in use | Pass | 5 to do (each with a source), 5 questions, 3 watch-for points from past briefs. Before the fix below, this failed with "The AI's answer was unusable" |
| Prep, error | Pass | Offline: "You're offline. Check your connection, then press Retry. What you typed is kept." Retry wrote the notes |
| Brief page | **Fail** | Its own page with title, type, date and the three groups side by side, but not on one screen: at 1440×900 it scrolls about 210px. I designed it with short sample notes, and real AI notes are longer. Left as it is for now |
| Brief page, back | Pass | All briefs and the browser's back button both go back to the cards |
| Brief page, reload | Pass | The same brief again |
| Brief page, not found | Pass | "That brief was not found." with a link back |
| After writing | Pass | It switched to the new brief's page |
| Brief page, phone | Pass | At 380px: To fix, Went well, Next steps stacked, no sideways scrolling |
| Sample transcript | Pass | "Sample loaded. Press Write my brief." The brief was titled "Sample: Sales call, never asks about budget" |
| Sample, then my own | Pass | Titled "Pasted transcript" |
| Source links | Pass | Starter and article titles after "From:" are links that open in a new tab |
| Source with no link | Pass | "General advice" and a pasted-text source are plain text |
| Error, offline | Pass | See Error, the model above. Same for Prep. In the last full run the brief side once stayed on the offline message after Retry; I ran it twice more by itself and both times Retry wrote the brief in about 5 seconds, as in the two runs before |
| Error, AI unusable | Pass (faked reply) | "The AI's answer was unusable." with Retry |
| Error, AI busy or out of credit | Pass (faked reply) | "The AI is busy right now." with Retry, and "The AI key has run out of credit." saying Retry will not help |
| Prep keeps to the kind of meeting | Pass | With sales-call briefs saved, interview prep had no sales advice. Its watch-for points came only from past interviews, for example "Avoid long first answers that bury the result" |
| Sample meeting | Pass | The box filled and "Sample loaded. Press Write my prep notes." showed |
| Coach first (user test) | Pass | Tabs read Coach, Briefs, Prep, with Briefs showing |
| Coach line, new account | Pass | "Your coach is using 20 starter sources and none of your own advice yet." Train your coach opens Coach |
| Coach line, after adding | Pass | "Your coach is using 1 source of your own and 20 starter sources." |
| Coach line, starter off | Pass | "Your coach is using 19 starter sources…" |
| Coach line, nothing on | Pass | "Your coach knows nothing yet." |

Also checked: sign-out brings back the signed-out page and stays after a reload; signing back in brings back the briefs; no sideways scrolling at 390px on any tab; no errors in the console apart from the ones the tests caused on purpose.

**Found and fixed while testing:**

- Prep said "The AI's answer was unusable" on about half of sales-call preps: 2 of 4 calls to the live function failed. My check threw away the whole answer when one small part was off. Now it drops only the broken part, accepts the meeting type in any capitals, and asks the AI once more before giving up ([2221eca](https://github.com/zayd123455/meeting-brief-coach/commit/2221eca)). After the fix, 11 of 12 calls worked; the one that did not showed the error with Retry.
- The request to the video service in `api/_video.js` was not inside its own try/catch and did not check `response.ok` ([e53e4b2](https://github.com/zayd123455/meeting-brief-coach/commit/e53e4b2)).
- After reading the AI Code Review deck, I found `fail()` written twice, once in `api/brief.js` and once in `api/prep.js`. I added a rule to AGENTS.md first ([a6d7682](https://github.com/zayd123455/meeting-brief-coach/commit/a6d7682)), then kept one copy ([087dea0](https://github.com/zayd123455/meeting-brief-coach/commit/087dea0)).

**Found, not fixed:** one quote was marked "not found in your transcript" because the AI dropped a comma ("Dolores, has opinions" became "Dolores has opinions"). My quote check is strict on punctuation, so it can flag a quote that is almost exact. I would rather it flag too much than show a quote I never said.

Also found: an image renamed to end in .txt gets past the file check, because the check looks at the name and the size, not what is inside. The AI would get nonsense and say so. Not fixed.

## User test

- **Who tried it:** Naqib, on the live link on 9 December, signed in to my account, while I watched without helping.
- **What they tried:** writing briefs from his own transcripts, then Prep. Apart from the problem below, everything went smoothly.
- **Where they got stuck:** he went straight to the New brief box and uploaded his transcripts. He did not know he could train the coach with his own advice first. Coach was the last tab, and nothing on the New brief box pointed to it, so his briefs only used the starter sources.
- **Something I did not change:** he did not trust a site he had never seen with his email and a password, so he used my account. That is fair for a class project with no name behind it, and nothing in the app can fix it, so I left it.
- **What I changed:** Coach is now the first tab, and the New brief box has a line saying what the coach is using ("Your coach is using 20 starter sources and none of your own advice yet.") with a **Train your coach** button. The app still opens on Briefs, because pasting a transcript is still the main thing people come to do. I wrote it into PRD.md first as decision 23 with its tests ([60acb9e](https://github.com/zayd123455/meeting-brief-coach/commit/60acb9e)), then changed the code: [08cc8e4](https://github.com/zayd123455/meeting-brief-coach/commit/08cc8e43e860dfd37e5ec13b8989f5d9c4849321).

## The required question

**Pick one piece of AI output you did not accept as-is.**

The Prep instructions my agent wrote in `api/prep.js` told the model that every "watch for" reminder had to be built from one of my past "to fix" points, and the page sent the to-fix points from my last three briefs with no meeting type. My last briefs were sales calls, so when I asked Prep about an interview with McKinsey, its "watch for" list reminded me of mistakes from my sales calls, which made no sense for an interview.

**What I changed:** first I wrote the rule into PRD.md ([de76470](https://github.com/zayd123455/meeting-brief-coach/commit/de76470)): Prep only reminds me of past mistakes from the same kind of meeting. Then the fix ([4aaa76e](https://github.com/zayd123455/meeting-brief-coach/commit/4aaa76e)): each past point is sent with its meeting type, the model must say what kind of meeting the next one is and which past point each reminder came from, and `checkPrep()` drops any reminder whose past point is from a different kind of meeting. I did not trust the instructions alone, because the instructions were what went wrong the first time.

**How I knew:** I read the prep notes and the reminders were sales advice for an interview. The test I added to PRD.md ("Prep keeps to the kind of meeting") is in ## Tests above.
