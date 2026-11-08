export type Block = { type: "h2"; text: string } | { type: "p"; text: string } | { type: "ul"; items: string[] };
/** Tiny, safe text format: "## Heading", "- bullet", blank-line separated paragraphs. Everything is rendered as escaped text. */
export function parseBody(text: string): Block[] {
  const out: Block[] = []; let para: string[] = []; let list: string[] = [];
  const flush = () => { if (para.length) out.push({ type: "p", text: para.join(" ") }); if (list.length) out.push({ type: "ul", items: list }); para = []; list = []; };
  for (const raw of text.split(/\r?\n/)) {
    const l = raw.trim();
    if (!l) flush(); else if (l.startsWith("## ")) { flush(); out.push({ type: "h2", text: l.slice(3).trim() }); }
    else if (l.startsWith("- ")) { if (para.length) { out.push({ type: "p", text: para.join(" ") }); para = []; } list.push(l.slice(2).trim()); }
    else { if (list.length) { out.push({ type: "ul", items: list }); list = []; } para.push(l); }
  }
  flush(); return out;
}
