# Meeting Brief Coach: design

The CSS follows this file. If the page and this file disagree, this file wins
or it gets changed first.

## The idea

A brief should look like a transcript a coach has marked up: my own words
highlighted, and a note beside each one saying what was good or what to fix and
where that advice came from. Highlighter and pen on paper, not a dashboard.

## Colours

Every colour is a token on `:root` in `css/app.css`. No colour is written
anywhere else.

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--bg` | `#FAFAF7` | `#121513` | page |
| `--surface` | `#FFFFFF` | `#1B1F1C` | cards, inputs |
| `--ink` | `#16201B` | `#ECEFEA` | text |
| `--muted` | `#5C6660` | `#A3ADA6` | secondary text |
| `--line` | `#E1E4DD` | `#2C332E` | borders |
| `--board` | `#0F3D2E` | `#0F3D2E` | the header band and primary buttons (a coach's green board) |
| `--on-board` | `#F4F7F2` | `#F4F7F2` | text on `--board` |
| `--mark` | `#FFE45C` | `#6B5A00` | highlighter behind a quote from my call |
| `--good` | `#1F7A4D` | `#63C08F` | "went well" pen |
| `--fix` | `#C2372B` | `#F0857A` | "to fix" pen, and errors |

Good and fix are never told apart by colour alone: each has its own heading and
a mark in front (a tick or an arrow drawn in CSS).

## Type

- **Geist** (Google Fonts) for everything in the interface: 16px body, 1.55
  line height. Headings 600 weight.
- **Newsreader** italic for quotes from the call, so my own words always look
  different from the coach's.
- **Geist Mono** for small labels like the source type and the date.
- Scale: 13, 16, 20, 28, 40. Nothing else.

## Layout

- One column, 720px wide at most, 16px side padding on a phone.
- Signed out: a short headline, one sentence, the sign-in box. Nothing else.
- Signed in: three sections stacked in the order I use them: **Your coach**
  (sources), **New meeting** (upload or paste), **Briefs** (newest first).
- A brief is a card: meeting type and date at the top, then **Went well**,
  **To fix**, **Next steps**. Each point is two parts: the quote on a
  highlighter mark, and the note under it with the source title in mono.
- A quote my code could not find in the transcript is shown without the
  highlighter and labelled "not found in your transcript".

## Components

- **Buttons:** primary is `--board` with `--on-board` text, 10px radius. A
  disabled button is 50% opacity and says what it is doing ("Reading the
  video…", "Writing your brief…").
- **Inputs:** `--surface`, 1px `--line`, 10px radius, a visible focus ring in
  `--board`.
- **Messages:** errors sit directly under the thing that failed, in `--fix`,
  and say what to do next. No pop-ups and no `alert()`.
- **Source row:** type label in mono (ARTICLE, YOUTUBE, INSTAGRAM, TEXT),
  title, a Remove button.

## States

Every state in PROPOSAL.md has a designed look: signed out, empty ("Your coach
knows nothing yet"), loading a link, loading a brief, in use, invalid link,
invalid transcript, link error, model error with Retry, and a long answer that
was cut off (a line at the end of the brief saying so).

## Phone

Readable at 380px wide: one column, buttons at least 44px tall, no sideways
scrolling. A long source title wraps.
