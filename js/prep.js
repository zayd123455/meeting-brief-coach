// The Prep tab: describe your next meeting in one box, ask /api/prep for prep
// notes, save them in Supabase, and show the saved notes as sheets of paper.
// What the person typed is kept in `kept` until the notes are saved, so Retry
// can send the same text again.
// Uses helpers from other files: add, addPrintButton (briefs.js), setMsg and
// getToken (auth.js), activeStarters (sources.js).

const prepForm = document.getElementById("prep-form");
const prepBox = document.getElementById("prep-text");
const prepButton = document.getElementById("prep-button");
const prepRetry = document.getElementById("prep-retry");
const prepMsg = document.getElementById("prep-msg");
const prepList = document.getElementById("prep-list");
const prepListMsg = document.getElementById("prep-list-msg");

// The exact wording from PRD.md.
const MSG_PREP_INVALID = "Tell us a bit more about the meeting first.";
const MSG_PREP_ERROR = "Could not write your prep notes right now. What you typed is kept, try again.";
const MIN_ABOUT = 20;   // characters needed before we send anything
let keptAbout = null;   // the text being turned into notes

// The "to fix" notes of the person's 10 most recent briefs, each with the
// kind of meeting it came from. They go to the model so it can remind the
// person of their own mistakes; api/prep.js keeps only the ones from the same
// kind of meeting as the one being prepped.
async function recentToFix() {
  const { data, error } = await db.from("briefs")
    .select("brief").order("created_at", { ascending: false }).limit(10);
  if (error) throw error;
  const past = [];
  for (const row of data) {
    for (const point of row.brief.to_fix || []) {
      past.push({ type: row.brief.meeting_type, note: point.note });
    }
  }
  return past;
}

async function writePrep() {
  prepButton.disabled = true;
  prepRetry.disabled = true;
  prepRetry.hidden = true;
  prepButton.textContent = "Writing your prep notes…";
  setMsg(prepMsg, "Writing your prep notes…", "status");
  // A blank sheet waits at the top of the list, where the notes will land.
  const waiting = add(prepList, "div", "paper waiting", "Writing your prep notes…");
  prepList.prepend(waiting);

  let ok = false;
  try {
    // Own sources first, then the switched-on starters.
    const found = await db.from("sources").select("title, text").order("created_at", { ascending: false });
    if (found.error) throw found.error;
    const sources = found.data.concat(activeStarters());
    const past = await recentToFix();

    const token = await getToken();
    const response = await fetch("/api/prep", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
      body: JSON.stringify({ about: keptAbout, sources, past })
    });
    if (!response.ok) throw new Error("prep failed");
    const result = await response.json();

    const saved = await db.from("preps").insert({
      about: keptAbout,
      notes: { ...result.notes, cut_off: result.cut_off }
    });
    if (saved.error) throw saved.error;
    ok = true;
  } catch (err) {
    ok = false;
  }

  waiting.remove();
  prepButton.disabled = false;
  prepRetry.disabled = false;
  prepButton.textContent = "Write my prep notes";
  if (ok) {
    keptAbout = null;
    prepForm.reset();
    setMsg(prepMsg, "", "");
    await loadPreps();
  } else {
    setMsg(prepMsg, MSG_PREP_ERROR, "error");
    prepRetry.hidden = false;
  }
}

prepForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  prepRetry.hidden = true;
  const about = prepBox.value.trim();
  if (about.length < MIN_ABOUT) {
    setMsg(prepMsg, MSG_PREP_INVALID, "error");   // nothing is sent
    return;
  }
  keptAbout = about;
  await writePrep();
});

prepRetry.addEventListener("click", () => {
  if (keptAbout) writePrep();
});

// ---- Showing prep notes ----

// One sheet of prep notes. Same paper and fold as a brief.
function drawPrep(row) {
  const notes = row.notes;
  const card = document.createElement("details");
  card.className = "paper brief prep";
  const date = new Date(row.created_at).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  const top = add(card, "summary", "brief-top", "");
  const head = add(top, "div", "brief-head", "");
  add(head, "span", "tag", "Prep");
  add(head, "span", "when", date);
  addPrintButton(head, card);
  add(top, "h3", "", notes.title);
  add(top, "span", "counts", notes.to_do.length + " to do, " + notes.questions.length + " questions");

  add(card, "h4", "", "To do");
  notes.to_do.forEach((item) => {
    const box = add(card, "div", "prep-item", "");
    add(box, "p", "note", item.point);
    add(box, "span", "source-name", fromLine(item.source));
  });

  add(card, "h4", "", "Questions to ask");
  const questions = add(card, "ul", "questions", "");
  notes.questions.forEach((q) => add(questions, "li", "", q));

  if (notes.watch_for.length > 0) {
    add(card, "h4", "fix", "Watch for");
    add(card, "p", "hint small", "from your past briefs");
    const watch = add(card, "ul", "questions", "");
    notes.watch_for.forEach((w) => add(watch, "li", "", w));
  }

  if (notes.cut_off) {
    add(card, "p", "cut", "These notes were cut off because the reply reached its length limit, so the end may be missing.");
  }
  return card;
}

// Load the signed-in person's prep notes, newest first.
async function loadPreps() {
  try {
    const { data, error } = await db.from("preps")
      .select("id, notes, created_at").order("created_at", { ascending: false });
    if (error) throw error;
    setMsg(prepListMsg, "", "");
    prepList.replaceChildren();
    if (data.length === 0) add(prepList, "p", "empty", "No prep notes yet");
    data.forEach((row, i) => {
      const card = drawPrep(row);
      card.open = i === 0;            // the newest starts open
      prepList.append(card);
    });
  } catch (err) {
    setMsg(prepListMsg, "Could not load your prep notes. Reload the page to try again.", "error");
  }
}

document.addEventListener("signedin", loadPreps);
document.addEventListener("signedout", () => {
  prepList.replaceChildren();
  keptAbout = null;
  prepForm.reset();
  prepRetry.hidden = true;
  setMsg(prepMsg, "", "");
  setMsg(prepListMsg, "", "");
});
