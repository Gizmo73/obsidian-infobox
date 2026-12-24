# Campaign Infobox

An Obsidian plugin that draws an infobox beside a note from its properties. Made for my own vault. [PLAN.md](PLAN.md) has the full plan.

**This is an early test build**, for checking that text wraps beside the box. It shows properties, links, images with captions and tabs, and sections that open and close. Calculated rows and reading statblocks aren't built yet.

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

**Import** adds any designs you don't have. If yours differ from the repo's, it asks before replacing them.

## Build

```
npm install
npm run build
```

## Release

1. Set the new version in `manifest.json` and `package.json`, and push it to `main`.
2. Tag it with the same number, such as `0.2.0` with no `v`, or publish a GitHub release with that new tag.

The Release workflow then builds the plugin and attaches the files BRAT needs. To redo a version, run the workflow from the Actions tab and enter its tag.
