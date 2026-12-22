# Sheets

A small app for filling in worksheets and looking back on them. It works offline
and installs to a phone's home screen.

**Your entries never leave your device.** They are stored in the browser, not in
this repository. Clearing the browser's data deletes them, so save a backup from
Settings now and then.

On an iPhone, add the app to the home screen before you start: Safari and the
installed app keep separate copies.

## Adding a sheet

1. Copy `js/sheets/courtroom-trial.js` and change its id, title, summary and fields.
   A field is `text` or `choice`.
2. List it in `js/sheets/index.js` and in `FILES` in `sw.js`.
3. Run `npm test` and set `VERSION` in `sw.js` to the value it prints.

Write prompts in your own words; published worksheets are usually copyrighted.

There is nothing to install or build. The app is served as is by GitHub Pages.
