# Meeting Brief Coach: proposal

## The three ideas

1. **Meeting Brief Coach**, for anyone who takes sales calls or interviews:
   you build a coach by giving it links to advice you trust (articles, YouTube,
   Instagram), and after each meeting it gives you a brief on how it went,
   using that advice.
2. **Gift card writer**, for someone sending a gift: it asks who the gift is
   for, a memory with them and what they want them to know, and drafts a short
   message in their voice.
3. **Reading quiz coach**, for a student with a weekly novel quiz: they paste
   the chapter summary and it quizzes them on small details, the way our
   professor does.

## Why not the other two

- **Gift card writer:** the data is three sentences the user types, so the model
  does all the work and my code works out nothing. I also send a card a few
  times a year, so I would not use it enough to find what is wrong with it.
- **Reading quiz coach:** a chapter summary does not have the small details or
  the page numbers the quiz asks about. Those are only in the book, and I cannot
  fetch the text of a book that is still in copyright.

## What I am building

A coach that learns from links I give it and turns any meeting transcript into
a brief: what kind of meeting it was, what went well, what to fix with the
advice it came from, and the next steps.

## Who it is for

It is for the public: anyone with sales calls or interviews who already follows
advice online but never applies it to their own calls. The first user is me. I
take sales calls for my own projects and interviews for internships, I save
sales advice from YouTube and Instagram all the time, and I never go back to
it. I record my calls in Granola, and its summary says what happened, not what
I should have done differently.

## What the user does

1. Signs in with their email (a magic link, no password).
2. **Builds the coach:** pastes a link (an article, a YouTube video or an
   Instagram post or reel). The app reads it and adds it to their knowledge
   base. They see a list of their sources with a title and a type, and can
   remove one.
3. **Brings in a meeting:** uploads a transcript file (.txt, .vtt or .md, which
   Granola, Zoom, Fathom and Otter all export) or pastes the text.
4. **Gets the brief:** the meeting type (sales call, interview or other), three
   things that went well, three things to fix, each with a quote from the call
   and the source in their knowledge base it came from, and next steps. Briefs
   are saved in a list.
5. **Granola, without lifting a finger:** when a Granola meeting ends and its
   summary is ready, the brief is made on its own and emailed to them.

## Data

- **Supabase**, with Row Level Security on every table so each person sees only
  their own rows:
  - `sources`: url, type (article, youtube, instagram), title, the text, added at
  - `passages`: each source cut into short passages, with a full-text search
    column, so a brief sends the model only the passages that match the meeting
  - `briefs`: meeting title, where it came from (upload, paste, Granola), the
    transcript, the brief, made at
- **Fetched**, through my own functions on Vercel, which hold every key:
  - articles: the page itself, with the text pulled out
  - YouTube: a transcript service (Supadata or an Apify actor)
  - Instagram: an Apify scraper, for the caption, and the transcript of a reel
  - the model: OpenRouter, with the class key while I build
  - Granola: its API and a `note.generated` webhook
  - email: Resend
- No key in the repo. Every key lives in Vercel's settings.

## Features

1. Add a link from an article, YouTube or Instagram, and it becomes part of the
   coach, with the list of sources to check or remove
2. Upload or paste a meeting transcript and get a brief
3. Every point in the brief quotes the call and names the source it came from,
   so I can check it was not made up
4. Briefs saved per person, behind an email sign-in
5. Granola: when a meeting's summary is ready, the brief is emailed on its own

## States and their tests

| State | Test: what I do | What I should see |
|---|---|---|
| Signed out | Open the live link in a private window | What it does, and a sign-in box. No sources, no briefs |
| Empty | Sign in for the first time | "Your coach knows nothing yet": a box to add a first link, and the upload box saying a brief works better with a few sources |
| Loading, adding a link | Paste a YouTube link and press Add | "Reading the video…" and the Add button disabled, then the source appears in the list |
| Loading, a brief | Upload a transcript | "Writing your brief…" with the upload button disabled |
| In use | Add three sources, upload a sales call transcript | A brief headed "Sales call" with three good points and three to fix, each with a quote and a source title, then next steps. It appears at the top of my briefs |
| Invalid input, link | Paste `hello` or a link to a site it does not read (e.g. a PDF) | "That is not a link I can read. Try an article, a YouTube video or an Instagram post." Nothing is saved |
| Invalid input, transcript | Upload an empty file, an image, or a file over 1 MB | A message under the box saying which, and nothing is sent to the model |
| Error, a link | Add a link to a page that answers 404, or a private Instagram post | "Could not read that page." The rest of the list stays as it was |
| Error, the model | Upload a transcript with DevTools set to Offline, or while the key has run out | "Could not write the brief right now. Your transcript is kept, try again." with a Retry button |
| Long answer | Upload a two-hour transcript | The brief stays in its shape and ends cleanly; if the reply was cut off by the token limit, it says so instead of stopping mid-sentence |
| Granola | End a Granola meeting with the webhook on | An email with the brief within a few minutes, and the brief in my list marked "from Granola" |
| Granola, a fake call | Send the webhook address a request with no valid signature | It is refused with 401 and no brief is made |

### Inputs for the AI feature, and what a good reply must contain

Run these again whenever the instructions change:

- **A sales call where I never ask about budget**, with a source on
  qualifying prospects in the knowledge base: the brief must name the missing
  budget question and cite that source.
- **An interview where I ramble for two minutes on one answer**, with a source
  on the STAR method: the brief must say the answer had no clear result and
  quote where it lost the thread.
- **A transcript with nothing to do with sales or interviews** (a group project
  meeting): it must say "Other", give a short brief, and not invent sales
  advice.
- **A knowledge base with no source that fits**: every point to fix must say
  "general advice" instead of naming a source that does not say it.

## What I do not know yet

I tried the risky parts on 11/19 before writing this:

- **Articles:** a plain fetch works on open pages (a Wikipedia article gave
  12,000 characters of clean text). Paywalled pages and pages that answer 404
  give nothing, so they need the error state.
- **YouTube:** the caption link inside a YouTube page now comes back empty.
  YouTube blocks direct fetching, so I need a transcript service with a key. I
  do not know yet which one's free tier is enough, and free tiers I have seen
  are 25 to 100 videos a month.
- **Instagram:** a public profile shows a login wall and no post text. An Apify
  scraper can read captions and reels, but it costs credits per run. I do not
  know how much one reel costs, or whether a reel's speech comes with it or
  needs its own transcription.
- **Granola:** it has an API and webhooks. A `note.generated` event fires when a
  meeting's first summary is ready, and the payload holds only the note id, so
  my function then fetches the note and its transcript. Requests are signed
  (Standard Webhooks, HMAC-SHA256) and I must check the signature. API keys
  and webhooks need a Granola **Business** plan, $14 a month. I do not know
  yet whether I will pay for it, and v1 connects only my own Granola account.
  Other users upload their transcripts.
- **The model:** the class key allows one model and no embeddings, so matching
  passages uses Postgres full-text search instead of vector search. I do not
  know how well keyword search finds the right advice for a call, or how many
  passages fit in one request before it gets slow or expensive. The class key
  is shared by everyone, $10 in total, so I need my own key with a credit limit
  before the demo.
- **Email:** whether Resend's free tier can send to any address without a
  domain of my own.
- **Sign-in:** Supabase Auth with a magic link, which we start in class on
  11/19. I have not used it yet.
