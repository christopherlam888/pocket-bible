import fs from "node:fs";
import path from "node:path";

export type BookSlug = "matthew" | "mark" | "luke" | "john" | "acts";

export interface Verse {
  n: number;
  t: string;
}

export interface Chapter {
  n: number;
  verses: Verse[];
}

export interface Book {
  book: BookSlug;
  title: string;
  chapters: Chapter[];
}

export interface BookMeta {
  slug: BookSlug;
  title: string;
  name: string;
  chapters: number;
}

export const BOOK_ORDER: BookSlug[] = ["matthew", "mark", "luke", "john", "acts"];

const NAME: Record<BookSlug, string> = {
  matthew: "Matthew",
  mark: "Mark",
  luke: "Luke",
  john: "John",
  acts: "Acts",
};

// Runs at build time only (node fs), never shipped to the client bundle.
export function loadBook(slug: BookSlug): Book {
  const file = path.join(process.cwd(), "data", "bible", `${slug}.json`);
  return JSON.parse(fs.readFileSync(file, "utf8")) as Book;
}

export function bookMeta(slug: BookSlug): BookMeta {
  const b = loadBook(slug);
  return { slug, title: b.title, name: NAME[slug], chapters: b.chapters.length };
}

export function allBookMeta(): BookMeta[] {
  return BOOK_ORDER.map(bookMeta);
}
