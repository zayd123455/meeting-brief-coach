// "New meeting" and "Briefs": take a transcript (a file or pasted text), ask
// /api/brief for a brief, save it in Supabase, and show the saved briefs.
// The transcript is kept in `kept` until a brief is saved, so Retry can send
// the same transcript again without the person doing anything.

const MAX_FILE = 1024 * 1024;   // 1 MB
const meetingForm = document.getElementById("meeting-form");
const fileInput = document.getElementById("meeting-file");
const pasteBox = document.getElementById("meeting-text");
const meetingButton = document.getElementById("meeting-button");
const retryButton = document.getElementById("retry-button");
const meetingMsg = document.getElementById("meeting-msg");
const briefList = document.getElementById("brief-list");
const briefMsg = document.getElementById("brief-msg");

const MSG_BRIEF_ERROR = "Could not write the brief right now. Your transcript is kept, try again.";
let kept = null;   // { transcript, origin, title } of the brief being written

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
  return { transcript: pasted, origin: "paste", title: "Pasted transcript" };
}

// ---- Asking for the brief ----

async function writeBrief() {
  meetingButton.disabled = true;
  retryButton.disabled = true;
  retryButton.hidden = true;
  meetingButton.textContent = "Writing your brief…";
  setMsg(meetingMsg, "Writing your brief…", "status");
  // A blank sheet waits at the top of the list, where the brief will land.
  const waiting = add(briefList, "div", "paper waiting", "Writing your brief…");
  briefList.prepend(waiting);

  let ok = false;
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
    if (!response.ok) throw new Error("brief failed");
    const result = await response.json();

    // Keep the cut-off flags inside the saved brief, so a later load can show them.
    const saved = await db.from("briefs").insert({
      title: kept.title,
      origin: kept.origin,
      transcript: kept.transcript,
      brief: { ...result.brief, cut_off: result.cut_off, transcript_cut: result.transcript_cut }
    });
    if (saved.error) throw saved.error;
    ok = true;
  } catch (err) {
    ok = false;
  }

  waiting.remove();
  meetingButton.disabled = false;
  retryButton.disabled = false;
  meetingButton.textContent = "Write my brief";
  if (ok) {
    kept = null;
    meetingForm.reset();
    setMsg(meetingMsg, "", "");
    await loadBriefs();
  } else {
    setMsg(meetingMsg, MSG_BRIEF_ERROR, "error");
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

// ---- Showing briefs ----

function add(parent, tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.textContent = text;
  parent.append(el);
  return el;
}

// "From: <title>" for one of my sources, or "General advice".
// prep.js uses this too.
function fromLine(source) {
  return source === "general advice" ? "General advice" : "From: " + source;
}

// One point: the quote on a highlighter mark, the note, where it came from.
// kind is "good" or "fix": it picks the colour of the pen in the margin.
// n is the point's number in the brief: the CSS uses it (--i) to draw the
// highlighter strokes one after another.
function drawPoint(parent, point, kind, n) {
  const box = document.createElement("div");
  box.className = "point " + kind;
  box.style.setProperty("--i", n);
  // Left: my own words. Right: the coach's note, in the margin.
  const said = add(box, "div", "said", "");
  add(said, "span", point.found ? "quote" : "quote missing", "“" + point.quote + "”");
  if (!point.found) add(said, "span", "not-found", "not found in your transcript");
  const margin = add(box, "div", "margin", "");
  add(margin, "p", "note", point.note);
  add(margin, "span", "source-name", fromLine(point.source));
  parent.append(box);
}

// ---- Printing one sheet ----
// The Print button marks one sheet with the class "printing" (and the page
// with it). The print rules in css/app.css show only the marked sheet. When
// printing is over, the "afterprint" event takes the marks away again.
// prep.js uses this too.

function printSheet(sheet) {
  sheet.open = true;                    // a folded sheet would print as one line
  sheet.classList.add("printing");
  document.body.classList.add("printing");
  window.print();
}

window.addEventListener("afterprint", () => {
  document.body.classList.remove("printing");
  document.querySelectorAll(".paper.printing").forEach((el) => el.classList.remove("printing"));
});

// A quiet Print button for the top line of a sheet. It sits inside the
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

function drawBrief(row) {
  const brief = row.brief;
  // A <details> element folds: the <summary> line always shows, the rest
  // shows only when it is open.
  const card = document.createElement("details");
  card.className = "paper brief";
  const date = new Date(row.created_at).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  const top = add(card, "summary", "brief-top", "");
  const head = add(top, "div", "brief-head", "");
  add(head, "span", "tag", brief.meeting_type);
  add(head, "span", "when", date);
  addPrintButton(head, card);
  add(top, "h3", "", row.title || "Meeting");
  add(top, "span", "counts", brief.went_well.length + " went well, " + brief.to_fix.length + " to fix");

  add(card, "h4", "good", "Went well");
  if (brief.went_well.length === 0) add(card, "p", "hint", "Nothing to point out.");
  let n = 0;
  brief.went_well.forEach((p) => drawPoint(card, p, "good", n++));

  add(card, "h4", "fix", "To fix");
  if (brief.to_fix.length === 0) add(card, "p", "hint", "Nothing to point out.");
  brief.to_fix.forEach((p) => drawPoint(card, p, "fix", n++));

  add(card, "h4", "", "Next steps");
  const steps = add(card, "ul", "steps", "");
  brief.next_steps.forEach((s) => add(steps, "li", "", s));

  if (brief.transcript_cut) {
    add(card, "p", "cut", "Your transcript was very long, so only its first 60,000 characters were used.");
  }
  if (brief.cut_off) {
    add(card, "p", "cut", "This brief was cut off because the reply reached its length limit, so the end may be missing.");
  }
  return card;
}

// Load the signed-in person's briefs, newest first.
async function loadBriefs() {
  try {
    const { data, error } = await db.from("briefs")
      .select("id, title, brief, created_at").order("created_at", { ascending: false });
    if (error) throw error;
    setMsg(briefMsg, "", "");
    briefList.replaceChildren();
    if (data.length === 0) {
      add(briefList, "p", "empty", "No briefs yet. Upload or paste a transcript above.");
    }
    data.forEach((row, i) => {
      const card = drawBrief(row);
      card.open = i === 0;            // the newest brief starts open
      briefList.append(card);
    });
  } catch (err) {
    setMsg(briefMsg, "Could not load your briefs. Reload the page to try again.", "error");
  }
}

document.addEventListener("signedin", loadBriefs);
document.addEventListener("signedout", () => {
  briefList.replaceChildren();
  kept = null;
  retryButton.hidden = true;
  setMsg(meetingMsg, "", "");
});

// ---- Sample transcripts (the demo/ folder) ----
// The page demo/index.html links here with ?demo=<file name>. We fetch that
// file from our own demo/ folder and put it in the box, ready to send.
// Only plain file names ending in .txt are accepted, so the link can never
// make the page fetch anything else.
async function loadDemo() {
  const name = new URLSearchParams(location.search).get("demo");
  if (!name || !/^[a-z0-9-]+\.txt$/.test(name)) return;
  try {
    const response = await fetch("demo/" + name);
    if (!response.ok) throw new Error("no such sample");
    document.getElementById("meeting-text").value = await response.text();
    setMsg(meetingMsg, "Sample transcript loaded. Press Write my brief.", "status");
  } catch (err) {
    setMsg(meetingMsg, "Could not load that sample transcript.", "error");
  }
}
document.addEventListener("signedin", loadDemo);
