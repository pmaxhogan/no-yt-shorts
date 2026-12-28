/** Where a Shorts address goes instead, or null when the address is not a Shorts page. */
export function redirectFor(address: string): string | null {
  const url = new URL(address);
  if (url.hostname !== "youtube.com" && !url.hostname.endsWith(".youtube.com")) return null;

  // The Shorts player, and the page of clips that use one sound.
  if (/^\/shorts(\/|$)/.test(url.pathname) || /^\/source\/[^/]+\/shorts\/?$/.test(url.pathname)) {
    return `${url.origin}/`;
  }
  // The Shorts tab of a channel or hashtag: show the channel or hashtag itself.
  const tab = /^(\/(?:@[^/]+|(?:channel|c|user|hashtag)\/[^/]+))\/shorts\/?$/.exec(url.pathname);
  return tab ? `${url.origin}${tab[1]}` : null;
}
