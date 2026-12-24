# Infobox plugin: plan

Replaces the callout, table and Meta Bind infoboxes. Personal use, desktop and mobile. Items marked **?** are suggestions, not agreed yet.

## In a note

An empty code block. The design is chosen by the note's tag.

````
```infobox
```
````

If a note matches two designs, the one higher in the order wins (Deity before NPC). `design: NPC` inside the block overrides that.

## Designs

Kept in the vault, one note per design, in a folder picked in settings. The vault's git backup doesn't include `.obsidian`, so designs kept in plugin settings wouldn't be backed up.

NPC:

```yaml
order: 30
tag: NPC
images:
  - art: Standard
  - art1: Alternative
sections:
  - Bio:
      - Voice: Voice
      - Gender: gender
      - Species: species
      - Age: { formula: "(died or year) - born" }
      - Pronouns: pronouns
      - Sexuality: sexuality
      - Aliases: aliases
      - Titles: titles
  - Dates:
      - Born: born
      - Died: died
  - Family-:           # starts closed ?
      - Mother: mother
      - Father: father
      - Married: { lineage: marriages }
      - Raised by: raised by
  - Info:
      - Languages: languages
      - Occupations: occupation
      - Organisations: organisations
      - Religions: religions
      - Condition: condition
      - Current Location: currentLocation
```

Creature:

```yaml
order: 40
tag: Creature
images:
  - art
sections:
  - Details:
      - Aliases: aliases
      - Type: { statblock: type, or: type }
      - Environment: environment
      - Challenge Rating: { statblock: [cr, cr_role], or: [cr, creatureRole] }
```

- `order` decides between two matching designs: the lower number wins.
- The starting set is in this repo's `designs` folder. **Import** in the plugin's settings downloads it into the design folder, and asks before replacing any that differ.
- Lists go on separate lines, links work, and empty rows and sections are hidden.
- Click a section heading to close or open it. As with callouts, a `-` after the name in the design means it starts closed. Opening one isn't saved to the note.
- A row can read another note: `Arrival Time: { note: Travel Calculator, field: arrivalTime }`.
- Marriages come from the Lineage Family Tree plugin, or the note's own `spouse` and `married` without it.
- Creature values come from the `statblock` block in the same note, or else its properties. If the block can't be read, the row says so. The bridge plugin isn't needed. Environment stays a property, because almost no statblocks have it.

## Images and tabs

- Tabs appear when a note has two or more real images. `Placeholder*` images don't count.
- With one real image, only that shows. With none, the first placeholder shows.
- The link's text is the caption, shown under its image: `art1: "[[Grimtooth.png|Disguised as a bugbear]]"`.
- Any note can hold more alternatives in `art1`, `art2` and so on. **?**
- Tabs have short names from the design (Standard, Alternative, Alternative 2; Symbol and Portrait for deities). A note can rename its own in the code block: `tabs: [Standard, Disguise]`. **?**
- If the tabs are wider than the box, the row of tabs scrolls sideways.

## Calculated rows

A row can have a formula instead of a property. It's written once in the design, and worked out whenever the box is drawn.

```yaml
- Age: { formula: "(died or year) - born" }
- Years dead: { formula: "year - died" }
- Status: { formula: 'if(died, "Dead", "Alive")' }
```

- A name means that property in the note. Names with spaces, or values inside another property, go in square brackets: `[raised by]`, `[fc-date.day]`.
- `year` is built in: the year of the note's own campaign, from `Vault Hub`.
- `a or b` uses the first one that isn't empty.
- Version 1 has `+ - * /`, comparisons, `if()`, `round()` and joining text. It isn't JavaScript, so a design can't run code.
- If a value the sum needs is empty, the row is hidden. If the formula itself is wrong, the row shows an error.
- Results are never saved to the note, so they can't go out of date. Bases can't see them, so sorting by one needs a formula in the Base too.

### Age

- `Vault Hub` gets `year-LiS`. The other campaigns show no age until they get a year too (`year-CoS`, `year-FH`, `year-OS`). `currentYear` stays until the old boxes are gone.
- No campaign tag, no year or no `born`: no age row.

## Look

The current box, using the plugin's own class names. It follows `--campaign-color`, floats right on desktop, and `[!blank|clear]` still ends the wrapping.

## Version 1

**In:** everything above, for NPC, player, deity, creature, location types, organisation, vehicle, letter and literature. The box updates when the note, the hub or a design changes.

**Out:** items, weapons and armour; editing in the box; a visual design editor; the statblock toggle; the title and pronunciation lines, which are outside the box and stay as they are.

## Moving over 1,817 notes

Three commands, each with a button in the plugin's settings. They show their changes first, and can undo them. **Fix broken properties** and **Add missing campaign tags** do steps 1 and 2, apart from the field names in the templates. **Convert old infoboxes** does steps 3 to 5. Of the 1,836 notes with an old box, templates included, 5 are left to do by hand.

1. Fix the 19 notes with broken properties, and the wrong field names in the Deity, Vehicle, Point of Interest, Geography and Landmass templates.
2. Add `LiS` to the 88 untagged NPCs, as a previewed step.
3. Update the templates, so new notes start with the new box.
4. Try one small type, then NPCs and deities, then the 1,517 creatures.
5. In each note, swap the old box for the block, and remove the hidden list blocks and `*_display` properties. Boxes that don't match a known version are listed, not changed.
   - Tabs need no copying when they show the images the design already reads: `art` and `art1`, or `artSymbol` and `art` for deities. All 237 notes with tabs do.
   - Tabs with other names keep them, as `tabs: [...]` in the new block. Tabs showing anything else are listed, not changed.
6. Remove `cr-proper` only after `Database - Bestiary.base` stops using it. Creature properties shrink after that.

## Test before building the rest

Checked in Obsidian 1.16.2 on Linux with the Minimal and ITS themes, using made-up notes. The vault uses Minimal:

- Text wraps beside the box in Live Preview and Reading view, and `[!blank|clear]` ends it.
- Clicking and typing beside the box work. With the cursor in the block it shows as code, and the box comes back afterwards.
- Links work on hover, click and Ctrl+click.
- Renaming an image keeps the link's text.
- In Obsidian's phone emulation, the box is full width above the text.

Still to check: the real vault with its own snippets, and a real phone.

Known problem: in Live Preview, scrolling down can make the box vanish just before its end leaves the screen, and the page jumps. Obsidian stops drawing the block once its line is far enough above the screen. The old callout does the same.

With readable line length on, Minimal puts the box at the edge of the pane in Live Preview, not the edge of the text. The vault looks to have it off, so both views match and nothing needs changing.
