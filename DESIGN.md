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
- ~~**Geist Mono** for small labels~~ (dropped in the fifth pass).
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

## Fifth pass (2 December, the night before the demo): the board everywhere

The landing page had an idea (a coach's green board with marked-up paper on
it) and the signed-in app dropped it: white boxes on an off-white page, every
label in mono capitals. This pass carries the board into the app and makes the
paper feel like paper. It replaces the parts of the passes above that it
contradicts.

- **The whole page is the board when signed in**, not only the band. Headings
  and hints for each tab sit on the board in `--on-board`. Everything you read
  or type is on a sheet of paper (`--surface`) laid on the board, with the
  board's faint lines and a fine grain behind it.
- **New meeting is a ruled pad.** The transcript box has ruled lines in
  `--rule` and a red margin line, like a pad you hand your coach. The file
  upload, "Try a sample transcript" and Write my brief sit along the bottom of
  the same sheet.
- **The one memorable moment: the highlighter draws.** When a brief appears or
  is opened, each quote's highlighter stroke draws across it from left to
  right, one after another, like a real marker. The example on the signed-out
  page does it once when the page loads. Nothing else moves on its own. With
  reduced motion the strokes are simply there.
- **Hand-drawn marks.** "Went well" has a drawn tick and "To fix" a drawn arrow
  (small SVGs used as masks, so they take the colour of `--good` and `--fix`).
  Section names are sentence case in Newsreader, not capitals.
- **The meeting type is an ink stamp**: the words "Sales call", "Interview" or
  "Other" in a thin `--board` frame, turned a little, like a rubber stamp on
  the sheet.
- **The newest sheet has a strip of tape** across its top edge, because it is
  the one just added. Older briefs are folded and stacked a little closer,
  like a pile.
- **No mono and no capitals for labels.** Geist Mono is dropped. Dates, counts,
  source types and "Source:" lines are Geist or Newsreader italic in sentence
  case: "From: How I use BANT to qualify prospects".
- **Coach tab:** "Your sources" and "Starter sources" are each one sheet. The
  starters are split under two headings, Sales calls and Interviews, because
  that is how the 20 starters really divide.
- **The tab underline is a highlighter stroke** in `--mark` with soft ends,
  the same stroke as a quote.
- **Buttons:** on paper, primary is `--board`; on the board, primary is
  `--mark` with `--ink` text. 8px radius. A pressed button moves down 1px.

New and changed tokens:

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--rule` | `#D5E2EE` | `#2B3A47` | ruled lines on the pad |
| `--margin` | `#E8A39C` | `#7A3A34` | the pad's red margin line |
| `--shadow` | `rgba(3, 22, 15, 0.42)` | `rgba(0, 0, 0, 0.6)` | sheets now sit on the green board, so the shadow is deeper |

## Sixth pass (2 December, evening): a page per brief, a calm app

The fifth pass put the green board under the whole app. In use it was heavy,
and the real problem was elsewhere: a brief was a long sheet to scroll. This
pass replaces the fifth pass where they disagree.

- **The board stays where it works**: the signed-out page and the band at the
  top. Signed in, the page is `--bg`, a calm light grey-green, so the briefs
  are the brightest thing on screen.
- **Briefs tab:** a compact New brief box (the ruled pad, 8 lines high), then
  **Your briefs** as a grid of cards, two across on a laptop, one on a phone.
  A card shows the stamp (meeting type), the date, the title, two counts with
  their marks (tick and number for went well, arrow and number for to fix) and
  one line: the first thing to fix. The whole card is a link. Hovering lifts it
  2px.
- **The brief page** (`#brief/<id>`) is the centre of the app and fits one
  laptop screen:

  ```
  ← All briefs                                             Print
  [Sales call]  2 Dec 2026
  02 sales call talks too much                    ✓ 2   → 3   ☐ 3
  ┌──── To fix ─────────┬──── Went well ──────┬─ Next steps ──┐
  │ "my words" (marker) │ "my words" (marker) │ ☐ step        │
  │ the coach's note    │ the coach's note    │ ☐ step        │
  │ From: source        │ From: source        │ ☐ step        │
  └─────────────────────┴─────────────────────┴───────────────┘
  ```

  To fix comes first, because it is what I act on. Each point is a white card
  with a 3px left edge in its pen colour (`--fix` or `--good`), the quote on
  the highlighter, the note, and the source in italic. Next steps is a narrow
  checklist column. Below 1100px Next steps moves under the other two; on a
  phone all three stack in the order To fix, Went well, Next steps.
- **The highlighter still draws** across each quote in turn when the page
  opens. It is the one moment of motion.
- **Print** prints the brief page alone, on white, with the three groups one
  after another.
- **Sample transcripts (3 December):** the pad's top line holds its title on
  the left and a small select on the right, "Use a sample transcript", with
  the ten samples grouped as Sales calls, Interviews and Other. It looks like
  a quiet button (white, `--line` border, 8px radius). On a phone it goes under
  the title, full width.
- **Error box (3 December):** a failure under a box is no longer plain red
  text. It is a box with a 3px `--fix` left edge on a light `--fix` tint
  (`--fix` mixed 7% into `--surface`), a bold headline ("You're offline.") and
  one line in `--ink` saying what to do. Retry sits right under it. Status
  messages ("Writing your brief…") stay plain `--muted` text.
- **Sample meetings (3 December):** the Prep pad gets the same top line as
  New brief: its title on the left, "Use a sample meeting" on the right, the
  same quiet select.
- **Source links (3 December):** in "From: <title>", the title is a link: same
  italic and `--muted`, underlined in `--line`, the underline turning
  `--ink` on hover. It opens in a new tab. Pasted text and "General advice"
  stay plain.
- Kept from the fifth pass: the ruled pad, the stamp, the drawn tick and arrow,
  "From:" lines, no mono capitals, starters grouped, Coach sections on sheets.

## Seventh pass (9 December): the coach comes first

From the user test (decision 23 in PRD.md).

- **Tabs:** Coach, Briefs, Prep, in that order, the same plain words on the
  band. With no address the app still opens on Briefs.
- **The coach line** sits on the Briefs tab between "New brief" and the pad,
  in place of the old first hint. It is one row on a white `--surface` card
  with a 1px `--line` border and an 8px radius, 12px by 16px of padding: on
  the left, in `--ink`, "Your coach is using **20 starter sources** and none
  of your own advice yet." with the counts in bold; on the right, a
  **Train your coach** link that looks like the quiet sample select (white,
  `--line` border, 8px radius, `--ink` text, the border turning `--muted` on
  hover). On a phone the link drops under the sentence.
- The hint under it keeps only "No transcript handy? Pick one from Use a
  sample transcript."
- **Coach tab hint:** "Train your coach: add advice you trust, and every brief
  and prep note uses it. Paste a link, or paste the text itself."

## States

Every state in PROPOSAL.md has a designed look: signed out, empty ("Your coach
knows nothing yet"), loading a link, loading a brief, in use, invalid link,
invalid transcript, link error, model error with Retry, and a long answer that
was cut off (a line at the end of the brief saying so).

## Phone

Readable at 380px wide: one column, buttons at least 44px tall, no sideways
scrolling. A long source title wraps.
