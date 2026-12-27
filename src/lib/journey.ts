/**
 * The drawing behind the page: one continuous line that is a heartbeat, then a road, then a factory roof,
 * then a payments chart. Units are world units, with the ground at y = 0 and up being negative.
 */
export type Camera = { x: number; ground: number; zoom: number };
type Point = [number, number];

const TAU = Math.PI * 2;
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export const WORLD = { from: 0, to: 5080 };
export const SCENES = [
  { x: 610, color: "#ff7a6e" },
  { x: 1880, color: "#f6b13c" },
  { x: 3170, color: "#74aaff" },
  { x: 4470, color: "#4fd6a3" },
];

const ROAD = { from: 1240, to: 2520 };
const HALL = { from: 2640, to: 3700, wall: -270 };
const CHART = { from: 3920, to: 4960 };

const road = (x: number) => {
  const k = clamp((x - ROAD.from) / (ROAD.to - ROAD.from));
  const fade = smooth(clamp(k * 5)) * smooth(clamp((1 - k) * 5));
  return -fade * (58 + 20 * Math.sin(k * 9.2 - 1.3) + 6 * Math.sin(k * 17));
};

const PRICES = [0, 60, 34, 112, 88, 150, 214, 176, 252, 226, 318, 280, 366, 420, 384, 478];
const price = (i: number): Point => [mix(CHART.from, CHART.to, i / (PRICES.length - 1)), -PRICES[i]];

function buildLine() {
  const line: Point[] = [[-3000, 0]];
  for (const x of [130, 400, 670]) {
    for (let i = 0; i <= 12; i++) line.push([x + i * 4, -26 * Math.sin((i / 12) * Math.PI)]);
    line.push([x + 72, 0], [x + 82, 28], [x + 104, -318], [x + 126, 92], [x + 140, 0], [x + 168, 0]);
    for (let i = 0; i <= 16; i++) line.push([x + 168 + i * 4.4, -52 * Math.sin((i / 16) * Math.PI)]);
  }
  line.push([950, 0], [950, -330], [1010, -330], [1010, -390], [1090, -390], [1090, -330], [1150, -330], [1150, 0]);
  for (let x = ROAD.from; x <= ROAD.to; x += 8) line.push([x, road(x)]);
  line.push([HALL.from, 0], [HALL.from, HALL.wall]);
  for (let i = 0; i < 5; i++) {
    const x = HALL.from + i * 172;
    line.push([x + 24, HALL.wall - 104], [x + 172, HALL.wall]);
  }
  line.push([3530, HALL.wall], [3540, -520], [3584, -520], [3594, HALL.wall], [HALL.to, HALL.wall], [HALL.to, 0], [CHART.from, 0]);
  for (let i = 1; i < PRICES.length; i++) line.push(price(i));
  return line;
}

const LINE = buildLine();
const LENGTHS = LINE.reduce<number[]>((all, [x, y], i) => {
  all.push(i ? all[i - 1] + Math.hypot(x - LINE[i - 1][0], y - LINE[i - 1][1]) : 0);
  return all;
}, []);
const START = LENGTHS[1] - 300;
const TOTAL = LENGTHS[LENGTHS.length - 1];
const END = LINE[LINE.length - 1];

function trace(c: CanvasRenderingContext2D, from: number, to: number) {
  c.beginPath();
  let begun = false;
  for (let i = 1; i < LINE.length; i++) {
    if (LENGTHS[i] < from) continue;
    if (LENGTHS[i - 1] > to) break;
    const size = LENGTHS[i] - LENGTHS[i - 1] || 1;
    const at = (d: number): Point => {
      const k = clamp((d - LENGTHS[i - 1]) / size);
      return [mix(LINE[i - 1][0], LINE[i][0], k), mix(LINE[i - 1][1], LINE[i][1], k)];
    };
    if (!begun) c.moveTo(...at(from));
    begun = true;
    c.lineTo(...at(to));
  }
}

const hex = (color: string, alpha: number) => color + Math.round(clamp(alpha) * 255).toString(16).padStart(2, "0");

export function drawJourney(
  c: CanvasRenderingContext2D,
  { width, camera, time, drawn }: { width: number; camera: Camera; time: number; drawn: number },
) {
  const { zoom } = camera;
  const px = 1 / zoom;
  const left = camera.x - width / 2 / zoom;
  const right = camera.x + width / 2 / zoom;
  const near = smooth(clamp((zoom - 0.3) / 0.3));
  const sees = (from: number, to: number) => to > left && from < right;
  const box = (x: number, y: number, w: number, h: number, r = 0) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
  };
  const seg = (x1: number, y1: number, x2: number, y2: number) => {
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  };
  const text = (value: string, x: number, y: number, size: number, color: string, weight = 500) => {
    c.font = `${weight} ${size}px "Geologica Variable", sans-serif`;
    c.fillStyle = color;
    c.fillText(value, x, y);
  };
  const glow = (x: number, y: number, r: number, color: string, alpha: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, hex(color, alpha));
    g.addColorStop(0.45, hex(color, alpha * 0.35));
    g.addColorStop(1, hex(color, 0));
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };

  c.save();
  c.translate(width / 2 - camera.x * zoom, camera.ground);
  c.scale(zoom, zoom);
  c.lineJoin = c.lineCap = "round";

  const lit = SCENES.map((s) => smooth(clamp((drawn * (WORLD.to + 500) - s.x) / 500)));
  SCENES.forEach((s, i) => sees(s.x - 1000, s.x + 1000) && glow(s.x, -190, 900, s.color, 0.2 * lit[i]));

  if (sees(0, 1200)) health();
  if (sees(1000, 2800)) fleetBack();
  if (sees(HALL.from - 50, HALL.to + 50)) factory();
  if (sees(CHART.from - 100, CHART.to + 300)) chartBack();

  // The earth under the line, then the line itself.
  const span = c.createLinearGradient(WORLD.from, 0, WORLD.to, 0);
  SCENES.forEach((s, i) => {
    const x = s.x / WORLD.to;
    span.addColorStop(clamp(x - 0.085), s.color);
    span.addColorStop(clamp(x + (i === 3 ? 0.12 : 0.085)), s.color);
  });
  const reach = START + (TOTAL - START) * drawn;
  c.strokeStyle = span;
  trace(c, 0, reach);
  c.globalAlpha = 0.1;
  c.lineWidth = 16 * px;
  c.stroke();
  c.globalAlpha = 0.18;
  c.lineWidth = 8 * px;
  c.stroke();
  c.globalAlpha = 1;
  c.lineWidth = mix(2.5, 3.5, near) * px;
  c.stroke();

  // Light running along the line.
  const gap = 2300;
  for (let head = START + ((time * 620) % gap); head < TOTAL + 400; head += gap) {
    if (drawn < 1) break;
    for (let i = 0; i < 9; i++) {
      trace(c, Math.max(0, head - 420 + i * 44), Math.min(TOTAL, head));
      c.strokeStyle = `rgba(255,255,255,${0.03 + i * 0.022})`;
      c.lineWidth = (3 + i * 0.35) * px;
      c.stroke();
    }
  }

  if (sees(1000, 2800)) fleet();
  if (sees(CHART.from - 100, CHART.to + 300)) chartFront();
  c.restore();

  function health() {
    const { color } = SCENES[0];
    const on = lit[0];
    // Monitor paper, fading at its edges.
    c.lineWidth = px;
    for (let x = 60; x <= 900; x += 30) {
      c.strokeStyle = hex(color, on * (x % 150 === 60 ? 0.24 : 0.1) * Math.sin(((x - 30) / 900) * Math.PI));
      seg(x, -420, x, 120);
    }
    for (let y = -420; y <= 120; y += 30) {
      const g = c.createLinearGradient(60, 0, 900, 0);
      g.addColorStop(0, hex(color, 0));
      g.addColorStop(0.5, hex(color, on * (y % 150 === 0 ? 0.24 : 0.1)));
      g.addColorStop(1, hex(color, 0));
      c.strokeStyle = g;
      seg(60, y, 900, y);
    }
    // Hospital
    const g = c.createLinearGradient(0, -390, 0, 0);
    g.addColorStop(0, hex("#4a2422", on));
    g.addColorStop(1, hex("#160f11", on));
    c.fillStyle = g;
    c.fillRect(950, -330, 200, 330);
    c.fillRect(1010, -390, 80, 60);
    c.fillStyle = hex("#fff3ef", on);
    box(1043, -382, 14, 44, 2);
    c.fill();
    box(1028, -367, 44, 14, 2);
    c.fill();
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        const seed = Math.sin(row * 12.9 + col * 78.2) * 0.5 + 0.5;
        const flick = 0.5 + 0.5 * Math.sin(time * 0.5 + seed * 20);
        c.fillStyle = hex("#ffd0b8", on * (seed > 0.45 ? 0.35 + flick * 0.55 : 0.1));
        box(970 + col * 34, -302 + row * 46, 22, 26, 2);
        c.fill();
      }
    }
    c.fillStyle = hex("#ffe3d4", on * 0.95);
    box(1024, -56, 24, 56, [3, 3, 0, 0] as unknown as number);
    c.fill();
    box(1052, -56, 24, 56, [3, 3, 0, 0] as unknown as number);
    c.fill();
  }

  function dune(y0: number, amp: number, speed: number, fill: string, seed: number) {
    const shift = (camera.x - SCENES[1].x) * speed;
    c.beginPath();
    c.moveTo(1150, 0);
    for (let x = 1150; x <= 2620; x += 14) {
      const k = (x - 1150) / 1470;
      const u = (x - shift) * 0.0042 + seed;
      c.lineTo(x, -(Math.sin(k * Math.PI) ** 0.6) * (y0 + amp * (Math.sin(u) + 0.35 * Math.sin(u * 2.3 + 1))));
    }
    c.lineTo(2620, 0);
    c.fillStyle = fill;
    c.fill();
  }

  function fleetBack() {
    const on = lit[1];
    c.globalAlpha = on;
    // Low sun
    const sun = c.createLinearGradient(0, -420, 0, -80);
    sun.addColorStop(0, "#ffdf9a");
    sun.addColorStop(0.55, "#f29a3a");
    sun.addColorStop(1, "#8a3b18");
    c.fillStyle = sun;
    c.beginPath();
    c.arc(1900, -235, 165, 0, TAU);
    c.fill();
    // City
    c.save();
    c.translate((camera.x - SCENES[1].x) * 0.1, 0);
    c.fillStyle = "#2a1a12";
    for (const [x, w, h] of [[1400, 46, 190], [1452, 34, 240], [1492, 56, 170], [1610, 40, 230], [1656, 52, 180], [1880, 48, 196], [1934, 34, 250], [2090, 54, 188], [2150, 36, 236], [2192, 60, 166], [2258, 34, 206]]) {
      c.fillRect(x, -h, w, h);
    }
    if (near > 0) {
      for (let i = 0; i < 90; i++) {
        const a = Math.abs(Math.sin(i * 91.7) * 43758) % 1;
        const b = Math.abs(Math.sin(i * 47.3) * 12543) % 1;
        c.fillStyle = `rgba(255,200,120,${near * (0.25 + 0.5 * b)})`;
        c.fillRect(1406 + Math.floor(a * 72) * 12, -165 + Math.floor(b * 11) * 9, 3, 4);
      }
    }
    c.restore();
    dune(120, 26, 0.06, "#3d2114", 0.4);
    dune(84, 24, 0.02, "#28170f", 2.6);
    // Ground under the road
    const g = c.createLinearGradient(0, -130, 0, 60);
    g.addColorStop(0, "#1b120c");
    g.addColorStop(1, "#1b120c00");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(ROAD.from, 60);
    for (let x = ROAD.from; x <= ROAD.to; x += 10) c.lineTo(x, road(x));
    c.lineTo(ROAD.to, 60);
    c.fill();
    c.globalAlpha = 1;
  }

  function wheel(x: number, y: number, r: number, turn: number) {
    c.fillStyle = "#0b0b0d";
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
    c.strokeStyle = "#d8d2c8";
    c.lineWidth = 2.4;
    c.stroke();
    c.lineWidth = 1.8;
    for (let i = 0; i < 3; i++) {
      const a = turn + (i * Math.PI) / 3;
      seg(x - Math.cos(a) * r * 0.62, y - Math.sin(a) * r * 0.62, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62);
    }
  }

  function truck(x: number, kind: number) {
    const long = kind === 1 ? 118 : 226;
    const back = x - long / 2;
    const front = x + long / 2;
    const edge = smooth(clamp((x - ROAD.from - 60) / 120)) * smooth(clamp((ROAD.to - 60 - x) / 120));
    if (edge <= 0) return;
    c.save();
    c.globalAlpha = edge * lit[1];
    c.translate(x, (road(back + 26) + road(front - 26)) / 2 - 1.5 * px);
    c.rotate(Math.atan2(road(front - 26) - road(back + 26), long - 52));
    const bob = Math.sin(time * 11 + kind) * 0.7;
    const h = long / 2;
    // Headlight
    const beam = c.createLinearGradient(h, 0, h + 230, 0);
    beam.addColorStop(0, "#ffe9b8aa");
    beam.addColorStop(1, "#ffe9b800");
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(h - 2, -30);
    c.lineTo(h + 230, -58);
    c.lineTo(h + 230, 6);
    c.lineTo(h - 2, -22);
    c.fill();
    c.translate(0, bob);
    const paint = kind === 1 ? "#d9d3c8" : "#f3eee4";
    const side = c.createLinearGradient(0, -104, 0, -18);
    side.addColorStop(0, paint);
    side.addColorStop(1, "#8b8276");
    c.fillStyle = side;
    if (kind === 1) {
      c.beginPath();
      c.moveTo(-h, -18);
      c.lineTo(-h, -78);
      c.quadraticCurveTo(-h, -84, -h + 6, -84);
      c.lineTo(h - 48, -84);
      c.quadraticCurveTo(h - 34, -84, h - 24, -56);
      c.lineTo(h - 4, -48);
      c.quadraticCurveTo(h, -46, h, -40);
      c.lineTo(h, -18);
      c.fill();
      c.fillStyle = "#1a2027";
      c.beginPath();
      c.moveTo(h - 58, -76);
      c.lineTo(h - 48, -76);
      c.quadraticCurveTo(h - 40, -74, h - 33, -54);
      c.lineTo(h - 58, -54);
      c.fill();
      c.fillStyle = SCENES[1].color;
      c.fillRect(-h, -42, long - 62, 7);
    } else {
      box(-h, -108, 158, 88, 5);
      c.fill();
      c.fillStyle = SCENES[1].color;
      c.fillRect(-h, -46, 158, 9);
      c.fillStyle = "#5d564c";
      c.fillRect(-h + 10, -20, long - 22, 6);
      c.fillStyle = side;
      c.beginPath();
      c.moveTo(h - 60, -16);
      c.lineTo(h - 60, -92);
      c.quadraticCurveTo(h - 60, -98, h - 54, -98);
      c.lineTo(h - 26, -98);
      c.quadraticCurveTo(h - 18, -98, h - 14, -88);
      c.lineTo(h - 3, -56);
      c.quadraticCurveTo(h, -50, h, -44);
      c.lineTo(h, -16);
      c.fill();
      c.fillStyle = "#1a2027";
      c.beginPath();
      c.moveTo(h - 44, -88);
      c.lineTo(h - 27, -88);
      c.quadraticCurveTo(h - 22, -88, h - 20, -82);
      c.lineTo(h - 11, -58);
      c.lineTo(h - 44, -58);
      c.fill();
    }
    c.fillStyle = "#fff6d8";
    box(h - 7, -32, 7, 9, 2);
    c.fill();
    c.fillStyle = "#ff5a3c";
    c.fillRect(-h, -30, 4, 9);
    c.translate(0, -bob);
    const turn = x / 14;
    for (const w of kind === 1 ? [-h + 26, h - 26] : [-h + 24, -h + 56, h - 74, h - 26]) wheel(w, -14, 14, turn);
    c.restore();
  }

  function fleet() {
    const length = ROAD.to - ROAD.from;
    for (let i = 0; i < 3; i++) truck(ROAD.from + ((time * 74 + 300 + (i * length) / 3) % length), i);
  }

  function arm(x: number, target: Point, color: string, spark: number) {
    const base: Point = [x, -20];
    const a = 118;
    const b = 104;
    const dx = target[0] - base[0];
    const dy = target[1] - base[1] + 48;
    const d = clamp(Math.hypot(dx, dy), 20, a + b - 1);
    const bend = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
    const angle = Math.atan2(dy, dx) - bend;
    const y0 = base[1] - 48;
    const elbow: Point = [x + Math.cos(angle) * a, y0 + Math.sin(angle) * a];
    c.fillStyle = "#28344a";
    c.beginPath();
    c.moveTo(x - 34, 0);
    c.lineTo(x - 18, y0);
    c.lineTo(x + 18, y0);
    c.lineTo(x + 34, 0);
    c.fill();
    c.strokeStyle = color;
    c.lineWidth = 25;
    seg(x, y0, ...elbow);
    c.lineWidth = 17;
    seg(...elbow, ...target);
    c.fillStyle = "#10151f";
    for (const [jx, jy, r] of [[x, y0, 10], [...elbow, 8], [...target, 5]]) {
      c.beginPath();
      c.arc(jx, jy, r, 0, TAU);
      c.fill();
    }
    c.strokeStyle = "#cdd8ea";
    c.lineWidth = 7;
    seg(target[0], target[1] + 8, target[0], target[1] + 28);
    if (spark <= 0) return;
    const sy = target[1] + 30;
    glow(target[0], sy, 120, "#a8ccff", spark * 0.9);
    c.strokeStyle = `rgba(255,255,255,${spark})`;
    c.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const s = (Math.sin(i * 37 + Math.floor(time * 22) * 5.3) + 1) / 2;
      const q = -0.15 - (i / 8) * (Math.PI - 0.3);
      seg(target[0] + Math.cos(q) * 7, sy + Math.sin(q) * 7, target[0] + Math.cos(q) * (14 + s * 32), sy + Math.sin(q) * (10 + s * 24));
    }
  }

  function factory() {
    const { color } = SCENES[2];
    const on = lit[2];
    const { from, to, wall } = HALL;
    c.globalAlpha = on;
    // Smoke
    for (let i = 0; i < 9; i++) {
      const k = (time * 0.11 + i / 9) % 1;
      c.fillStyle = `rgba(150,180,230,${0.13 * Math.sin(k * Math.PI)})`;
      c.beginPath();
      c.arc(3562 + k * 130 + Math.sin(i * 2 + time * 0.4) * 9, -535 - k * 170, 14 + k * 46, 0, TAU);
      c.fill();
    }
    const g = c.createLinearGradient(0, -380, 0, 0);
    g.addColorStop(0, "#172238");
    g.addColorStop(1, "#0c111b");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(from, 0);
    c.lineTo(from, wall);
    for (let i = 0; i < 5; i++) {
      c.lineTo(from + i * 172 + 24, wall - 104);
      c.lineTo(from + i * 172 + 172, wall);
    }
    c.lineTo(3530, wall);
    c.lineTo(3540, -520);
    c.lineTo(3584, -520);
    c.lineTo(3594, wall);
    c.lineTo(to, wall);
    c.lineTo(to, 0);
    c.fill();
    c.fillStyle = "#ff8f7a";
    c.fillRect(3541, -496, 42, 7);
    // Skylights
    for (let i = 0; i < 5; i++) {
      const x = from + i * 172;
      c.fillStyle = "#cfe1ff";
      c.globalAlpha = on * (0.3 + 0.12 * Math.sin(time * 0.7 + i));
      c.beginPath();
      c.moveTo(x + 40, wall - 76);
      c.lineTo(x + 40, wall - 10);
      c.lineTo(x + 132, wall - 10);
      c.fill();
    }
    c.globalAlpha = on;
    // Lamps
    for (const x of [2790, 3000, 3210, 3420]) {
      const cone = c.createLinearGradient(0, -236, 0, -30);
      cone.addColorStop(0, "#d6e6ff4d");
      cone.addColorStop(1, "#d6e6ff00");
      c.fillStyle = cone;
      c.beginPath();
      c.moveTo(x - 18, -236);
      c.lineTo(x + 18, -236);
      c.lineTo(x + 96, -30);
      c.lineTo(x - 96, -30);
      c.fill();
      c.strokeStyle = "#5e739a";
      c.lineWidth = 2;
      seg(x, wall, x, -246);
      c.fillStyle = "#e6f0ff";
      box(x - 20, -246, 40, 10, 3);
      c.fill();
    }
    // Belt, moving one place at a time
    const pitch = 150;
    const beat = time / 2.6;
    const step = Math.floor(beat);
    const phase = beat - step;
    const slide = smooth(clamp(phase / 0.42));
    const work = phase > 0.42 ? Math.sin(((phase - 0.42) / 0.58) * Math.PI) : 0;
    c.fillStyle = "#33425d";
    box(from + 30, -84, to - from - 60, 16, 8);
    c.fill();
    c.fillStyle = "#222d41";
    for (let x = from + 90; x < to - 40; x += 230) c.fillRect(x, -68, 12, 68);
    c.save();
    c.beginPath();
    c.rect(from + 32, -260, to - from - 64, 260);
    c.clip();
    for (let i = -1; i < 8; i++) {
      const x = from + 60 + (i + slide) * pitch;
      const place = i + (phase > 0.72 ? 1 : 0);
      c.fillStyle = "#8293b0";
      box(x - 42, -96, 84, 12, 3);
      c.fill();
      if (place >= 3) {
        c.fillStyle = "#c9d6ec";
        box(x - 34, -146, 68, 50, 6);
        c.fill();
        c.fillStyle = "#7d8dab";
        c.fillRect(x - 24, -110, 48, 4);
      }
      if (place >= 5) {
        c.fillStyle = "#74aaff";
        box(x - 24, -138, 48, 20, 4);
        c.fill();
        glow(x, -128, 60, color, 0.5);
      }
    }
    c.restore();
    const spark = work > 0.75 ? (work - 0.75) * 4 : 0;
    const tip = (x: number, down: number): Point => [x + (1 - work) * 46, mix(-206, down, work)];
    arm(from + 60 + 3 * pitch - 104, tip(from + 60 + 3 * pitch, -134), "#f2a24b", spark);
    arm(from + 60 + 5 * pitch - 104, tip(from + 60 + 5 * pitch, -176), "#f2a24b", spark);
    c.globalAlpha = 1;
  }

  function chartBack() {
    const { color } = SCENES[3];
    const on = lit[3];
    c.lineWidth = px;
    for (let i = 1; i <= 5; i++) {
      c.strokeStyle = hex(color, 0.16 * on);
      seg(CHART.from - 20, -i * 100, CHART.to + 90, -i * 100);
      if (near > 0) text(`${i}k`, CHART.to + 104, -i * 100 + 6, 18, hex("#bfeedd", 0.6 * near * on));
    }
    // Area under the line
    const g = c.createLinearGradient(0, -480, 0, 0);
    g.addColorStop(0, hex(color, 0.4 * on));
    g.addColorStop(1, hex(color, 0.02 * on));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(CHART.from, 0);
    PRICES.forEach((_, i) => c.lineTo(...price(i)));
    c.lineTo(CHART.to, 0);
    c.fill();
    // Payments per day
    PRICES.forEach((_, i) => {
      if (!i) return;
      const [x] = price(i);
      const h = (30 + PRICES[i] * 0.3 + 34 * Math.abs(Math.sin(i * 2.4))) * (0.94 + 0.06 * Math.sin(time * 1.6 + i));
      const bar = c.createLinearGradient(0, -h, 0, 0);
      bar.addColorStop(0, hex(color, 0.95 * on));
      bar.addColorStop(1, hex(color, 0.15 * on));
      c.fillStyle = bar;
      box(x - 48, -h, 30, h, 4);
      c.fill();
    });
  }

  function chartFront() {
    const { color } = SCENES[3];
    const on = lit[3];
    if (near > 0) {
      const amounts = ["+1,250", "+840", "+2,100", "+1,460", "+975"];
      amounts.forEach((amount, i) => {
        const [x, y] = price([3, 6, 8, 10, 13][i]);
        const k = (time * 0.16 + i * 0.37) % 1;
        c.globalAlpha = near * on * smooth(clamp(k * 5)) * smooth(clamp((1 - k) * 3));
        c.fillStyle = "#0e2a21";
        box(x - 48, y - 62 - k * 46, 92, 34, 17);
        c.fill();
        c.textAlign = "center";
        text(amount, x - 2, y - 39 - k * 46, 18, "#c9f7e6", 600);
        c.textAlign = "left";
      });
      c.globalAlpha = 1;
    }
    const pulse = (time * 0.6) % 1;
    glow(END[0], END[1], 90, color, 0.7 * on);
    c.strokeStyle = hex(color, (1 - pulse) * on);
    c.lineWidth = 2 * px;
    c.beginPath();
    c.arc(END[0], END[1], (8 + pulse * 30) * Math.min(px, 1.8), 0, TAU);
    c.stroke();
    c.fillStyle = hex("#ffffff", on);
    c.beginPath();
    c.arc(END[0], END[1], 6 * Math.min(px, 2), 0, TAU);
    c.fill();
  }
}
