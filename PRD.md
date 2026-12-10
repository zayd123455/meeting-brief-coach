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

## Second interview, 2 December

After my first test run on the live link I asked for more, and the agent
interviewed me again.

| # | Question | Agent recommended | My decision | Why |
|---|---|---|---|---|
| 8 | Where do the 20 starter sources come from? | Twenty short notes written by the agent | **Changed.** Real articles and YouTube videos found on the web | A coach built on real, named advice is the product. Each starter keeps its real title and link, with a short summary note in our own words as the text the model reads. We do not copy the article into the repo |
| 9 | How do starters behave? | Built in, each with an on/off switch | Accepted | A new person gets a first brief without hunting for links, and can switch off advice they do not trust. My own sources are listed above them |
| 10 | The scrolling | Three tabs: Briefs, Prep, Coach | Accepted. This replaces the two columns | One thing on screen at a time. The coach column could not hold 20 sources |
| 11 | Downloading a brief | A text file and Print | **Changed.** Print to PDF only | One button. A PDF is what I would send or keep |
| 12 | What Prep asks for | Four small fields | **Changed.** One free-text box: "Tell us about your next meeting" | Faster before a call. I will not fill in a form |
| 13 | What Prep is built from | My switched-on sources and the "to fix" points of my recent briefs | Accepted | Reminding me of my own past mistakes is what makes it a coach |
| 14 | Are prep notes kept? | Saved in a list, printable | Accepted | I want them on my phone right before the call |
| 15 | What must work by tonight? | Tabs, starters and print tonight; Prep by the demo | **Changed.** Build all of it today and see how far we get | It was just past midnight. There is a whole day |

### What this adds to version 1

6. Twenty starter sources, built in, each with a switch. Switches are
   remembered on this device.
7. Three tabs: Briefs, Prep, Coach.
8. A source shows what it is (ARTICLE, YOUTUBE, INSTAGRAM, TEXT, STARTER) and
   its real title: a YouTube source is named after the video.
9. Print a brief or prep notes, laid out as one clean page to save as a PDF.
10. Prep: I describe my next meeting in one box and get notes built from my
    sources and from what my past briefs told me to fix. Saved, newest first.

### New states and their tests

These add to the table in PROPOSAL.md.

| State | Test: what I do | What I should see |
|---|---|---|
| Starters | Sign in with a new account, open Coach | "Starter sources", 20 rows, all switched on, each with a type, a title and a link |
| Starter off | Switch one starter off, reload | It is still off. A brief written now never names it as a source |
| Tabs | Click Prep, then reload the page | The Prep tab is still the one showing |
| Print | Open a brief, press Print | The print preview shows only that brief on a clean page, with no buttons |
| Prep, empty | Open Prep for the first time | The box, and "No prep notes yet" |
| Prep, invalid | Press Write my prep notes with an empty box, or fewer than 20 characters | "Tell us a bit more about the meeting first." Nothing is sent |
| Prep, loading | Describe an interview and press the button | "Writing your prep notes…" with the button disabled |
| Prep, in use | The same, with two past briefs saved | Notes with what to do, questions to ask, and "watch for" points that come from my past briefs. Each "to do" names a source or says general advice |
| Prep, error | The same with DevTools set to Offline | "Could not write your prep notes right now. What you typed is kept, try again." with Retry |

## Third round, 2 December (evening)

After using the live app, the content of a brief was right but reading one
was not: a brief was one long sheet under the input box, and the newest one
pushed everything else down.

| # | Question | Agent recommended | My decision | Why |
|---|---|---|---|---|
| 16 | How do I read a brief? | Keep each brief as a folding sheet in the list | **Changed.** Every brief gets its own page, laid out to fit on one screen: To fix, Went well and Next steps side by side | I want to see the whole result at a glance, not scroll a sheet |
| 17 | What is the Briefs tab then? | The input box and the folding sheets | **Changed.** A short New brief box, then my briefs as cards: type, date, title, how many went well and to fix, and the first thing to fix | The list is for finding a brief; the page is for reading it |
| 18 | What happens after I write a brief? | It appears at the top of the list | **Changed.** I am taken straight to its page | The brief is what I came for |
| 20 | Can I open the advice a point came from? | Show the source's title only | **Changed.** The title in "From:" is a link to the article or video, opening in a new tab. Pasted text, and a source I have since removed, stay plain text | Checking the advice is the point of naming it. One click, not a search |
| 21 | Demoing Prep | Type a meeting description live | **Changed.** A "Use a sample meeting" dropdown on the Prep box, like the transcripts: four made-up next meetings (two sales calls, two interviews) that fill the box | Typing a paragraph in front of the class wastes the demo |
| 22 | When writing a brief or prep notes fails | One message for every failure | **Changed.** Say what went wrong: offline, signed out, the AI busy, the AI key out of credit, the AI's answer unusable, or written but not saved. Each as a short headline and one line saying what to do, in an error box, with Retry. The server says which (`model_busy`, `model_no_credit`, `model_error`) | "Something went wrong" tells me nothing. Offline means check my wifi; out of credit means Retry will not help |
| 19 | Demoing on the classroom computer | Keep the separate Sample transcripts page | **Changed.** A "Use a sample transcript" dropdown on the New brief box itself. Picking one puts it in the box (and on the clipboard), and the brief is titled after the sample | On a shared computer I should not have to open another page, copy and paste. One pick, one click |

### New states and their tests (third round)

| State | Test: what I do | What I should see |
|---|---|---|
| Brief page | Click a brief card | Its own page (the address ends in #brief/ and its id): title, type, date, then To fix, Went well and Next steps side by side, all on one screen on a laptop |
| Brief page, back | Press All briefs, or the browser's back button | The Briefs tab, with the cards |
| Brief page, reload | Reload on a brief page | The same brief again |
| Brief page, not found | Change the id in the address to one that does not exist | "That brief was not found." with a link back to All briefs |
| After writing | Write a brief from a sample transcript | When it is saved, the page switches to the new brief's page |
| Brief page, phone | Open a brief at 380px wide | The three groups stack: To fix, Went well, Next steps. No sideways scrolling |
| Sample transcript | Pick "Sales call: never asks about budget" from Use a sample transcript | The transcript appears in the box and "Sample loaded. Press Write my brief." shows under it. The brief made from it is titled "Sample: Sales call, never asks about budget" |
| Sample, then my own | Pick a sample, then paste or type my own text over it | The brief is titled "Pasted transcript", not after the sample |
| Source links | Open a brief whose points name a starter source and one of my article links | Each of those titles after "From:" is a link; clicking it opens the article or video in a new tab |
| Source with no link | Open a brief that names a pasted-text source, or "General advice" | Plain text, not a link |
| Error, offline | Set DevTools Network to Offline, then Write my brief (or my prep notes) | An error box: "You're offline." and "Check your connection, then press Retry. Your transcript is kept." Set it back to No throttling, press Retry: the brief is written |
| Error, AI unusable | (Tested with a fake reply) the brief function answers model_error | "The AI's answer was unusable." and "This happens now and then: press Retry. Your transcript is kept." |
| Error, AI busy or out of credit | (Tested with a fake reply) the function answers model_busy, or model_no_credit | "The AI is busy right now." with Retry, or "The AI key has run out of credit." saying Retry will not help until the key is topped up |
| Prep keeps to the kind of meeting | With sales-call briefs as my most recent ones, ask Prep about an interview | No reminder or to-do about budget, scoping or closing a sale. "Watch for" only has points from past interviews, or is empty |
| Sample meeting | On Prep, pick "Sales call: second call with a gym owner" from Use a sample meeting | The description fills the box and "Sample loaded. Press Write my prep notes." shows under it |

## User test, 9 December

Naqib used the live link while I watched, without my help. He went straight
to the New brief box and uploaded his transcripts. He did not know he could
train the coach with his own advice: Coach was the last tab, and nothing on
the New brief box pointed to it.

| # | Question | What the test showed | My decision | Why |
|---|---|---|---|---|
| 23 | Where does a new person learn they can train the coach? | Naqib never opened Coach, so his briefs used only the starters | Coach becomes the **first** tab (Coach, Briefs, Prep), and the New brief box shows a line saying what the coach is using, with a **Train your coach** link. The app still opens on Briefs | Training the coach is what makes it yours, so it should come first. Pasting a transcript is still the main thing people come to do, so that is where they land |

### New states and their tests (user test)

| State | Test: what I do | What I should see |
|---|---|---|
| Coach first | Sign in | The tabs read Coach, Briefs, Prep, and Briefs is the one showing, with the New brief box |
| Coach line, new account | Sign in with a new account, open Briefs | Above the box: "Your coach is using 20 starter sources and none of your own advice yet." and a Train your coach link. Clicking it opens the Coach tab |
| Coach line, after adding | Add one source on Coach, then open Briefs | "Your coach is using 1 source of your own and 20 starter sources." |
| Coach line, starter off | Switch one starter off, then open Briefs | The line says 19 starter sources |
| Coach line, nothing on | Switch every starter off with no sources of my own | "Your coach knows nothing yet." with the Train your coach link |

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
- Prep only reminds me of past mistakes from the same kind of meeting. Each
  past point is sent with its meeting type; the model must say what kind of
  meeting the next one is and which past point each reminder came from, and
  my code drops any reminder built from a different kind of meeting. Added 3
  December, after prep notes for an interview told me a sales-call lesson.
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
- Granola: a brief made on its own when a meeting ends (needs the Business plan), for my account and then other people's
- A way to correct the meeting type and write the brief again
- A browser extension that adds the page I am on as a source
- A domain of my own
- Remembering starter switches in my account, not only on this device
- Renaming a source

## Scope changes

Recorded here with the date when something moves between version 1 and the
Later list.

- 9 Dec: Granola is cut from version 1 (decision 5). Its API keys and webhooks
  need the Business plan, $14 a month, and my plan does not include them.
  The two Granola tests in PROPOSAL.md are not run. Granola is on the Later
  list.
- 9 Dec: after the user test, Coach moves to the first tab and the New brief
  box says what the coach is using (decision 23).
- 3 Dec: source titles in a brief link to the source (decision 20), and Prep
  gets four sample meetings (decision 21).
- 3 Dec: the sample transcripts move onto the New brief box as a dropdown
  (decision 19). The demo/ page stays for anyone with the link.
- 2 Dec (evening): a page per brief and brief cards in the Briefs tab
  (decisions 16 to 18). The folding sheets in the list are gone; Prep keeps
  its sheets.
- 2 Dec: added a Sample transcripts page (demo/): ten made-up meetings a
  student might have, each loaded into New meeting with one click, so the
  brief can be shown in class without a real recording. Every name and
  company in them is invented and each file says so on its first line.
- 2 Dec: the starter pack moved from the Later list into version 1, as 20 real
  sources (decision 8). The Prep tab is new scope (decisions 12 to 14). The
  two-column layout became three tabs (decision 10).
- 1 Dec: YouTube and Instagram both go through one transcript service
  (Supadata) with one key, not Supadata plus an Apify scraper as my proposal
  guessed. Its transcript endpoint reads Instagram reels too, and its metadata
  endpoint gives the title and the caption. One key to set and one bill to
  watch. A post with no speech is saved from its caption alone.
- 1 Dec: full-text search and the emailed brief moved from the proposal's
  features to the Later list (decision 4, and email needs a domain).
