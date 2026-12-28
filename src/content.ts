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
