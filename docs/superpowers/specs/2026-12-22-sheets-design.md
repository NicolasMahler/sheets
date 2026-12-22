# Sheets: design

Status: approved. "(call)" marks a choice made by the builder, not requested by the owner.

## Intent

A home-screen app for filling in therapy worksheets and keeping a record of
them, so past sheets can be reviewed and talked about in therapy.

## Goals

- Pick a sheet from a plain list and fill it in on a phone.
- Look back through past sheets.
- Make adding another sheet a small, contained change.

## Non-goals

- No feelings menu. It may come later if it would be helpful.
- No accounts, sync or server. One device only.
- No charts, reminders or scoring. (call)
- No app lock; the device's own lock is the protection. (call)

## Must not happen

- Entries leaving the device, other than in a backup the owner exports.
- Losing writing because the app closed partway through.
- The source PDF, its wording, or personal details landing in the public repo.

## Approaches

1. **Plain HTML, CSS and JavaScript, no build step. Picked.** No dependencies
   to maintain and GitHub Pages serves it as is; slightly more handwritten UI code.
2. React with a build step. Easier to grow into complex screens, but adds
   packages and an automated build to maintain.

## Screens

- **Home:** unfinished drafts (if any), the list of sheets, a link to History.
- **Fill in:** the whole sheet on one scrolling page, ending in a Finish button. Saves as you type.
  Text boxes start small, grow with the text and cannot be resized by hand.
- **History:** finished sheets, newest first. Filter to starred. (call)
- **Entry:** clean reading view with star, edit and delete (delete confirms). (call)
- **Settings:** export a backup, restore a backup, date of last export. (call)

## Look

Follows the approved one-page mockup: white page, gray filled text boxes, blue
only for the chosen verdict, one near-black main button, no decoration.

## First sheet: Courtroom Trial

Prompts are written in our own words.

1. Accusation: the harsh thought (text)
2. Prosecution: evidence for it (text)
3. Defense: evidence against it (text)
4. Verdict: guilty (completely true) or not guilty (not completely true)
5. Fairer view: a more balanced way to see it (text)

Any part can be left blank, but not all of them. (call)

## How it works

- Each sheet is one file listing its title, parts, prompts and field types.
- Entries are stored in IndexedDB. The app asks the browser for persistent storage.
- Each entry keeps a copy of the questions it answered, so later changes to a
  sheet do not alter old entries.
- A backup is a readable, unencrypted JSON file. Restoring merges by entry; the
  most recently edited copy wins and nothing is deleted.
- A service worker makes the app work offline.
- A content security policy blocks connections to other sites.
- Light and dark follow the device setting.

## Hosting

Public GitHub repo named `sheets`, published with GitHub Pages. Commits use
GitHub's no-reply email address.

## Checks

Automated tests (Node's built-in runner, no packages) for sheet definitions,
backup and merge. Browser check at phone size: fill in, close mid-sheet and
resume, finish, star, edit, delete, export, restore, and offline use.
