import cues from "@/lib/films.json";

/**
 * Recordings of the 3D scenes, for devices that can't draw them live. One recording holds every scene
 * of a page: a stand that repeats while the visitor reads, then the move to the next stand.
 */
type Cue = { stands: number[][]; moves: number[][]; labels: ([number, number] | null)[][] };
export type FilmName = keyof typeof cues.films;

const FPS = cues.fps;
/** Size of the page that was recorded. */
const SIZES = { wide: [1152, 648], tall: [360, 640] };

/** Adding ?picture=3d or ?picture=film to the address picks one, for checking both on any device. */
export const asked = () => new URLSearchParams(location.search).get("picture");

/** Finds devices that would draw the scenes too slowly, or not at all. */
export function needsFilm() {
  if (asked()) return asked() === "film";
  try {
    if (sessionStorage.getItem("film")) return true;
  } catch {
    // Storage can be switched off.
  }
  const { deviceMemory = 8, hardwareConcurrency = 8 } = navigator as Navigator & { deviceMemory?: number };
  if (deviceMemory <= 2 || hardwareConcurrency <= 2) return true;
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!gl) return true;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const card = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(card);
}

export function createFilm(name: FilmName, before: Element, still: boolean, started: () => void) {
  const tall = innerHeight > innerWidth;
  const shape = tall ? "tall" : "wide";
  const cue = cues.films[name][shape] as Cue;
  const video = document.createElement("video");
  video.className = "scene film";
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.setAttribute("muted", "");
  video.setAttribute("playsinline", "");
  video.setAttribute("aria-hidden", "true");
  video.src = `/films/${name}-${shape}.mp4`;
  before.parentElement!.insertBefore(video, before);

  let at = 0;
  let moving = false;
  let shown = false;
  // A little after the start of a frame, so rounding never lands on the one before it.
  const seek = (frame: number) => {
    video.currentTime = (frame + 0.2) / FPS;
  };
  const play = () => {
    // Phones that save power refuse to play. The scenes then change without moving.
    if (!still && video.paused) video.play()?.catch(() => null);
  };
  const ready = () => {
    if (video.dataset.drawn) return;
    video.dataset.drawn = name;
    started();
  };
  video.addEventListener("loadeddata", () => {
    seek(cue.stands[at][0]);
    ready();
    if (shown) play();
  });
  addEventListener("pointerdown", play, { passive: true });

  return {
    /** Shows or hides the film, and brings it to the given stand. Call it on every frame. */
    show(seen: boolean, target = 0) {
      if (seen !== shown) {
        shown = seen;
        video.style.visibility = seen ? "visible" : "hidden";
        if (seen) play();
        else video.pause();
      }
      if (!seen || video.readyState < 2 || video.seeking) return;
      const now = video.currentTime * FPS;
      if (moving && target === at + 1) {
        if (now < cue.moves[at][1] - 0.5) return;
        moving = false;
        at = target;
      } else if (target !== at || moving) {
        const next = target === at + 1 && !video.paused;
        if (next) seek(cue.moves[at][0]);
        else {
          at = target;
          seek(cue.stands[at][0]);
        }
        moving = next;
      } else if (now >= cue.stands[at][1] - 0.6) {
        seek(cue.stands[at][0]);
        play();
      }
    },
    /** Seconds into the recording. */
    time: () => video.currentTime,
    /** Where the labels of a step stand on the screen, or null while they are out of sight. */
    labels(step: number, width: number, height: number) {
      const [w, h] = SIZES[shape];
      const scale = tall ? width / w : Math.max(width / w, height / h);
      return cue.labels[step].map((spot) =>
        spot && !moving && at === step + 1
          ? [spot[0] * w * scale + (tall ? 0 : (width - w * scale) * 0.67), spot[1] * h * scale + (tall ? 0 : (height - h * scale) * 0.5)]
          : null,
      );
    },
    remove() {
      removeEventListener("pointerdown", play);
      video.pause();
      video.remove();
    },
  };
}
