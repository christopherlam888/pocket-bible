import Link from "next/link";
import { allBookMeta } from "@/lib/books";

export default function Home() {
  const books = allBookMeta();
  return (
    <nav aria-label="Books">
      <ul className="home-list">
        {books.map((b) => (
          <li key={b.slug}>
            <Link href={`/${b.slug}/`} className="home-book">
              <span className="t">{b.name}</span>
              <span className="c">
                {b.chapters} {b.chapters === 1 ? "chapter" : "chapters"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p style={{ marginTop: "1.6rem" }}>
        <Link className="back" href="/citations">
          Citations
        </Link>
      </p>
    </nav>
  );
}
