import type { CSSProperties } from "react";
import type { FigureKind } from "@/lib/content";

const counts: Record<FigureKind, number> = { migrate: 16, pipeline: 9, merge: 3, query: 7 };

/** Small looping illustration, animated in CSS. */
export function Figure({ kind }: { kind: FigureKind }) {
  return (
    <div className={`figure ${kind}`} aria-hidden="true">
      {Array.from({ length: counts[kind] }, (_, i) => (
        <i key={i} style={{ "--i": i } as CSSProperties} />
      ))}
    </div>
  );
}
