# Infobox plugin: design notes

How to use it is in the [README](README.md). This is why it works the way it does.

- Your own designs are kept in the vault, because its git backup doesn't include `.obsidian`.
- Creature values come from the `statblock` block in the same note. If it can't be read, the row says so. The bridge plugin isn't needed.
- Marriages come from the Lineage Family Tree plugin, or the note's own `spouse` and `married` without it.
- Formulas aren't JavaScript, so a design can't run code. Their results are never saved to the note, so they can't go out of date. Bases can't see them: sorting by one needs a formula in the Base too.
- Opening a section isn't saved to the note.

## Look

The current box, using the plugin's own class names. It follows `--campaign-color`, floats right on desktop, and `[!blank|clear]` still ends the wrapping.

## Not included

Items, weapons and armour; editing in the box; a visual design editor; the statblock toggle; the title and pronunciation lines, which are outside the box.

## Tested

Checked in Obsidian 1.16.2 on Linux with the Minimal and ITS themes, using made-up notes. The vault uses Minimal:

- Text wraps beside the box in Live Preview and Reading view, and `[!blank|clear]` ends it.
- Clicking and typing beside the box work. With the cursor in the block it shows as code, and the box comes back afterwards.
- Links work on hover, click and Ctrl+click.
- Renaming an image keeps the link's text.
- In Obsidian's phone emulation, the box is full width above the text.

Still to check: the real vault with its own snippets, and a real phone.

Known problem: in Live Preview, scrolling down can make the box vanish just before its end leaves the screen, and the page jumps. Obsidian stops drawing the block once its line is far enough above the screen. The old callout does the same.

With readable line length on, Minimal puts the box at the edge of the pane in Live Preview, not the edge of the text. The vault looks to have it off, so both views match and nothing needs changing.
