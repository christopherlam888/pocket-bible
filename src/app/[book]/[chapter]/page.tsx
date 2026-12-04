import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BOOK_ORDER, loadBook } from "@/lib/books";
import { loadFootnotes, numberFootnotes, notesForChapter, runs, CATEGORY_SYMBOL, type NumberedFootnote } from "@/lib/footnotes";
import FootnoteRun from "@/components/FootnoteRun";

interface Props {
  params: { book: string; chapter: string };
}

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
  // numbering runs through the whole book; pick this chapter's notes
  const notes = notesForChapter(numberFootnotes(loadFootnotes(book.book)), chapter.n);

  const marks = new Map<number, Mark[]>();
  notes.forEach((n) => {
    const arr = marks.get(n.verse) ?? [];
    arr.push({ wordNo: n.wordNo, category: n.category, number: n.number });
    marks.set(n.verse, arr);
  });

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
        {notes.map((n) => (
          <p key={`${n.verse}-${n.wordNo}-${n.category}`} id={`fn-${n.number}`} className={`note ${n.category}`}>
            <span className="num">
              <span className="sym">{CATEGORY_SYMBOL[n.category]}</span>
              {n.number}
            </span>
            <span className="body">
              <FootnoteRun runs={runs(n.text)} />
            </span>
            <a
              href={`#fnref-${n.number}`}
              className="backref"
              aria-label={`Back to footnote ${n.number} in the text`}
              title="Back to text"
            >
              ↩
            </a>
          </p>
        ))}
      </section>

      {notes.length === 0 ? null : <FootnoteMarkLegend />}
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
            aria-label={`Footnote ${m.number} on word ${pos}`}
            title={`Footnote ${m.number}`}
          >
            <span className="sym">{CATEGORY_SYMBOL[m.category]}</span>
            {m.number}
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

function FootnoteMarkLegend() {
  return (
    <p style={{ marginTop: "1.2rem", fontSize: "0.82rem", color: "var(--muted)" }}>
      <span style={{ color: "var(--spirit)" }}>{CATEGORY_SYMBOL.spiritual}</span> spiritual ·{" "}
      <span style={{ color: "var(--doctr)" }}>{CATEGORY_SYMBOL.doctrinal}</span> doctrinal
    </p>
  );
}
