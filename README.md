# Campaign Infobox

An Obsidian plugin that draws an infobox beside a note from its properties. Made for my own campaign vault.

It shows properties, links, images with captions and tabs, sections that open and close, calculated rows, and values from a note's statblock.

## Install

With BRAT, add `Gizmo73/obsidian-infobox` as a beta plugin and turn it on. Or by hand: put `main.js`, `manifest.json` and `styles.css` from the latest release in `.obsidian/plugins/campaign-infobox`, restart Obsidian, and turn on **Campaign Infobox** in Settings → Community plugins.

## Use

Run the command **Insert infobox**. It adds this to the top of the note:

````
```infobox
```
````

The note's tag chooses the design, such as `NPC`, `Creature` or `Settlement`. If it has none of those tags, the command asks what the note is about and puts, for example, `design: NPC` inside the block.

Then fill in the note's properties. Empty rows are hidden.

### Images

- Two or more real images get tabs. Images whose names start with `Placeholder` don't count.
- Any note can hold more alternatives in `art1`, `art2` and so on.
- The link's text is the caption: `art1: "[[Mask.png|In disguise]]"`.
- To name the tabs in one note, list them in the order they show: `tabs: [Standard, Disguise]` inside the block.

## Designs

Designs for 17 kinds of note are built in. To change one, choose it under **Change a design** in the settings: that copies it to your design folder and opens it. Yours is then used instead of the built-in one with the same name or tag. Delete your copy to go back.

Each note in the design folder is one design, and its `yaml` block says what the box shows. Editing it updates every open box. For a new kind of note, add a note of your own there.

- `order`: if a note's tags match two designs, the lower number wins.
- A `-` after a section's name makes it start closed.

### Values from other places

```yaml
- Type: { statblock: type, or: type }
- Challenge Rating: { statblock: [cr, cr_role], or: [cr, creatureRole] }
- Arrival Time: { note: Travel Calculator, field: arrivalTime }
```

- `statblock` reads the first `statblock` code block in the same note. If it doesn't have the value, `or` gives the properties to use instead. What a creature takes from another with `extends` counts too, with the [statblock plugin](https://github.com/Gizmo73/owlbear-obsidian-bestiary).
- `note` and `field` read a property of another note.
- `{ lineage: marriages }` lists who the person married, such as "1410 to Ann", from the [Lineage Family Tree](https://github.com/Gizmo73/obsidian-lineage) plugin. It includes marriages recorded only on the other person's note. Without Lineage, it uses the note's own `spouse` and `married`.
- `{ lineage: children }` lists everyone whose `mother` or `father` is this person, oldest first. It needs Lineage.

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
