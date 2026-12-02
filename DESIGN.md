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
| `--shadow` | `rgba(22, 32, 27, 0.12)` | `rgba(0, 0, 0, 0.45)` | the shadow under a sheet of paper |

Good and fix are never told apart by colour alone: each has its own heading and
a mark in front (a tick or an arrow drawn in CSS).

## Type

- **Newsreader** (Google Fonts), a serif. Upright for the big headline, the
  section headings and brief titles. Italic for quotes from the call, so my own
  words always look different from the coach's.
- **Geist** for everything you operate: labels, buttons, inputs, notes.
  16px body, 1.55 line height.
- **Geist Mono** for small labels: the source type, the meeting type, dates.
- Scale: 13, 16, 20, 28, 40, and 64 for the signed-out headline only.

## Layout

Changed on 1 December after I saw the first live page: one narrow column of
identical boxes looked like a form, not like the idea above.

- **Signed out:** a full-width `--board` green block, like a coach's board.
  Left: the headline in Newsreader, one sentence, and the sign-in box. Right:
  one example brief on a sheet of paper, tilted a little, labelled "Example",
  so a visitor sees what they will get before signing in. On a phone the paper
  goes under the sign-in box.
- **Signed in, wide screens:** two columns, 1120px at most. A 340px left
  column, **Your coach**, stays in view while the page scrolls: it is the
  shelf of advice. The main column is **New meeting** and then **Briefs**.
- **Signed in, phone:** one column in the order I use them: coach, new
  meeting, briefs. 16px side padding.
- **A brief is a sheet of paper:** meeting type as a small mono tag, the title
  in Newsreader, the date. Each point is a row: my quote on the left on a
  highlighter mark, and on the right, in the margin, the coach's note with the
  source it came from. On a phone the note goes under the quote. Next steps
  are a checklist.
- A quote my code could not find in the transcript is shown without the
  highlighter and labelled "not found in your transcript".

## Components

- **Buttons:** primary is `--board` with `--on-board` text, 10px radius, 44px
  tall. A disabled button is 50% opacity and says what it is doing ("Reading
  the page…", "Writing your brief…"). While a form is working, a thin bar
  moves along its bottom edge.
- **Inputs:** `--surface`, 1px `--line`, 10px radius, a visible focus ring in
  `--board`. The link box and its Add button sit on one row.
- **Paste text** is folded away under "Paste text instead" until I open it.
- **Messages:** errors sit directly under the thing that failed, in `--fix`,
  and say what to do next. No pop-ups and no `alert()`.
- **Source row:** type label in mono (ARTICLE, YOUTUBE, INSTAGRAM, TEXT),
  title, a quiet Remove button.
- **Shadows** use the `--shadow` token only, and only on paper (the example
  brief and brief cards).

## Third pass (1 December, after seeing the second version live)

It was tidy but flat. These make it feel finished:

- **The board has faint vertical lines**, like the lines on a coach's board,
  made from `--on-board` at low strength. No new colour.
- **Under the sign-in box, three numbered steps** (build your coach, bring a
  meeting, get the brief). They are numbered because they really happen in
  that order.
- **The example brief sits on a second sheet**, so it reads as a stack of
  briefs, not one card.
- **The highlighter has soft ends**, like a real marker stroke.
- **Briefs fold.** The newest is open. Older ones show one line: meeting type,
  date, title, and a count ("1 went well, 2 to fix"). Click to open.
- **While a brief is being written**, a blank sheet with "Writing your
  brief…" waits at the top of the list, so I can see where it will land.
- **No briefs yet** is a dashed outline of a sheet, not a bare sentence.
- A new brief rises into place once. No other motion.

## Fourth pass (2 December): tabs, starters, prep, print

- **Three tabs under the green band:** Briefs, Prep, Coach. They sit on the
  band as plain words; the current one is underlined in `--mark`. The page is
  one column again, 820px at most, so it scrolls like a normal page.
- **Briefs tab:** New meeting, then the briefs.
- **Prep tab:** one large box, "Tell us about your next meeting", then saved
  prep notes as sheets of paper like briefs. A prep sheet has To do (with the
  source in mono), Questions to ask, and Watch for (from my past briefs,
  marked with the fix arrow).
- **Coach tab:** the add-a-link row, then **Your sources** (mine, newest
  first), then **Starter sources**, all 20 listed, not folded. A starter row
  has a switch on the right instead of Remove, and its title links to the
  real page. A switched-off row is 55% opacity.
- **The switch** is a real checkbox styled as a 40 by 24 pill: `--line` when
  off, `--good` when on.
- **Print:** each sheet has a quiet Print button. Printing shows only that
  sheet: white page, black text, no band, no buttons, the highlighter kept.

## States

Every state in PROPOSAL.md has a designed look: signed out, empty ("Your coach
knows nothing yet"), loading a link, loading a brief, in use, invalid link,
invalid transcript, link error, model error with Retry, and a long answer that
was cut off (a line at the end of the brief saying so).

## Phone

Readable at 380px wide: one column, buttons at least 44px tall, no sideways
scrolling. A long source title wraps.
