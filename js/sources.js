// "Your coach": the list of advice sources. Add a link (our /api/read reads
// the page, then we save it in Supabase), paste text, see the list, remove one.
// Rows are saved with the supabase-js client; row level security makes sure
// each person only ever sees their own.

const linkForm = document.getElementById("link-form");
const linkInput = document.getElementById("link-url");
const linkButton = document.getElementById("link-button");
const linkMsg = document.getElementById("link-msg");
const textForm = document.getElementById("text-form");
const textButton = document.getElementById("text-button");
const textMsg = document.getElementById("text-msg");
const sourceList = document.getElementById("source-list");
const sourceMsg = document.getElementById("source-msg");
const starterList = document.getElementById("starter-list");
const coachCount = document.getElementById("coach-count");

// The exact wording from PROPOSAL.md.
const MSG_INVALID_LINK = "That is not a link I can read. Try an article, a YouTube video or an Instagram post.";
const MSG_LINK_ERROR = "Could not read that page.";
const MSG_NOT_SET_UP = "Video links are not set up on this site yet. Paste the text instead.";

// What each type is called on the page.
const KIND_NAMES = { article: "Article", youtube: "YouTube video", instagram: "Instagram post", text: "Your notes" };
function kindName(type) {
  return KIND_NAMES[type] || type;
}

// Draw the list. Everything goes in with textContent, only text nodes, so page text cannot become markup.
function drawSources(rows) {
  sourceList.replaceChildren();
  if (rows.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    const head = document.createElement("strong");
    head.textContent = "Your coach knows nothing yet";
    empty.append(head, "Add your own above, or use the starters below.");
    sourceList.append(empty);
    return;
  }
  for (const row of rows) {
    const line = document.createElement("div");
    line.className = "source";
    const kind = document.createElement("span");
    kind.className = "kind";
    kind.textContent = kindName(row.type);
    const title = document.createElement("span");
    title.className = "title";
    title.textContent = row.title;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "plain";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => removeSource(row.id, remove));
    line.append(kind, title, remove);
    sourceList.append(line);
  }
}

// Load the signed-in person's sources, newest first.
// Title -> link, for my own sources that came from a link (pasted text has
// none). Briefs and prep notes use it to link "From: <title>". null until the
// first load; the "sourcesloaded" event says it is ready.
let sourceLinks = null;

async function loadSources() {
  try {
    const { data, error } = await db.from("sources")
      .select("id, type, title, url").order("created_at", { ascending: false });
    if (error) throw error;
    setMsg(sourceMsg, "", "");
    sourceLinks = new Map(data.filter((row) => row.url).map((row) => [row.title, row.url]));
    ownCount = data.length;
    drawSources(data);
    drawCoachLine();
  } catch (err) {
    sourceLinks = new Map();
    setMsg(sourceMsg, "Could not load your sources. Reload the page to try again.", "error");
  }
  document.dispatchEvent(new Event("sourcesloaded"));
}

// ---- The coach line on the New brief box (decision 23) ----
// Says what the coach is using, so a new person sees they can train it
// before they write their first brief. Built with text nodes only.
let ownCount = null;   // how many sources of my own; null until loaded

function plural(n, one, many) {
  return n + " " + (n === 1 ? one : many);
}

function drawCoachLine() {
  if (ownCount === null) return;
  const starters = activeStarters().length;
  coachCount.replaceChildren();
  if (ownCount === 0 && starters === 0) {
    coachCount.textContent = "Your coach knows nothing yet.";
    return;
  }
  const bold = (text) => {
    const b = document.createElement("strong");
    b.textContent = text;
    return b;
  };
  coachCount.append("Your coach is using ");
  if (ownCount === 0) {
    coachCount.append(bold(plural(starters, "starter source", "starter sources")), " and none of your own advice yet.");
  } else if (starters === 0) {
    coachCount.append(bold(plural(ownCount, "source of your own", "sources of your own")), " and no starter sources.");
  } else {
    coachCount.append(bold(plural(ownCount, "source of your own", "sources of your own")), " and ",
      bold(plural(starters, "starter source", "starter sources")), ".");
  }
}

async function removeSource(id, button) {
  button.disabled = true;
  try {
    const { error } = await db.from("sources").delete().eq("id", id);
    if (error) throw error;
    await loadSources();
  } catch (err) {
    button.disabled = false;
    setMsg(sourceMsg, "Could not remove that source. Try again.", "error");
  }
}

// Save one source row. Returns true if it worked.
async function saveSource(row, msgEl) {
  try {
    const { error } = await db.from("sources").insert(row);
    if (error) throw error;
    return true;
  } catch (err) {
    setMsg(msgEl, "Could not save that source. Try again.", "error");
    return false;
  }
}

// Ask our function to read a link. Returns {type, title, text}, or null after
// showing the right message under the box.
async function readLink(url) {
  try {
    const token = await getToken();
    const response = await fetch("/api/read", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
      body: JSON.stringify({ url })
    });
    if (response.ok) return await response.json();

    let code = "";
    try { code = (await response.json()).error; } catch (err) { /* no body */ }
    if (code === "invalid_link") setMsg(linkMsg, MSG_INVALID_LINK, "error");
    else if (code === "not_set_up") setMsg(linkMsg, MSG_NOT_SET_UP, "error");
    else if (code === "key_refused") setMsg(linkMsg, "The video service refused this site's key. Video links will not work until it is fixed. Paste the text instead.", "error");
    else if (code === "limit") setMsg(linkMsg, "The video service has reached its limit for now. Paste the text instead.", "error");
    else if (code === "no_words") setMsg(linkMsg, "Could not get any words from that video or post. It may be private or have no speech.", "error");
    else if (code === "unauthorized") showError(linkMsg, "You've been signed out.", "Sign in again, then add the link.");
    else setMsg(linkMsg, MSG_LINK_ERROR, "error");
    return null;
  } catch (err) {
    // fetch itself failed: almost always no connection.
    if (!navigator.onLine || err instanceof TypeError) showError(linkMsg, "You're offline.", "Check your connection, then add the link again.");
    else setMsg(linkMsg, MSG_LINK_ERROR, "error");
    return null;
  }
}

// Is this worth sending to /api/read at all? It must be a whole http or
// https link with a dot in the host, so "hello" is refused here with our own
// message (the box is type="text" so the browser does not show its own).
// The server checks the link again properly.
function looksLikeLink(text) {
  try {
    const link = new URL(text);
    return (link.protocol === "https:" || link.protocol === "http:") && link.hostname.includes(".");
  } catch (err) {
    return false;
  }
}

linkForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const url = linkInput.value.trim();
  if (!looksLikeLink(url)) {
    setMsg(linkMsg, MSG_INVALID_LINK, "error");
    return;
  }
  // Say what is being read. A long video can take up to a minute.
  let working = "Reading the page…";
  if (/youtube\.com|youtu\.be/i.test(url)) working = "Reading the video…";
  if (/instagram\.com/i.test(url)) working = "Reading the post…";
  linkButton.disabled = true;
  linkButton.textContent = working;
  setMsg(linkMsg, working, "status");

  const page = await readLink(url);
  if (page && await saveSource({ url, type: page.type, title: page.title, text: page.text }, linkMsg)) {
    linkInput.value = "";
    setMsg(linkMsg, "", "");
    await loadSources();
  }
  linkButton.disabled = false;
  linkButton.textContent = "Add";
});

textForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = document.getElementById("text-title").value.trim();
  const text = document.getElementById("text-body").value.trim();
  if (!title || !text) {
    setMsg(textMsg, "Add a title and some text first.", "error");
    return;
  }
  textButton.disabled = true;
  setMsg(textMsg, "Saving…", "status");
  if (await saveSource({ type: "text", title, text }, textMsg)) {
    textForm.reset();
    setMsg(textMsg, "", "");
    await loadSources();
  }
  textButton.disabled = false;
});

document.addEventListener("signedin", loadSources);
document.addEventListener("signedout", () => { sourceList.replaceChildren(); sourceLinks = null; ownCount = null; });


// ---- Starter sources and their switches ----
// Which starters are switched OFF is remembered on this device, for this
// person, in localStorage. Everything starts on.

let offIds = [];   // ids of the starters that are switched off

function offKey() {
  return "mbc-starters-off-" + currentUserId;   // currentUserId is set in auth.js
}

function loadOff() {
  offIds = [];
  try {
    const saved = JSON.parse(localStorage.getItem(offKey()));
    if (Array.isArray(saved)) offIds = saved;
  } catch (err) {
    // No storage, or damaged: everything stays on.
  }
}

function saveOff() {
  try {
    localStorage.setItem(offKey(), JSON.stringify(offIds));
  } catch (err) {
    // The switch still works until the page is reloaded.
  }
}

// The switched-on starters, as the {title, text} pairs the model gets.
// briefs.js and prep.js send these after the person's own sources.
function activeStarters() {
  return STARTERS.filter((s) => !offIds.includes(s.id)).map((s) => ({ title: s.title, text: s.text }));
}

function drawStarters() {
  starterList.replaceChildren();
  if (STARTERS.length === 0) {
    const none = document.createElement("p");
    none.className = "empty";
    none.textContent = "No starter sources yet.";
    starterList.append(none);
    return;
  }
  // Two groups, each under its own heading: sales calls first, then interviews.
  const groups = [["sales", "Sales calls"], ["interview", "Interviews"]];
  for (const [topic, name] of groups) {
    const inGroup = STARTERS.filter((s) => s.topic === topic);
    if (inGroup.length === 0) continue;
    const head = document.createElement("h4");
    head.className = "starter-group";
    head.textContent = name;
    const count = document.createElement("span");
    count.className = "count";
    count.textContent = inGroup.length;
    head.append(count);
    starterList.append(head);
    inGroup.forEach(drawStarter);
  }
}

// One starter row: its type, its linked title, who made it, and a switch.
function drawStarter(s) {
  const line = document.createElement("div");
  line.className = "source starter";
  if (offIds.includes(s.id)) line.classList.add("off");

  const kind = document.createElement("span");
  kind.className = "kind";
  kind.textContent = kindName(s.type);
  const title = document.createElement("a");
  title.className = "title";
  title.href = s.url;
  title.target = "_blank";
  title.rel = "noopener";
  title.textContent = s.title;
  const by = document.createElement("span");
  by.className = "by";
  by.textContent = s.by;

  // The switch: a real checkbox, with a label for screen readers.
  const label = document.createElement("label");
  label.className = "switch";
  const box = document.createElement("input");
  box.type = "checkbox";
  box.setAttribute("role", "switch");
  box.checked = !offIds.includes(s.id);
  const track = document.createElement("span");
  track.className = "track";
  const words = document.createElement("span");
  words.className = "sr";
  words.textContent = "Use " + s.title + " in my briefs";
  label.append(box, track, words);
  box.addEventListener("change", () => {
    offIds = offIds.filter((id) => id !== s.id);
    if (!box.checked) offIds.push(s.id);
    line.classList.toggle("off", !box.checked);
    saveOff();
    drawCoachLine();
  });

  line.append(kind, title, by, label);
  starterList.append(line);
}

document.addEventListener("signedin", () => { loadOff(); drawStarters(); });
document.addEventListener("signedout", () => { offIds = []; starterList.replaceChildren(); });
