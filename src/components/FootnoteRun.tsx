import type { Run } from "@/lib/footnotes";

// Render inline footnote text: *italics* become <i>, (Book 3, 16) references
// link into the site when the book is one of the five, else plain text.
const SITE_BOOKS: Record<string, string> = {
  matt: "matthew",
  matthew: "matthew",
  mark: "mark",
  markus: "mark",
  luke: "luke",
  lucas: "luke",
  john: "john",
  joannes: "john",
  acts: "acts",
};

export default function FootnoteRun({ runs: rs }: { runs: Run[] }) {
  return (
    <>
      {rs.map((r, i) => {
        if (r.kind === "text") return <span key={i}>{r.text}</span>;
        if (r.kind === "italic") return <i key={i}>{r.text}</i>;
        const slug = SITE_BOOKS[r.book.trim().toLowerCase()];
        return slug ? (
          <a key={i} href={`/${slug}/`}>
            {r.text}
          </a>
        ) : (
          <span key={i}>{r.text}</span>
        );
      })}
    </>
  );
}
