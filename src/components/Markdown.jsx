/**
 * The same simple Markdown the website shows for policy pages: ## headings, ### sub-headings, "- " and "1. " lists,
 * **bold** and [links](https://…). Builds elements, never HTML, so nothing in the text can run as code.
 */
const SAFE_LINK = /^(https?:\/\/|mailto:|tel:|\/(?!\/))/i;
const INLINE = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g;

function parse(source) {
  const blocks = [];
  let paragraph = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ kind: "p", text: paragraph.join(" ") });
    paragraph = [];
  };
  for (const raw of String(source || "").replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    const bullet = /^[-*]\s+(.*)$/.exec(line);
    const numbered = /^\d+[.)]\s+(.*)$/.exec(line);
    if (!line) flush();
    else if (heading) {
      flush();
      blocks.push({ kind: ["h1", "h2", "h3"][heading[1].length - 1], text: heading[2] });
    } else if (bullet || numbered) {
      flush();
      const kind = bullet ? "ul" : "ol";
      const last = blocks[blocks.length - 1];
      const item = (bullet || numbered)[1];
      if (last && last.kind === kind) last.items.push(item);
      else blocks.push({ kind, items: [item] });
    } else paragraph.push(line);
  }
  flush();
  return blocks;
}

function inline(text) {
  const nodes = [];
  let at = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > at) nodes.push(text.slice(at, match.index));
    const [whole, bold, label, href, email] = match;
    const key = match.index;
    if (bold) nodes.push(<strong key={key}>{bold}</strong>);
    else if (label && href && SAFE_LINK.test(href))
      nodes.push(
        <a key={key} href={href} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      );
    else if (email)
      nodes.push(
        <a key={key} href={`mailto:${email}`}>
          {email}
        </a>
      );
    else nodes.push(whole);
    at = match.index + whole.length;
  }
  if (at < text.length) nodes.push(text.slice(at));
  return nodes;
}

export default function Markdown({ source }) {
  return (
    <div className="markdown">
      {parse(source).map((block, index) => {
        if (block.kind === "h1" || block.kind === "h2") return <h2 key={index}>{inline(block.text)}</h2>;
        if (block.kind === "h3") return <h3 key={index}>{inline(block.text)}</h3>;
        if (block.kind === "p") return <p key={index}>{inline(block.text)}</p>;
        const List = block.kind;
        return (
          <List key={index}>
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>{inline(item)}</li>
            ))}
          </List>
        );
      })}
    </div>
  );
}
