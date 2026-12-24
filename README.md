# Campaign Infobox

An Obsidian plugin that draws an infobox beside a note from its properties. Made for my own vault. [PLAN.md](PLAN.md) has the full plan.

It shows properties, links, images with captions and tabs, sections that open and close, calculated rows, and values from a note's statblock.

## Install

With BRAT, add `Gizmo73/obsidian-infobox` as a beta plugin, then do steps 3 and 4. Or by hand:

1. Make a folder called `campaign-infobox` in the vault's `.obsidian/plugins`.
2. Put `main.js`, `manifest.json` and `styles.css` from this repo in it, and restart Obsidian.
3. Turn on **Campaign Infobox** in Settings → Community plugins.
4. In its settings, choose a design folder and select **Import**.

## Use

Add an empty `infobox` code block to the top of a note:

````
```infobox
```
````

The design is chosen by the note's tag. To pick one yourself, put `design: NPC` inside the block.

### Images

- Two or more real images get tabs. Images whose names start with `Placeholder` don't count.
- Any note can hold more alternatives in `art1`, `art2` and so on.
- The link's text is the caption: `art1: "[[Mask.png|In disguise]]"`.
- To name the tabs in one note, list them in the order they show: `tabs: [Standard, Disguise]` inside the block.

## Designs

Each note in the design folder is one design, and its `yaml` block says what the box shows. Editing it updates every open box. The ones in [designs](designs) are the starting set.

- `order`: if a note's tags match two designs, the lower number wins.
- A `-` after a section's name makes it start closed.

### Values from other places

```yaml
- Type: { statblock: type, or: type }
- Challenge Rating: { statblock: [cr, cr_role], or: [cr, creatureRole] }
- Arrival Time: { note: Travel Calculator, field: arrivalTime }
```

- `statblock` reads the first `statblock` code block in the same note. If it doesn't have the value, `or` gives the properties to use instead.
- `note` and `field` read a property of another note.

### Calculated rows

```yaml
- Age: { formula: "(died or year) - born" }
- Status: { formula: 'if(died, "Dead", "Alive")' }
- Due: { formula: "[fc-date.day] + ' ' + [fc-date.month]" }
```

- A name is a property of the note. Use square brackets if it has a space, a hyphen or a dot: `[raised by]`.
- `year` is the current year of the note's own campaign. For a note tagged `LiS`, it's the `year-LiS` property of the note chosen in **Campaign years note**. It's empty if the campaign has no year.
- `a or b` uses the first one that's filled in and isn't false.
- You can use `+ - * /`, `= != < <= > >=`, `if(test, yes, no)` and `round(number, places)`. `+` also joins text.
- If a sum needs something that's empty, the row is hidden. A mistake shows an error in the row, and mistakes in how a formula is written are also listed in the settings.

**Import** adds any designs you don't have. If yours differ from the repo's, it asks before replacing them.

## Convert old infoboxes

**Convert old infoboxes**, in the settings or the command palette, swaps the old callouts for the new block, one type of note at a time.

- It lists every note first. Select a note's name to see its changes, and untick any to leave out.
- It also removes the hidden blocks and `*_display` properties the old box needed. Nothing else in the note changes.
- Notes it isn't sure about are listed with the reason, and never changed.
- **Undo** puts the last conversion back, then the one before it. Notes edited since are left alone. The undo data is kept in the plugin's folder, so removing the plugin deletes it.

Back up your vault first.

## Build

```
npm install
npm test
npm run build
```

## Release

1. Set the new version in `manifest.json` and `package.json`, and push it to `main`.
2. Tag it with the same number, such as `0.2.0` with no `v`, or publish a GitHub release with that new tag.

The Release workflow then builds the plugin and attaches the files BRAT needs. To redo a version, run the workflow from the Actions tab and enter its tag.
