import fs from "node:fs";
import path from "node:path";
import type { BookSlug } from "./books";

export type Category = "spiritual" | "doctrinal";

export interface Footnote {
  chapter: number;
  verse: number;
  wordNo: number; // 1-based position of the word within the verse
  category: Category;
  text: string; // inline markdown rendered at build time
  file: string; // source file basename, for error messages
  line: number;
}

export interface Anchor {
  chapter: number;
  verse: number;
  wordNo: number;
  category: Category;
}

// Split inline markdown into runs the chapter page can render:
// plain text, *italic*, and citation refs like (John 3, 5).
export type Run =
  | { kind: "text"; text: string }
  | { kind: "italic"; text: string }
  | { kind: "ref"; text: string; book: string; rest: string };

const CATEGORY_OF_FILE: Record<string, Category> = {
  "spiritual.md": "spiritual",
  "doctrinal.md": "doctrinal",
};

export const CATEGORY_SYMBOL: Record<Category, string> = {
  spiritual: "\u2726", // ✦ four-pointed star
  doctrinal: "\u2727", // ✧ white four-pointed star
};

// Roman numerals keep footnotes in a shape distinct from verse numbers.
const ROMAN: string[] = [
  "i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x",
  "xi", "xii", "xiii", "xiv", "xv", "xvi", "xvii", "xviii", "xix", "xx",
];

export function roman(n: number): string {
  if (n >= 1 && n < ROMAN.length + 1) return ROMAN[n - 1];
  return String(n);
}

function romanToNumber(s: string): number | null {
  const i = ROMAN.indexOf(s);
  return i === -1 ? null : i + 1;
}

/**
 * Parse one footnote markdown file.
 *
 * Format, designed for non-technical editors:
 *
 *   3:16:7
 *   Note text. May span multiple lines until the next marker
 *   or the end of the file.
 *
 * The marker is chapter:verse:wordnumber, where wordnumber is the
 * 1-based position of the word in that verse ("3:16:7" anchors the
 * seventh word of verse 3:16). Counting words by position means the
 * same word appearing twice in a verse has two distinct anchors.
 *
 * Blank lines and // comments are ignored.
 */
export function parseFootnotes(slug: BookSlug, category: Category): Footnote[] {
  const file = path.join(process.cwd(), "content", "footnotes", slug, `${category}.md`);
  const raw = fs.readFileSync(file, "utf8");
  const lines = raw.split(/\r?\n/);

  const notes: Footnote[] = [];
  let current: Footnote | null = null;
  let body: string[] = [];

  const push = () => {
    if (current) {
      current.text = body.join(" ").trim().replace(/\s+/g, " ");
      if (current.text) notes.push(current);
    }
    current = null;
    body = [];
  };

  lines.forEach((line, idx) => {
    const lineno = idx + 1;
    const trimmed = line.trim();

    const marker = trimmed.match(/^(\d+):(\d+):(\d+)\s*$/);
    if (marker) {
      push();
      current = {
        chapter: parseInt(marker[1], 10),
        verse: parseInt(marker[2], 10),
        wordNo: parseInt(marker[3], 10),
        category,
        text: "",
        file: `${slug}/${category}.md`,
        line: lineno,
      };
      return;
    }

    if (trimmed === "" || trimmed.startsWith("//")) return;
    if (current) body.push(trimmed);
  });
  push();

  return notes;
}

export function loadFootnotes(slug: BookSlug): Footnote[] {
  const spiritual = parseFootnotes(slug, "spiritual");
  const doctrinal = parseFootnotes(slug, "doctrinal");
  return [...spiritual, ...doctrinal];
}

// One numbering across both categories per book: markers follow file order,
// interleaving whichever file comes first for the same anchor.
export function assignNumbers(notes: Footnote[]): Map<Anchor, number> {
  const numbers = new Map<Anchor, number>();
  for (const note of notes) {
    const key: Anchor = {
      chapter: note.chapter,
      verse: note.verse,
      wordNo: note.wordNo,
      category: note.category,
    };
    if (numbers.has(key)) continue; // first definition wins, duplicates reported at build
    numbers.set(key, numbers.size + 1);
  }
  return numbers;
}

export function notesForChapter(notes: Footnote[], chapter: number): Footnote[] {
  return notes.filter((n) => n.chapter === chapter);
}

/** Split inline markdown (italics + scripture refs) into renderable runs. */
export function runs(text: string): Run[] {
  const out: Run[] = [];
  const re = /(\*[^*]+\*)|\(([^()]*?)\s+(\d+[^\s()]*)\)/;
  let rest = text;
  while (rest) {
    const m = re.exec(rest);
    if (!m) {
      out.push({ kind: "text", text: rest });
      break;
    }
    if (m.index > 0) out.push({ kind: "text", text: rest.slice(0, m.index) });
    if (m[1]) {
      out.push({ kind: "italic", text: m[1].slice(1, -1) });
    } else {
      // capture the last whitespace-separated token of the book part as the
      // book name ("Luke 24," -> book "Luke", chapter "24"), so citation
      // shorthand like (SJC 4, 2) keeps its abbreviation intact
      const m2 = /^(.*)\s(\d+),?$/.exec(m[2].trim());
      if (m2) {
        out.push({ kind: "ref", text: m[0], book: m2[1], rest: `${m2[2]}, ${m[3]}` });
      } else {
        out.push({ kind: "ref", text: m[0], book: m[2], rest: m[3] });
      }
    }
    rest = rest.slice(m.index + m[0].length);
  }
  return out;
}
