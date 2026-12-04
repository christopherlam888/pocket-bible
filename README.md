# pocket-bible

Static site: the four Gospels and Acts in the Douay-Rheims text, with spiritual and doctrinal footnotes. Built with Next.js 14, exported to plain HTML in `out/`, deployable anywhere that serves files (Render static site included).

## Run locally

    npm install
    npm run build && npx serve out

## Add footnotes

Open `content/footnotes/<book>/<category>.md` and add one marker line plus the note text:

    3:16:7
    Note text goes here. Italics with *asterisks*, refs like (Luke 24, 35) link
    to that book's page.

- One file per book per category: `spiritual.md` and `doctrinal.md`.
- The marker line is `chapter:verse:wordnumber`. The number is the position of the word in the verse, counting from 1. For example, `3:16:7` anchors the 7th word of chapter 3, verse 16. Counting by position means the same word appearing twice in a verse has two different anchors (`3:16:2` and `3:16:9`, say, for the first and second "the").
- A verse can carry both a spiritual and a doctrinal note. Both categories share one continuous count per book, numbered in reading order, and the note's number is regular (1, 2, 3…). Its category shows in the marker: ✦ spiritual, ✧ doctrinal.
- Footnotes are linked both ways: the marker in the text jumps to the note, and the ↩ arrow at the end of every note jumps back to the exact word it came from.
- The note text is all yours — nothing is added to it. No verse reference is prefixed automatically; if you want one, write it in the note yourself.
- Start a line with `//` to leave a comment; blank lines separate nothing.
- Rebuild the site (`npm run build`) and the new note appears in that chapter. The build warns if a marker points past the last word of the verse.

## Citations

`content/citations.md` maps abbreviations to full titles, one per line:

    SJC = St. John Chrysostom, Homilies on the Gospel of St. John (c. 390)

The `/citations` page lists them. Use the abbreviation in a footnote as `(SJC 4, 2)`.

## Bible data

`data/bible/*.json` is generated from the [original Douay-Rheims repo](https://github.com/janvier-s/original-douay-rheims) (CC0). Only the five books are included.
