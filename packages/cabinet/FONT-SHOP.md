# The Apple ][ font shop

Status: design, nothing built. Don's idea, 21 December 2026.

Play a text adventure on the Apple ][ in any font you like. Browse a shop full of fonts beside the
machine, click one, and Zork changes typeface while you play. The Beagle Bros fonts are the
founding stock, free. Artists and developers can add their own.

## Two ways to change the font

### 1. Swap the character generator

A real Apple ][+ draws text from a character ROM on the motherboard. The Korz Apple has a socket
for it: set `apple.chargen` to 64 characters of 8 bytes and the next frame uses them
([chargen.ts](src/korz/apple2/chargen.ts)). An app can already name its own ROM (`chargen:` in
`APPS.yml`). The program never knows, so this works for anything that uses the text screen.

Hi-res fonts in the DOS Tool Kit's `.SET` format fit almost as they are: 96 characters of 8 bytes,
in ASCII order from the space. Putting one in the socket means reordering it: ROM characters 0 to
31 are ASCII 64 to 95, and 32 to 63 are ASCII 32 to 63. The ][+ has no lower case, so a `.SET`
font's small letters go unused until the socket holds more characters.

Every letter is at most 7 dots wide and 8 high.

### 2. Draw the text in the page

Beagle Bros' fonts are larger and proportional: an M is wider than an I. They are Applesoft shape
tables, and they don't fit a 7 by 8 cell. For these the page reads the text screen from the
Apple's memory, as the screen angel does ([talk.ts](src/korz/apple2/talk.ts)), and draws it in the
chosen font over the machine's picture.

Proportional text needs its own line breaks, so this view shows the story as a page of type rather
than a grid. Maps, menus and status lines that depend on the grid keep a fixed-width font. One key
shows the Apple's own screen again.

## The shop

A SvelteKit page, and a panel beside the machine:

- **Every font drawn in its own letters**, with the sample text you type, or the line now on the
  Apple's screen.
- **Try it on**: point at a font and the running game wears it; click to keep it.
- **Find**: by maker, year, height, fixed or proportional, has lower case, mood.
- **Take it with you**: download a `.SET` file, a shape table, or a disk image for a real Apple.
- **Make one**: a dot editor. Start from a blank or from a font whose terms allow it.

The page loads one small index and one picture sheet for each library, and fetches a font only
when it is tried, so browsing stays quick with thousands of them.

## A font's record

```yaml
id: example-gothic
title: Example Gothic
by: [example-artist]
year: 2026
format: set            # set (7 by 8) or shape (proportional)
height: 8
lower_case: true
terms: free, with credit
source: https://example.com/where-it-came-from
```

`by`, `terms` and `source` are required. A font without them isn't listed.

## Whose fonts

- **Beagle Bros: free.** Their catalog listed Shape Mechanic and Font Mechanic among the programs
  to give away, as Mark Munz, formerly of Beagle Bros, quoted it
  [in 1996](https://mirrors.apple2.org.za/ground.icaen.uiowa.edu/Collections/apple8/Beagle.Oldies/NOTICE.txt).
  The [Beagle Bros Software Repository](https://beagle.applearchives.com/vintage-software/) offers
  Shape Mechanic, Apple Mechanic and its Typefaces disk to use freely. The 1986 catalog adds that
  people writing programs for sale may use Shape Mechanic's fonts and routines without charge, with
  credit to Beagle Bros on the title screen and in the documentation. Bert Kersey and Mark
  Simonsen made Shape Mechanic; Mark and Jon Simonsen made Font Mechanic.
- **Apple's DOS Tool Kit fonts: not cleared.** They are copyright 1980 Apple Computer. The format is
  fine to use; the fonts stay out until we know the terms.
- **New fonts: the artist's.** They choose the terms, and the shop shows them.

## Beyond fonts

The same shelf can hold other small pixel art: tile sets, borders, icons, sprites and shape tables,
each with its maker, its terms and a machine to see it running on. Beagle Bros' Minipix clip art
could start it: the same 1986 catalog says "Use Minipix pictures in your programs-no charge!"

## Order of work

1. A `.SET` reader that fills the socket, with tests, and one new font of our own to try it with.
2. A font menu on the Apple page. Zork in another typeface.
3. A shape table reader, and Shape Mechanic's and Font Mechanic's fonts taken off their disks.
4. The story view, drawing proportional fonts.
5. The shop page.
6. The dot editor, and artists adding their own.

↑ [README](README.md) · [APPLE2](APPLE2.md) · [CARTRIDGES](CARTRIDGES.md)
