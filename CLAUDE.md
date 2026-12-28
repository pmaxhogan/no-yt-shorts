# no-yt-shorts

A Chrome extension (Manifest V3) that blocks YouTube Shorts, and the Windows registry files that
install it for everyone on a computer. `docs/design.md` says why it is built this way.

## Commands

- `npm run check` - typecheck, eslint, prettier, ASCII check, unit tests with coverage. Run before every commit.
- `npm run e2e` - build, then drive the extension in Chromium against made-up pages.
- `npm run e2e:live` - the same against the real YouTube, signed out. Run after changing any rule.
- `npm run zip` - build and write the store package.

## Layout

- `src/urls.ts` - which addresses are Shorts and where they go. `src/content.ts` - applies that. `src/hide.css` - hides Shorts.
- `windows/` - `install.reg`, `undo.reg`, and `check.mjs`, which `windows.yml` runs against real Chrome on Windows.
- `store/listing.md` - the copy of what is in the store dashboard.

## Rules

- No popup, options, storage, background worker or permissions. Never add a way to turn it off.
- A rule must name a Shorts element or a card whose own link is a Short. No positional selectors.
- `install.reg` uses value name 7001 so that it overwrites nobody's list entries; `undo.reg` removes exactly the same.
- This repo is public: nothing about anyone's computer or family. No attribution lines in commits.
- A push to main that changes the package is published to the Web Store by `publish.yml`.

<!-- stack:begin (managed by the stack plugin; edit via /stack:remember or by hand, keep the markers) -->

## Stack

- scope: pmaxhogan
- mode: deploy.target=chrome-web-store
- mode: deps.dependabot-mechanism=workflow-run
- mode: stack.type=node-ts
- mode: test.coverage-ratchet=compare-job

<!-- stack:end -->
