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

<!-- Filled in after the final run on the live link. -->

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
