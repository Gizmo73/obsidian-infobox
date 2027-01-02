# Campaign Infobox

An Obsidian plugin that draws an infobox beside a note from its properties. Personal use, on desktop and on Android. `README.md` says how it's used, and `PLAN.md` says why it works the way it does.

## Every session

1. Read `HANDOFF.md` first.
2. Work on a branch, never straight on `main`.
3. For anything beyond a small fix, give a short plan and wait for a yes before changing files.
4. Before finishing, update `HANDOFF.md` and commit it with the work.

## Commands

```
npm install
npm test
npm run build
```

`npm run build` also checks the types. Both it and the tests must pass before a commit. They need Node 22.18 or later.

## Where things are

- `src/main.ts`: start-up, the Insert infobox command, settings
- `src/box.ts`: draws the box, and redraws it when something it shows changes
- `src/designs.ts`, `src/pick.ts`: read designs, and choose between your own and the built-in ones
- `src/built-in.ts`, `designs/`: the 17 built-in designs
- `src/formula.ts`: calculated rows
- `src/statblock.ts`, `src/extended.ts`: values from statblocks, and what they inherit through `extends`
- `src/lineage.ts`: marriages and children, from the Lineage Family Tree plugin
- `src/insert.ts`: where the code block goes in a note
- `test/`: one file for each part tested

Don't read `main.js` or `package-lock.json`. They're generated and long.

## Rules

- **It must work on mobile.** Only use Obsidian's API and the browser. No Node or Electron modules in `src`.
- **No new packages** without asking.
- **The box only reads notes.** It never changes one. Only the Insert infobox command edits a note.
- **Formulas never run as JavaScript.** No `eval` or `new Function`.
- Lineage and the statblock plugin are optional. The box must still work without them.
- Hide empty rows and sections. Show a mistake in its own row, so the rest of the box still draws.
- Redraw only when something the box shows has changed. Clean up listeners in `onunload`.
- CSS classes start with `cinfobox`. Use Obsidian's CSS variables for colours.
- Keep logic that doesn't need Obsidian in its own file, with a test. Such files import each other with the `.ts` ending, so the tests can run them directly.
- Tabs for indents. Comments say why, not what.
- Plain British English in everything the user sees. No em dashes.
- When something the user sees changes, update `README.md`.

## Before saying it's done

1. List each thing that was asked for, with the test or check that proves it.
2. Try to break it: empty, missing and wrong-type properties, and a note with no tags.
3. Break the new code on purpose and run the tests. If they still pass, fix the tests. Then put the code back.
4. Run `npm test` and `npm run build` again after the last change.
5. Say plainly what you didn't or couldn't check, such as how it looks in Obsidian.

If a local model wrote the code, say so in `HANDOFF.md`, so Claude can review it before it's merged.

## Built file

`main.js` is committed. Run `npm run build` and commit it along with any change to `src` or `designs`. Never edit it by hand.

## Trying it in Obsidian

Use a spare test vault, never the real campaign vault. Copy `main.js`, `manifest.json` and `styles.css` to `.obsidian/plugins/campaign-infobox` in it, then turn the plugin off and on. Check Live Preview, Reading view and a narrow window.

## Releases

Only when asked. Set the version in `manifest.json`, `package.json` and `package-lock.json`, and push to `main`. Lee publishes the release on GitHub, and the Release workflow attaches the files. A version such as `0.12.0-beta.1` is a test release.
