// The tabs: Coach, Briefs, Prep, plus one brief on its own page. The address
// decides what shows (#briefs, #prep, #coach, or #brief/<id>), so a reload
// keeps the place and the back button works. No hash, or a hash we do not
// know, means Briefs: pasting a transcript is the main thing people come to
// do, so that is where they land, even though Coach is the first tab.

const TAB_NAMES = ["coach", "briefs", "prep"];

// Which section the address asks for: a tab name, or "brief" for #brief/<id>.
function currentSection() {
  const hash = location.hash.slice(1);
  if (hash.startsWith("brief/")) return "brief";
  return TAB_NAMES.includes(hash) ? hash : "briefs";
}

function showTab() {
  const name = currentSection();
  for (const section of TAB_NAMES.concat("brief")) {
    // Show one section and hide the others.
    document.getElementById("tab-" + section).hidden = section !== name;
  }
  // Mark the current link, so screen readers and the highlight know.
  // A brief's own page belongs to the Briefs tab.
  const tab = name === "brief" ? "briefs" : name;
  document.querySelectorAll("#tabs a").forEach((link) => {
    if (link.dataset.tab === tab) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

window.addEventListener("hashchange", showTab);
showTab();   // on load
