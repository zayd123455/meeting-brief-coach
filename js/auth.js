// Sign-in and sign-out with Supabase, and switching between the signed-out
// and signed-in views. Also holds two small helpers the other files share:
// setMsg (show a message under a box) and getToken (the session token that
// our /api functions need).
//
// When the person changes, this file fires a "signedin" or "signedout" event
// on the document. sources.js and briefs.js listen for those.

const signedOutView = document.getElementById("signed-out");
const signedInView = document.getElementById("signed-in");
const whoBox = document.getElementById("who");
const authForm = document.getElementById("auth-form");
const authMsg = document.getElementById("auth-msg");
let creating = false;    // false = Sign in, true = Create account
let currentUserId = null;

// Show a message under a box. kind is "error" or "status". Empty text clears it.
function setMsg(el, text, kind) {
  el.textContent = text;
  el.className = "msg " + (kind || "");
}

// ---- Errors that say what went wrong (PRD decision 22) ----

// Show an error box under a box: a short bold headline, then one line saying
// what to do.
function showError(el, headline, detail) {
  const head = document.createElement("strong");
  head.textContent = headline;
  const rest = document.createElement("span");
  rest.textContent = detail;
  el.replaceChildren(head, rest);
  el.className = "msg error";
}

// A failed /api answer as an Error that remembers its HTTP status and our
// error code (for example 502 and "model_busy").
async function apiError(response) {
  let code = "";
  try { code = (await response.json()).error || ""; } catch (err) { /* no body */ }
  return Object.assign(new Error(code || "failed"), { status: response.status, code });
}

// What went wrong, in words: [headline, what to do]. `what` is "brief" or
// "prep notes"; `kept` says what the page has kept for Retry.
function explainFailure(err, what, kept) {
  const e = err || {};
  const offline = !navigator.onLine || e instanceof TypeError || /failed to fetch/i.test(e.message || "");
  if (offline) return ["You're offline.", "Check your connection, then press Retry. " + kept];
  if (e.status === 401) return ["You've been signed out.", "Sign in again, then press Retry. " + kept];
  if (e.code === "model_busy") return ["The AI is busy right now.", "Wait a few seconds, then press Retry. " + kept];
  if (e.code === "model_no_credit") return ["The AI key has run out of credit.", "No " + what + " can be written until it is topped up, so Retry will not help yet. " + kept];
  if (e.code === "model_error") return ["The AI's answer was unusable.", "This happens now and then: press Retry. " + kept];
  if (e.stage === "save") return ["Your " + what + " could not be saved.", "Press Retry to write and save it again. " + kept];
  return ["Could not write your " + what + " right now.", "Press Retry. " + kept];
}

// The access token of the signed-in person, or null.
async function getToken() {
  try {
    const { data } = await db.auth.getSession();
    return data.session ? data.session.access_token : null;
  } catch (err) {
    return null;
  }
}

// Switch the form between Sign in and Create account.
function setMode(isCreating) {
  creating = isCreating;
  const word = creating ? "Create account" : "Sign in";
  document.getElementById("auth-title").textContent = word;
  document.getElementById("auth-submit").textContent = word;
  document.getElementById("auth-toggle").textContent = creating
    ? "Already have an account? Sign in"
    : "New here? Create an account";
  document.getElementById("password").autocomplete = creating ? "new-password" : "current-password";
  setMsg(authMsg, "", "");
}

document.getElementById("auth-toggle").addEventListener("click", () => setMode(!creating));

// Turn a Supabase error into plain words.
function plainAuthError(error) {
  const text = (error.message || "").toLowerCase();
  if (text.includes("invalid login")) return "That email and password do not match.";
  if (text.includes("already registered")) return "That email already has an account. Choose Sign in.";
  if (text.includes("password")) return "The password needs at least 6 characters.";
  if (text.includes("valid email") || text.includes("invalid email")) return "That email does not look right.";
  return "Could not sign you in: " + error.message;
}

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = document.getElementById("auth-submit");
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  button.disabled = true;
  setMsg(authMsg, creating ? "Creating your account…" : "Signing in…", "status");
  try {
    const result = creating
      ? await db.auth.signUp({ email, password })
      : await db.auth.signInWithPassword({ email, password });
    if (result.error) {
      setMsg(authMsg, plainAuthError(result.error), "error");
    } else if (!result.data.session) {
      // Happens only if "Confirm email" is switched on in Supabase.
      setMsg(authMsg, "Account created. Check your email to confirm it, then sign in.", "status");
    }
    // On success onAuthStateChange below switches the view.
  } catch (err) {
    setMsg(authMsg, "Could not reach the sign-in service. Check your connection and try again.", "error");
  }
  button.disabled = false;
});

document.getElementById("sign-out").addEventListener("click", async () => {
  try {
    await db.auth.signOut();
  } catch (err) {
    // If sign-out fails there is nothing useful to tell the person; try again.
  }
});

// Show the right view for whoever is (or is not) signed in.
function showSession(session) {
  const user = session ? session.user : null;
  signedOutView.hidden = !!user;
  signedInView.hidden = !user;
  whoBox.hidden = !user;
  document.getElementById("tabs").hidden = !user;   // the tabs show only when signed in
  document.getElementById("user-email").textContent = user ? user.email : "";
  const newId = user ? user.id : null;
  if (newId === currentUserId) return;      // same person: nothing to reload
  currentUserId = newId;
  // setTimeout lets Supabase finish its own work before the other files
  // start calling it.
  if (user) {
    setTimeout(() => document.dispatchEvent(new Event("signedin")), 0);
  } else {
    authForm.reset();
    setTimeout(() => document.dispatchEvent(new Event("signedout")), 0);
  }
}

// Fires once on page load (this restores a saved session) and on every
// sign-in, sign-out and token refresh.
// We wait for DOMContentLoaded so that sources.js and briefs.js, which load
// after this file, are already listening for "signedin" when it fires.
// Without the wait, a saved session could be restored before they were ready
// and the lists would stay empty.
document.addEventListener("DOMContentLoaded", () => {
  db.auth.onAuthStateChange((event, session) => showSession(session));
});
