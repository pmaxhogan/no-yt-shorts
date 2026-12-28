# No YT Shorts

A Chrome extension that blocks YouTube Shorts and leaves normal videos alone.

- Shorts are hidden in search, feeds, channel pages, the side menu and next to videos.
- A Shorts link opens the YouTube home page instead.
- There is nothing to set up and nothing to switch off: no popup, no options, no permissions
  beyond running on youtube.com. It collects nothing and sends nothing.

A Short opened as a normal video (`/watch?v=...`) still plays, one at a time: nothing in the
address tells it apart from any other video.

## Block Shorts for everyone on a Windows computer

**Not ready yet:** the extension is not published in the Chrome Web Store, so Chrome cannot install
it. Until then `install.reg` only changes Incognito and Guest windows.

1. Download [`windows/install.reg`](windows/install.reg) (the "Download raw file" button).
2. Double-click it while signed in to an administrator account, and answer Yes.
3. Close Chrome completely and open it again. The extension installs itself within a minute.

This covers every Windows account and every Chrome profile, including new ones. Nobody can turn
the extension off or remove it in Chrome; undoing it takes an administrator.

| Window    | What happens                                                                   |
| --------- | ------------------------------------------------------------------------------ |
| Normal    | YouTube works, without Shorts                                                  |
| Incognito | Works, but youtube.com does not open: Chrome cannot force an extension into it |
| Guest     | Turned off: Guest windows have no extensions                                   |

To check it, open `chrome://policy` and `chrome://extensions`. To undo it, run
[`windows/undo.reg`](windows/undo.reg) the same way. Other browsers are not affected.

## Development

`npm ci`, then `npm run check`, `npm run e2e` (made-up pages) and `npm run e2e:live` (the real
YouTube, signed out). `npm run build` writes `dist/`, which "Load unpacked" takes.

MIT licensed. YouTube is a trademark of Google LLC. This project is not affiliated with Google.
