"use client";

/** Shown only when the visitor's system asks for less motion, which some old computers do to save power. */
export function Motion() {
  const change = () => {
    const on = document.documentElement.dataset.motion === "on";
    try {
      if (on) localStorage.removeItem("motion");
      else localStorage.setItem("motion", "on");
    } catch {
      return;
    }
    location.reload();
  };
  return (
    <button type="button" className="motion" onClick={change}>
      <span className="play">Play animations</span>
      <span className="stop">Stop animations</span>
    </button>
  );
}
