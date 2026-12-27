const wave = (x: number) => 150 - x * 0.09 - Math.sin(x / 21) * 24 - Math.sin(x / 7.3) * 11;
const path = (from: number, to: number, shift = 0) =>
  Array.from({ length: (to - from) / 6 + 1 }, (_, i) => from + i * 6)
    .map((x, i) => `${i ? "L" : "M"}${x} ${(wave(x) + shift * ((x - from) / (to - from))).toFixed(1)}`)
    .join("");

/** Decorative project covers. They illustrate the method and do not plot real results. */
export function Cover({ kind }: { kind: "forecast" | "ratings" }) {
  return (
    <svg viewBox="0 0 480 240" className="cover" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {kind === "forecast" ? (
        <>
          <path className="band" d={`${path(330, 480, -46)}L480 ${wave(480) + 46}${path(330, 480, 46).replace(/^M/, "L").split("L").reverse().filter(Boolean).map((p) => `L${p}`).join("")}Z`} />
          <path className="past" d={path(0, 330)} pathLength={1} />
          <path className="next" d={path(330, 480)} />
          <circle cx="330" cy={wave(330)} r="6" />
        </>
      ) : (
        Array.from({ length: 200 }, (_, i) => {
          const x = i % 20;
          const y = Math.floor(i / 20);
          const v = Math.abs((Math.sin(x * 12.9 + y * 78.2) * 4375.5) % 1);
          return <circle key={i} cx={12 + x * 24} cy={12 + y * 24} r={(2 + v * 7).toFixed(1)} className={v > 0.86 ? "pick" : undefined} />;
        })
      )}
    </svg>
  );
}
