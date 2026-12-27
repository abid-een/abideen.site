import type { FigureKind } from "@/lib/content";

/** Small looping illustration for each kind of work, animated in CSS. */
export function Figure({ kind }: { kind: FigureKind }) {
  if (kind === "migrate") {
    return (
      <div className="figure migrate" aria-hidden="true">
        {["INV-1042", "INV-1043", "INV-1044"].map((id) => <span key={id}>{id}</span>)}
      </div>
    );
  }
  if (kind === "merge") {
    return (
      <div className="figure merge" aria-hidden="true">
        <span>KHAN AHMED</span>
        <span>ahmed khan</span>
        <span>Ahmed Khan</span>
      </div>
    );
  }
  if (kind === "query") {
    return (
      <div className="figure query" aria-hidden="true">
        <code><b>SELECT</b> name, total</code>
        <code><b>FROM</b> invoices</code>
        <code><b>WHERE</b> customer_id = 42</code>
      </div>
    );
  }
  return (
    <svg className="figure pipeline" viewBox="0 0 280 110" aria-hidden="true">
      {[18, 55, 92].map((y, i) => (
        <g key={y}>
          <path d={`M4 ${y}C90 ${y} 90 55 150 55H276`} />
          <circle r="5" style={{ offsetPath: `path("M4 ${y}C90 ${y} 90 55 150 55H276")`, animationDelay: `${i * -1.1}s` }} />
          <circle r="5" style={{ offsetPath: `path("M4 ${y}C90 ${y} 90 55 150 55H276")`, animationDelay: `${i * -1.1 - 1.7}s` }} />
        </g>
      ))}
    </svg>
  );
}
