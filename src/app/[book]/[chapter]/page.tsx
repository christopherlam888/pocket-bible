import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BOOK_ORDER, loadBook } from "@/lib/books";
import { loadFootnotes, runs, roman, CATEGORY_SYMBOL, type Footnote } from "@/lib/footnotes";
import FootnoteRun from "@/components/FootnoteRun";

interface Props {
  params: { book: string; chapter: string };
}

// (Book Chapter, Verse) references inside footnotes become links when the
// book is one of the five in this site.
const SITE_BOOKS: Record<string, string> = {
  matt: "matthew",
  matthew: "matthew",
  mark: "mark",
  luke: "luke",
  lucas: "luke",
  john: "john",
  acts: "acts",
};

export function generateStaticParams() {
  const out: { book: string; chapter: string }[] = [];
  for (const book of BOOK_ORDER) {
    const b = loadBook(book);
    for (const c of b.chapters) out.push({ book, chapter: String(c.n) });
  }
  return out;
}

export const dynamicParams = false;

function find(params: Props["params"]) {
  if (!BOOK_ORDER.includes(params.book as any)) return null;
  const book = loadBook(params.book as any);
  const n = parseInt(params.chapter, 10);
  const chapter = book.chapters.find((c) => c.n === n);
  if (!chapter) return null;
  return { book, chapter };
}

export function generateMetadata({ params }: Props): Metadata {
  const hit = find(params);
  if (!hit) return {};
  return { title: `${cap(hit.book.book)} ${hit.chapter.n}` };
}

function cap(slug: string): string {
  return slug === "acts" ? "Acts" : slug[0].toUpperCase() + slug.slice(1);
}

interface Mark {
  wordNo: number; // 1-based position of the word within the verse
  category: "spiritual" | "doctrinal";
  number: number;
}

export default function ChapterPage({ params }: Props) {
  const hit = find(params);
  if (!hit) notFound();
  const { book, chapter } = hit;
  const notes = loadFootnotes(book.book).filter((n) => n.chapter === chapter.n);

  // number notes in verse order, and remember the anchor positions per verse
  const marks = new Map<number, Mark[]>();
  notes.forEach((n) => {
    const arr = marks.get(n.verse) ?? [];
    arr.push({ wordNo: n.wordNo, category: n.category, number: 0 });
    marks.set(n.verse, arr);
  });

  const perVerse = new Map<number, Footnote[]>();
  notes.forEach((n) => {
    const arr = perVerse.get(n.verse) ?? [];
    arr.push(n);
    perVerse.set(n.verse, arr);
  });

  // stable numbers across both categories: spiritual file first, then doctrinal,
  // for entries not already numbered; displayed in verse order below.
  const ordered = [...notes].sort((a, b) => a.verse - b.verse || a.wordNo - b.wordNo);
  ordered.forEach((n) => {
    const mark = marks.get(n.verse)!.find((m) => m.wordNo === n.wordNo);
    if (mark) mark.number = ordered.indexOf(n) + 1;
  });

  const allMarks: [number, Mark][] = [];
  marks.forEach((arr, verse) => arr.forEach((m) => allMarks.push([verse, m])));

  return (
    <>
      <p className="crumb">
        <Link className="back" href={`/${book.book}/`}>
          {cap(book.book)}
        </Link>
        <span className="sep">/</span>
        <span>{chapter.n}</span>
      </p>

      <h1 className="h-title" style={{ marginBottom: "1.4rem" }}>
        {cap(book.book)} {chapter.n}
      </h1>

      <div className="read">
        {chapter.verses.map((v) => (
          <VerseText
            key={v.n}
            book={book.book}
            chapter={chapter.n}
            verse={v.n}
            text={v.t}
            marks={marks.get(v.n) ?? []}
          />
        ))}
      </div>

      <section className="notes" aria-label="Footnotes">
        <h2>Footnotes</h2>
        {ordered.map((n, i) => (
          <p key={`${n.verse}-${n.wordNo}-${n.category}`} className={`note ${n.category}`}>
            <span className="num">
              <a id={`fn-${i + 1}`} href={`#fnref-${i + 1}`} className="fn-target" />
              {roman(i + 1)}
              <span className="sym" style={{ marginLeft: "0.25em", color: "inherit" }}>
                {CATEGORY_SYMBOL[n.category]}
              </span>
            </span>
            <span className="body">
              <VerseRef verse={n.verse} />{" "}
              <FootnoteRun runs={runs(n.text)} />
            </span>
          </p>
        ))}
      </section>

      {allMarks.length === 0 ? null : (
        <FootnoteMarkLegend />
      )}
    </>
  );
}

function VerseText({
  book,
  chapter,
  verse,
  text,
  marks,
}: {
  book: string;
  chapter: number;
  verse: number;
  text: string;
  marks: Mark[];
}) {
  if (marks.length === 0) {
    return (
      <p className="verse">
        <span className="vn">{verse}</span> {text}
      </p>
    );
  }

  // Split into whitespace-separated words; the number in the marker is the
  // 1-based position of the word in the verse, so the same word appearing
  // twice in a verse has two distinct anchors. Out-of-range anchors are
  // reported at build time and render unanchored.
  const words = text.split(/\s+/).filter(Boolean);

  const byPos = new Map<number, Mark[]>();
  marks.forEach((m) => {
    if (m.wordNo < 1 || m.wordNo > words.length) {
      console.warn(
        `[footnote] ${book} ${chapter}:${verse}: word ${m.wordNo} out of range (verse has ${words.length} words)`
      );
      return;
    }
    const arr = byPos.get(m.wordNo) ?? [];
    arr.push(m);
    byPos.set(m.wordNo, arr);
  });

  const parts: React.ReactNode[] = words.map((w, i) => {
    const pos = i + 1;
    const here = byPos.get(pos);
    if (!here || here.length === 0) {
      return <span key={`w${pos}`}>{w} </span>;
    }
    return (
      <span key={`w${pos}`} className="w">
        {w}
        {here.map((m, j) => (
          <a
            key={j}
            id={`fnref-${m.number}`}
            href={`#fn-${m.number}`}
            className={`fn-link ${m.category}`}
            aria-label={`Footnote ${roman(m.number)} on word ${pos}`}
          >
            <span className="sym">{CATEGORY_SYMBOL[m.category]}</span>
            {roman(m.number)}
          </a>
        ))}{" "}
      </span>
    );
  });

  return (
    <p className="verse">
      <span className="vn">{verse}</span> {parts}
    </p>
  );
}

function VerseRef({ verse }: { verse: number }) {
  return <span className="src">{verse}:</span>;
}

function FootnoteMarkLegend() {
  return (
    <p style={{ marginTop: "1.2rem", fontSize: "0.82rem", color: "var(--muted)" }}>
      <span style={{ color: "var(--spirit)" }}>{CATEGORY_SYMBOL.spiritual}</span> spiritual ·{" "}
      <span style={{ color: "var(--doctr)" }}>{CATEGORY_SYMBOL.doctrinal}</span> doctrinal
    </p>
  );
}
