import { redirectFor } from "./urls.ts";

/** Leaves a Shorts page. replace() keeps it out of the history, so Back does not return to it. */
function leaveIfShorts(address: string): void {
  const target = redirectFor(address);
  if (target !== null) location.replace(target);
}

// A Shorts link opened directly. This runs before the page's own scripts.
leaveIfShorts(location.href);

// YouTube moves between pages without loading them, by changing the address from script.
window.navigation.addEventListener("navigate", (event) => leaveIfShorts(event.destination.url));
// A second look once YouTube says it has finished, in case the first was missed.
document.addEventListener("yt-navigate-finish", () => leaveIfShorts(location.href));

// The "Shorts" filter button above search results has no mark a stylesheet can select, only its
// text. Buttons are reused with new text, so each one is looked at again after every change.
new MutationObserver(() => {
  for (const chip of document.querySelectorAll("yt-chip-cloud-chip-renderer")) {
    chip.toggleAttribute("data-shorts-filter", chip.textContent.trim() === "Shorts");
  }
}).observe(document, { childList: true, subtree: true, characterData: true });
