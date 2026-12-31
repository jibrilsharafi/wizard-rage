# Publishing a version

The game is online in two places. A push updates only the first.

| Place | Address | How it updates |
| --- | --- | --- |
| GitHub Pages | https://jibrilsharafi.github.io/wizard-rage/ | By itself, at every push to `main` |
| itch.io | https://jibrilsharafi.itch.io/wizard-rage | By hand, one file |

Update both every time, itch.io right after GitHub Pages and without asking again, or friends with different versions may not find each other online.

## 1. Prepare

1. Give the version a number and its notes, see Versions in `AGENTS.md`.
2. Run `npm test` and look at the screens you changed.
3. Commit, with a clean `git status`.

## 2. GitHub Pages

1. Push to `main`. It is live for everybody, so an agent asks first, every time.
2. The Publish workflow tests, builds and puts it online: `gh run list --branch main --limit 1`, then `gh run watch <id> --exit-status`.
3. https://jibrilsharafi.github.io/wizard-rage/version.json must show the new number. Pages that are already open offer to reload within ten minutes.

## 3. itch.io

1. From the commit you pushed, run `npm run build`, then copy `dist/wizard-rage.html` to `dist/index.html`.
2. Open https://itch.io/dashboard, signed in, and choose Edit under Wizard Rage.
3. In Uploads press Upload files and choose `dist/index.html`. It takes the place of the old file. If the old one is still in the list, delete it.
4. Tick "This file will be played in the browser" on the new file. A new upload always loses it, and without it the page has no game.
5. Press Save and wait for "Saved".
6. Open the public page, start the game and check the version. The home says "What's new in ..." after an update, until it is read.

Leave the rest of the page as it is, unless the version changes what it says or shows.

An agent does this in Chrome, where the account is signed in. The file goes straight into the file input of the page, because the window to choose a file is outside the browser.

## If something is wrong

Revert the commit, give it a new version number and publish again in both places. An older number tells nobody to reload.
