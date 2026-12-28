# Design

Agreed 2026-12-27.

**Goal.** No YouTube Shorts in Chrome on a shared Windows home computer, for every Windows account
and Chrome profile, with nothing to set up and no way to switch it off. Normal YouTube must keep
working.

**What Chrome allows.** On a Windows computer in no domain, only Web Store items can be installed by
policy, so the extension is in the store (unlisted). A policy-installed extension cannot be disabled
or removed, and its site access cannot be withheld. Chrome on Windows cannot force an extension
into Incognito (`MandatoryExtensionsForIncognitoNavigation` is ChromeOS only), and Guest windows
have no extensions.

**Approaches.**

- Extension plus registry policy: picked.
- An existing extension: those checked have an off switch, or only hide links.
- `URLBlocklist` alone: it is checked when a page loads, and YouTube opens Shorts without loading one.
- A filtering Windows service: it would have to decrypt HTTPS with its own root certificate.

**Incognito and Guest.** Incognito stays, with youtube.com blocked there
(`IncognitoModeUrlBlocklist`, Chrome 147 and later). That policy does not reach Guest windows, so
Guest is off.
