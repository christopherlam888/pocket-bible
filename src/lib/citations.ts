import fs from "node:fs";
import path from "node:path";

export interface Citation {
  abbr: string;
  full: string;
}

/**
 * content/citations.md maps abbreviation -> full title, one per line:
 *
 *   CCC = Catechism of the Council of Trent
 *
 * `//` comment lines and blanks are ignored.
 */
export function loadCitations(): Citation[] {
  const file = path.join(process.cwd(), "content", "citations.md");
  const raw = fs.readFileSync(file, "utf8");
  const out: Citation[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("//")) continue;
    const m = t.match(/^([^=]+?)\s*=\s*(.+)$/);
    if (!m) continue;
    out.push({ abbr: m[1].trim(), full: m[2].trim() });
  }
  return out;
}
