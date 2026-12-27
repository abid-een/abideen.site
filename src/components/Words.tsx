import { Fragment, type CSSProperties } from "react";

/** Splits a heading into words that rise into place one after another. */
export function Words({ children }: { children: string }) {
  return children.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className="word">
        <span style={{ "--i": i } as CSSProperties}>{word}</span>
      </span>
    </Fragment>
  ));
}
