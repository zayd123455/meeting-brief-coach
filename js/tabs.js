// The three tabs: Briefs, Prep, Coach. The address decides which one shows
// (#briefs, #prep or #coach), so a reload keeps the tab and the back button
// works. No hash, or a hash we do not know, means Briefs.

const TAB_NAMES = ["briefs", "prep", "coach"];

function showTab() {
  let name = location.hash.slice(1);
  if (!TAB_NAMES.includes(name)) name = "briefs";
  for (const tab of TAB_NAMES) {
    // Show one section and hide the others.
    document.getElementById("tab-" + tab).hidden = tab !== name;
  }
  // Mark the current link, so screen readers and the underline know.
  document.querySelectorAll("#tabs a").forEach((link) => {
    if (link.dataset.tab === name) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

window.addEventListener("hashchange", showTab);
showTab();   // on load
