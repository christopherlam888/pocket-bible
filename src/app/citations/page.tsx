import Link from "next/link";
import type { Metadata } from "next";
import { loadCitations } from "@/lib/citations";

export const metadata: Metadata = {
  title: "Citations",
};

export default function CitationsPage() {
  const citations = loadCitations();
  return (
    <>
      <p className="crumb">
        <Link className="back" href="/">
          Books
        </Link>
      </p>
      <h1 className="h-title">Citations</h1>
      <div style={{ overflowX: "auto" }}>
        <table className="cite-table">
          <thead>
            <tr>
              <th scope="col">Abbr.</th>
              <th scope="col">Source</th>
            </tr>
          </thead>
          <tbody>
            {citations.map((c) => (
              <tr key={c.abbr}>
                <td>{c.abbr}</td>
                <td>{c.full}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
