import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Tiny, safe renderer for the blog's light markdown. Produces React elements
 * (never raw HTML): ## / ### headings, "- " lists, "1. " lists, > quotes,
 * **bold**, *italic* and [text](https://link). Blank line = new paragraph.
 */
function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(((?:https?:\/\/|\/)[^\s)]+)\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${i++}`;
    if (m[2]) out.push(<strong key={k}>{m[2]}</strong>);
    else if (m[3]) out.push(<em key={k}>{m[3]}</em>);
    else if (m[4] && m[5]) {
      const href = m[5];
      out.push(
        href.startsWith("/") ? (
          <Link key={k} href={href}>
            {m[4]}
          </Link>
        ) : (
          <a key={k} href={href} target="_blank" rel="noopener noreferrer">
            {m[4]}
          </a>
        )
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export default function Markdown({ source }: { source: string }) {
  const blocks = source.replace(/\r\n/g, "\n").split(/\n{2,}/);
  return (
    <>
      {blocks.map((raw, b) => {
        const block = raw.trim();
        if (!block) return null;
        const key = `b${b}`;
        if (block.startsWith("### ")) return <h3 key={key}>{inline(block.slice(4), key)}</h3>;
        if (block.startsWith("## ")) return <h2 key={key}>{inline(block.slice(3), key)}</h2>;
        const lines = block.split("\n");
        if (lines.every((l) => /^[-*] /.test(l.trim())))
          return (
            <ul key={key}>
              {lines.map((l, i) => (
                <li key={i}>{inline(l.trim().slice(2), `${key}-${i}`)}</li>
              ))}
            </ul>
          );
        if (lines.every((l) => /^\d+\. /.test(l.trim())))
          return (
            <ol key={key}>
              {lines.map((l, i) => (
                <li key={i}>{inline(l.trim().replace(/^\d+\. /, ""), `${key}-${i}`)}</li>
              ))}
            </ol>
          );
        if (lines.every((l) => l.trim().startsWith(">")))
          return <blockquote key={key}>{inline(lines.map((l) => l.trim().replace(/^>\s?/, "")).join(" "), key)}</blockquote>;
        return (
          <p key={key}>
            {lines.map((l, i) => (
              <span key={i}>
                {i > 0 && <br />}
                {inline(l, `${key}-${i}`)}
              </span>
            ))}
          </p>
        );
      })}
    </>
  );
}
