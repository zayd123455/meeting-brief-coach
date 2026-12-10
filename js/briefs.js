// "New brief", "Your briefs" and a brief's own page.
// Take a transcript (a file or pasted text), ask /api/brief for a brief, save
// it in Supabase, then open the new brief on its own page (#brief/<id>).
// The Briefs tab lists every brief as a card; a card opens that brief's page.
// The transcript is kept in `kept` until a brief is saved, so Retry can send
// the same transcript again without the person doing anything.

const MAX_FILE = 1024 * 1024;   // 1 MB
const MAX_TRANSCRIPT = 60000;  // characters the brief uses; the same limit as MAX_TRANSCRIPT in api/brief.js
const meetingForm = document.getElementById("meeting-form");
const fileInput = document.getElementById("meeting-file");
const pasteBox = document.getElementById("meeting-text");
const meetingButton = document.getElementById("meeting-button");
const retryButton = document.getElementById("retry-button");
const meetingMsg = document.getElementById("meeting-msg");
const briefList = document.getElementById("brief-list");
const briefMsg = document.getElementById("brief-msg");
const briefPage = document.getElementById("brief-page");
const samplePick = document.getElementById("sample-pick");

let kept = null;            // { transcript, origin, title } of the brief being written
let briefsById = null;      // every loaded brief, by id; null until the first load
let sampleTitle = null;     // "Sample: …" while a sample transcript is in the box

// ---- Reading the transcript the person gave us ----

// Returns { transcript, origin, title }, or null after showing a message
// under the box. Nothing is sent anywhere if this returns null.
async function readTranscript() {
  const file = fileInput.files[0];
  if (file) {
    const name = file.name.toLowerCase();
    if (!/\.(txt|vtt|md)$/.test(name)) {
      setMsg(meetingMsg, "That file is not a transcript. Use a .txt, .vtt or .md file.", "error");
      return null;
    }
    if (file.size > MAX_FILE) {
      setMsg(meetingMsg, "That file is over 1 MB. Use a smaller transcript.", "error");
      return null;
    }
    let text = "";
    try {
      text = await file.text();
    } catch (err) {
      setMsg(meetingMsg, "Could not read that file. Try another one.", "error");
      return null;
    }
    if (!text.trim()) {
      setMsg(meetingMsg, "That file is empty.", "error");
      return null;
    }
    return { transcript: text, origin: "upload", title: file.name.replace(/\.[^.]+$/, "") };
  }

  const pasted = pasteBox.value.trim();
  if (!pasted) {
    setMsg(meetingMsg, "Choose a transcript file or paste the text first.", "error");
    return null;
  }
  if (pasted.length > MAX_FILE) {
    setMsg(meetingMsg, "That text is over 1 MB. Use a smaller transcript.", "error");
    return null;
  }
  return { transcript: pasted, origin: "paste", title: sampleTitle || "Pasted transcript" };
}

// ---- Asking for the brief ----

async function writeBrief() {
  meetingButton.disabled = true;
  retryButton.disabled = true;
  retryButton.hidden = true;
  meetingButton.textContent = "Writing your brief…";
  setMsg(meetingMsg, "Writing your brief… this takes about 20 seconds.", "status");
  // A blank card waits at the start of the list, where the brief will land.
  const waiting = add(briefList, "div", "brief-card waiting", "Writing your brief…");
  briefList.prepend(waiting);

  let newId = null;
  let failure = null;         // what went wrong, for explainFailure() in auth.js
  try {
    // The person's own sources go first, then the switched-on starters.
    const found = await db.from("sources").select("title, text").order("created_at", { ascending: false });
    if (found.error) throw found.error;
    const allSources = found.data.concat(activeStarters());

    const token = await getToken();
    const response = await fetch("/api/brief", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
      body: JSON.stringify({ transcript: kept.transcript, sources: allSources })
    });
    if (!response.ok) throw await apiError(response);
    const result = await response.json();

    // Keep the cut-off flags inside the saved brief, so a later load can show
    // them. .select("id") gives back the new row's id, to open its page.
    const saved = await db.from("briefs").insert({
      title: kept.title,
      origin: kept.origin,
      transcript: kept.transcript,
      brief: { ...result.brief, cut_off: result.cut_off, transcript_cut: result.transcript_cut }
    }).select("id").single();
    if (saved.error) throw Object.assign(saved.error, { stage: "save" });
    newId = saved.data.id;
  } catch (err) {
    newId = null;
    failure = err;
  }

  waiting.remove();
  meetingButton.disabled = false;
  retryButton.disabled = false;
  meetingButton.textContent = "Write my brief";
  if (newId) {
    kept = null;
    sampleTitle = null;
    meetingForm.reset();
    setMsg(meetingMsg, "", "");
    await loadBriefs();
    location.hash = "#brief/" + newId;      // straight to the new brief's page
  } else {
    const [headline, detail] = explainFailure(failure, "brief", "Your transcript is kept.");
    showError(meetingMsg, headline, detail);
    retryButton.hidden = false;
  }
}

meetingForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  retryButton.hidden = true;
  const got = await readTranscript();
  if (!got) return;
  kept = got;
  await writeBrief();
});

retryButton.addEventListener("click", () => {
  if (kept) writeBrief();
});

// ---- Small helpers, also used by prep.js ----

function add(parent, tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.textContent = text;
  parent.append(el);
  return el;
}

// The link for a source title: one of my own link sources (sources.js), or a
// starter. Only http and https links are used; anything else gives null.
function linkFor(title) {
  const own = sourceLinks && sourceLinks.get(title);
  const starter = STARTERS.find((s) => s.title === title);
  try {
    const url = new URL(own || (starter && starter.url));
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch (err) {
    return null;                       // no link (pasted text, or a removed source)
  }
}

// "From: <title>" under a point, the title a link (new tab) when the source
// has one; or "General advice". prep.js uses this too.
function addFrom(parent, source) {
  const line = add(parent, "span", "source-name", "");
  if (source === "general advice") {
    line.textContent = "General advice";
    return line;
  }
  line.append("From: ");
  const url = linkFor(source);
  if (url) {
    const link = add(line, "a", "", source);
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener";
  } else {
    line.append(source);
  }
  return line;
}

function dateOf(row) {
  return new Date(row.created_at).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

// The two counts, each with its drawn mark: "2 went well" and "3 to fix".
function addCounts(parent, brief) {
  const counts = add(parent, "p", "counts", "");
  add(counts, "span", "count good", brief.went_well.length + " went well");
  add(counts, "span", "count fix", brief.to_fix.length + " to fix");
  return counts;
}

// ---- Your briefs: one card per brief ----

// The whole card is a link to the brief's page.
function drawBriefCard(row) {
  const brief = row.brief;
  const card = document.createElement("a");
  card.className = "brief-card";
  card.href = "#brief/" + row.id;
  const head = add(card, "div", "brief-head", "");
  add(head, "span", "tag", brief.meeting_type);
  add(head, "span", "when", dateOf(row));
  add(card, "h3", "", row.title || "Meeting");
  addCounts(card, brief);
  // One line to remember it by: the first thing to fix, or else the first
  // thing that went well.
  const first = brief.to_fix[0] || brief.went_well[0];
  if (first) add(card, "p", "first", (brief.to_fix[0] ? "To fix: " : "Went well: ") + first.note);
  return card;
}

// Load the signed-in person's briefs, newest first, then draw the cards
// (and the brief page, if the address asks for one).
async function loadBriefs() {
  try {
    const { data, error } = await db.from("briefs")
      .select("id, title, brief, created_at").order("created_at", { ascending: false });
    if (error) throw error;
    setMsg(briefMsg, "", "");
    briefsById = new Map(data.map((row) => [String(row.id), row]));
    briefList.replaceChildren();
    if (data.length === 0) {
      const empty = add(briefList, "p", "empty", "");
      add(empty, "strong", "", "No briefs yet");
      empty.append("Paste a transcript above, or try a sample transcript.");
    }
    data.forEach((row) => briefList.append(drawBriefCard(row)));
  } catch (err) {
    setMsg(briefMsg, "Could not load your briefs. Reload the page to try again.", "error");
  }
  showBriefPage();
}

// ---- One brief on its own page ----

// One point: the quote on a highlighter mark, the coach's note, where it came
// from. kind is "good" or "fix": it picks the colour of the card's edge.
// n is the point's number on the page: the CSS uses it (--i) to draw the
// highlighter strokes one after another.
function drawPoint(parent, point, kind, n) {
  const box = document.createElement("div");
  box.className = "point " + kind;
  box.style.setProperty("--i", n);
  const said = add(box, "div", "said", "");
  add(said, "span", point.found ? "quote" : "quote missing", "“" + point.quote + "”");
  if (!point.found) add(said, "span", "not-found", "not found in your transcript");
  const margin = add(box, "div", "margin", "");
  add(margin, "p", "note", point.note);
  addFrom(margin, point.source);
  parent.append(box);
}

// Draw the brief in #brief-page: the head, then three groups side by side.
// To fix comes first, because it is what to act on.
function drawBriefPage(row) {
  const brief = row.brief;
  briefPage.replaceChildren();
  const top = add(briefPage, "header", "page-head", "");
  const head = add(top, "div", "brief-head", "");
  add(head, "span", "tag", brief.meeting_type);
  add(head, "span", "when", dateOf(row));
  add(top, "h2", "", row.title || "Meeting");
  addCounts(top, brief);

  const groups = add(briefPage, "div", "groups", "");
  let n = 0;

  const fix = add(groups, "section", "group fix-group", "");
  add(fix, "h4", "fix", "To fix");
  if (brief.to_fix.length === 0) add(fix, "p", "hint", "Nothing to fix this time.");
  brief.to_fix.forEach((p) => drawPoint(fix, p, "fix", n++));

  const good = add(groups, "section", "group good-group", "");
  add(good, "h4", "good", "Went well");
  if (brief.went_well.length === 0) add(good, "p", "hint", "Nothing to point out.");
  brief.went_well.forEach((p) => drawPoint(good, p, "good", n++));

  const next = add(groups, "section", "group steps-group", "");
  add(next, "h4", "", "Next steps");
  const steps = add(next, "ul", "steps", "");
  brief.next_steps.forEach((s) => add(steps, "li", "", s));

  if (brief.transcript_cut) {
    add(briefPage, "p", "cut", "Your transcript was very long, so only its first " + MAX_TRANSCRIPT.toLocaleString("en-US") + " characters were used.");
  }
  if (brief.cut_off) {
    add(briefPage, "p", "cut", "This brief was cut off because the reply reached its length limit, so the end may be missing.");
  }
}

// If the address is #brief/<id>, draw that brief. Called on every address
// change, and once the briefs and the source links have both loaded (a
// reload on a brief page lands here before they have, so it waits for them).
function showBriefPage() {
  const hash = location.hash.slice(1);
  if (!hash.startsWith("brief/") || briefsById === null || sourceLinks === null) return;
  const row = briefsById.get(hash.slice("brief/".length));
  if (row) {
    drawBriefPage(row);
  } else {
    briefPage.replaceChildren();
    const missing = add(briefPage, "p", "empty", "");
    add(missing, "strong", "", "That brief was not found.");
    const back = add(missing, "a", "", "Back to all briefs");
    back.href = "#briefs";
  }
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", showBriefPage);
document.addEventListener("sourcesloaded", showBriefPage);

// ---- Printing ----
// The brief page's Print button prints that page alone (the print rules in
// css/app.css hide everything else while the page has the class
// "printing-brief"). Prep sheets use printSheet below.

document.getElementById("brief-print").addEventListener("click", () => {
  document.body.classList.add("printing-brief");
  window.print();
});

// The Print button on a prep sheet marks that one sheet with the class
// "printing" (and the page with it), and the print rules show only it.
function printSheet(sheet) {
  sheet.open = true;                    // a folded sheet would print as one line
  sheet.classList.add("printing");
  document.body.classList.add("printing");
  window.print();
}

// When printing is over, take the marks away again.
window.addEventListener("afterprint", () => {
  document.body.classList.remove("printing", "printing-brief");
  document.querySelectorAll(".paper.printing").forEach((el) => el.classList.remove("printing"));
});

// A quiet Print button for the top line of a prep sheet. It sits inside the
// <summary>, so its click must not reach the summary and fold the sheet.
function addPrintButton(parent, sheet) {
  const button = add(parent, "button", "plain print-button", "Print");
  button.type = "button";
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    printSheet(sheet);
  });
  return button;
}

document.addEventListener("signedin", loadBriefs);
document.addEventListener("signedout", () => {
  briefList.replaceChildren();
  briefPage.replaceChildren();
  briefsById = null;
  kept = null;
  sampleTitle = null;
  retryButton.hidden = true;
  setMsg(meetingMsg, "", "");
});

// ---- Sample transcripts (the demo/ folder) ----
// Ten made-up meetings, for trying the app (or demoing it) without a real
// recording. Picking one in "Use a sample transcript" fetches that file from
// our own demo/ folder, puts it in the box and on the clipboard, and names
// the brief after it. Only plain file names ending in .txt are accepted, so
// nothing else can ever be fetched this way.

async function loadSample(name) {
  if (!/^[a-z0-9-]+\.txt$/.test(name)) return;
  // The sample's name from the list, e.g. "Sales call: never asks about budget".
  const option = [...samplePick.options].find((o) => o.value === name);
  const label = option ? option.textContent : name;
  try {
    const response = await fetch("demo/" + name);
    if (!response.ok) throw new Error("no such sample");
    const text = await response.text();
    pasteBox.value = text;
    fileInput.value = "";                       // a chosen file would win over the box
    sampleTitle = "Sample: " + label.replace(": ", ", ");
    setMsg(meetingMsg, "Sample loaded. Press Write my brief.", "status");
    pasteBox.scrollTop = 0;
    // Also on the clipboard, in case it is wanted somewhere else. If the
    // browser says no, the box already has it, so nothing to report.
    try { await navigator.clipboard.writeText(text); } catch (err) { /* fine */ }
  } catch (err) {
    setMsg(meetingMsg, "Could not load that sample transcript.", "error");
  }
}

samplePick.addEventListener("change", async () => {
  const name = samplePick.value;
  samplePick.value = "";                        // back to "Use a sample transcript…"
  if (name) await loadSample(name);
});

// Typing or pasting over a sample makes it the person's own transcript again.
pasteBox.addEventListener("input", () => { sampleTitle = null; });

// The page demo/index.html links here with ?demo=<file name>.
document.addEventListener("signedin", () => {
  const name = new URLSearchParams(location.search).get("demo");
  if (name) loadSample(name);
});
