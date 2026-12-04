import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BOOK_ORDER, bookMeta, loadBook } from "@/lib/books";

interface Props {
  params: { book: string };
}

export function generateStaticParams() {
  return BOOK_ORDER.map((book) => ({ book }));
}

export const dynamicParams = false;

export function generateMetadata({ params }: Props): Metadata {
  const meta = bookMeta(params.book as any);
  return { title: meta.name };
}

export default function BookPage({ params }: Props) {
  if (!BOOK_ORDER.includes(params.book as any)) notFound();
  const book = loadBook(params.book as any);
  const meta = bookMeta(params.book as any);

  return (
    <>
      <p className="crumb">
        <Link className="back" href="/">
          Books
        </Link>
      </p>
      <h1 className="h-title">{meta.name}</h1>
      <div className="grid">
        {book.chapters.map((c) => (
          <Link key={c.n} href={`/${meta.slug}/${c.n}/`} className="chap">
            {c.n}
          </Link>
        ))}
      </div>
    </>
  );
}
