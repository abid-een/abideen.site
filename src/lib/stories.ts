import { BoxGeometry } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { StoryName } from "@/lib/content";
import type { Story } from "@/lib/swarm";
import { BRONZE, coinGeometry, GOLD } from "@/lib/studio";

const SILVER = 0x9ea7b4;
const STEEL = 0x6f8fc4;
const RUST = 0x6b140a;

/** Places a spiral of points evenly over a circle. */
const spread = (n: number, total: number, radius: number, start = 0) => {
  const far = Math.sqrt((n + 0.4) / total) * radius;
  return { x: Math.cos(n * 2.39996 + start) * far, z: Math.sin(n * 2.39996 + start) * far };
};

/* Payments: coins fall in, pile up, line up without copies, and end as three stacks. */
const STACKS = [
  { text: "Paid", count: 20 },
  { text: "Late", count: 9 },
  { text: "Failed", count: 5 },
];
const GOOD = 34;
const COPIES = 6;
const COINS = 45;
const COIN = 0.13;

const payments: Story = {
  count: COINS,
  geometry: () => coinGeometry(0.42, COIN),
  half: COIN / 2,
  color: BRONZE,
  views: [
    { high: 0.52, turn: 0.35, jump: 0 },
    { high: 0.52, turn: 0.35, jump: 0.5 },
    { high: 0.52, turn: 0.35, jump: 0.5 },
    { high: 0.3, turn: -0.12, jump: 0.12, labels: STACKS.map((s, i) => ({ ...s, x: (i - 1) * 1.55, y: COIN * s.count + 0.42 })) },
  ],
  goal(i, step, time, { a, b, c }) {
    const bad = i >= GOOD + COPIES;
    const copy = i >= GOOD && !bad;
    // Arrival is mixed, so copies and bad records sit among the good ones.
    const n = (i * 19) % COINS;
    if (step === 0) {
      const k = (n / COINS + time * 0.055) % 1;
      const wide = 1.95 + Math.sin(k * 5) * 0.35;
      return {
        x: Math.cos(k * 9) * wide + (a - 0.5) * 0.3, y: 3.5 - k * 3.5, z: Math.sin(k * 9) * wide + (c - 0.5) * 0.3,
        tilt: time * (0.6 + a) + b * 6, lean: time * 0.5 + c * 6, size: Math.min(1, k * 9, (1 - k) * 9), color: BRONZE,
      };
    }
    if (step === 1) {
      const layer = n < 22 ? 0 : n < 37 ? 1 : 2;
      const total = [22, 15, 8][layer];
      const { x, z } = spread(n - [0, 22, 37][layer], total, [2.15, 1.55, 0.9][layer], layer);
      const loose = 0.35 + layer * 0.5;
      return { x, y: COIN / 2 + layer * 0.17 + a * 0.07, z: z * 0.9, tilt: (a - 0.5) * loose, lean: (b - 0.5) * loose, color: bad ? 0x5a140a : BRONZE };
    }
    if (step === 2) {
      if (bad) return { x: (i - GOOD - COPIES - 2) * 0.62, y: COIN / 2, z: 2.75, tilt: 0.06, size: 0.8, color: RUST };
      const spot = copy ? (i - GOOD) * 5 + 2 : i;
      return {
        x: ((spot % 6) - 2.5) * 0.94, y: COIN / 2 + (copy ? 0.14 : 0), z: (Math.floor(spot / 6) - 2.5) * 0.92 - 0.25,
        size: copy ? 0 : 1, color: SILVER,
      };
    }
    if (bad || copy) return { x: 0, y: COIN / 2, z: 3.6, size: 0, color: BRONZE };
    let level = i;
    let stack = 0;
    while (level >= STACKS[stack].count) level -= STACKS[stack++].count;
    return { x: (stack - 1) * 1.55 + (a - 0.5) * 0.05, y: COIN * (level + 0.5), z: (b - 0.5) * 0.05, size: 1.24, tall: 1, color: GOLD };
  },
};

/* Records: a heap of blocks is sorted into four kinds, stacked in order, then compared side by side. */
const KINDS = [
  { text: "Customers", count: 8, color: STEEL },
  { text: "Accounts", count: 8, color: SILVER },
  { text: "Invoices", count: 16, color: BRONZE },
  { text: "Payments", count: 16, color: GOLD },
];
const BLOCKS = 48;
const BLOCK = 0.42;
const kindOf = (i: number) => {
  let kind = 0;
  while (i >= KINDS[kind].count) i -= KINDS[kind++].count;
  return { kind, inside: i };
};

const records: Story = {
  count: BLOCKS,
  geometry: () => new RoundedBoxGeometry(0.62, BLOCK, 0.62, 4, 0.06),
  half: BLOCK / 2,
  color: BRONZE,
  views: [
    { high: 0.46, turn: 0.4, jump: 0.35 },
    { high: 0.62, turn: 0.12, jump: 0.45, labels: KINDS.map((k, i) => ({ text: k.text, count: k.count, x: (i - 1.5) * 1.42, y: 0, z: i < 2 ? 0.25 : 2.9 })) },
    { high: 0.42, turn: 0.55, jump: 0.2 },
    {
      high: 0.34, turn: -0.1, jump: 0.15,
      labels: [{ text: "Old system", count: 24, x: -1.45, y: 3.05 }, { text: "New system", count: 24, x: 1.45, y: 3.05 }],
    },
  ],
  goal(i, step, _time, { a, b, c }) {
    const { kind, inside } = kindOf(i);
    const color = KINDS[kind].color;
    if (step === 0) {
      const n = (i * 29) % BLOCKS;
      const layer = n < 22 ? 0 : n < 36 ? 1 : n < 45 ? 2 : 3;
      const total = [22, 14, 9, 3][layer];
      const { x, z } = spread(n - [0, 22, 36, 45][layer], total, [2.3, 1.7, 1.1, 0.4][layer], layer * 1.3);
      const loose = layer ? 0.9 : 0.15;
      return { x, y: BLOCK / 2 + layer * 0.46 + b * 0.05, z: z * 0.85, tilt: (a - 0.5) * loose, yaw: c * 6.28, lean: (b - 0.5) * loose, color: 0x7d5a45 };
    }
    if (step === 1) {
      const column = inside % 2;
      return { x: (kind - 1.5) * 1.42 + (column - 0.5) * 0.66, y: BLOCK / 2, z: Math.floor(inside / 2) * 0.66 - 2.5, color };
    }
    if (step === 2) {
      // Two layers of customers and accounts carry the invoices and payments.
      const layer = [0, 1, 2, 4][kind] + (kind > 1 ? Math.floor(inside / 8) : 0);
      const spot = inside % 8;
      return { x: ((spot % 4) - 1.5) * 0.64, y: BLOCK * (layer + 0.5), z: (Math.floor(spot / 4) - 0.5) * 0.64, color };
    }
    // Both sides hold the same mix, so the two towers come out equal.
    const side = i % 2;
    const n = Math.floor(i / 2);
    return {
      x: (side ? 1.45 : -1.45) + ((n % 4 % 2) - 0.5) * 0.64, y: BLOCK * (Math.floor(n / 4) + 0.5), z: (Math.floor((n % 4) / 2) - 0.5) * 0.64,
      color: side ? color : 0x7d5a45,
    };
  },
};

/* Patients: scattered cards gather into groups, one card leads each group, and one card stays. */
const GROUPS = [4, 3, 5, 2, 4, 3, 4, 3];
const CARDS = 28;
const CARD = 0.07;
const groupOf = (i: number) => {
  let group = 0;
  while (i >= GROUPS[group]) i -= GROUPS[group++];
  return { group, inside: i };
};

/** An identity card: a raised photo and three raised lines of text, on both faces. */
function cardGeometry() {
  const raised = [
    [0.24, 0.32, -0.34, -0.06], [0.52, 0.07, 0.16, -0.19], [0.4, 0.05, 0.1, -0.05], [0.46, 0.05, 0.13, 0.07], [0.88, 0.05, -0.02, 0.23],
  ];
  return mergeGeometries([
    new RoundedBoxGeometry(1.06, CARD, 0.68, 4, 0.03),
    ...raised.map(([w, d, x, z]) => new BoxGeometry(w, CARD + 0.04, d).translate(x, 0, z).toNonIndexed()),
  ]);
}

const patients: Story = {
  count: CARDS,
  geometry: cardGeometry,
  half: CARD / 2,
  color: SILVER,
  views: [
    { high: 0.3, turn: 0.2, jump: 0, labels: [{ text: "Entries", count: CARDS, x: 0, y: 4.1 }] },
    { high: 0.62, turn: 0.25, jump: 0.35 },
    { high: 0.5, turn: 0.25, jump: 0.25 },
    { high: 0.56, turn: 0.12, jump: 0.4, labels: [{ text: "Patients", count: GROUPS.length, x: 0, y: 0.2, z: 2.1 }] },
  ],
  goal(i, step, time, { a, b, c }) {
    const { group, inside } = groupOf(i);
    const x = ((group % 4) - 1.5) * 1.42;
    const z = (Math.floor(group / 4) - 0.5) * 1.9;
    if (step === 0) {
      const angle = c * 6.283 + time * 0.12;
      const far = 0.7 + a * 1.9;
      return {
        x: Math.cos(angle) * far, y: 0.5 + ((i * 11) % CARDS) / CARDS * 3 + Math.sin(time * 0.7 + b * 6) * 0.1, z: Math.sin(angle) * far,
        tilt: 0.5 + a + Math.sin(time * 0.4 + a * 6) * 0.3, yaw: b * 6.28 + time * 0.15, lean: (b - 0.5) * 1.4, color: SILVER,
      };
    }
    const lead = inside === 0;
    if (step === 1) {
      const fan = inside - (GROUPS[group] - 1) / 2;
      return { x: x + fan * 0.1, y: CARD * (inside + 0.5) * 1.05, z: z + fan * 0.06, yaw: fan * 0.34, color: [SILVER, STEEL, BRONZE][inside % 3] };
    }
    if (step === 2) {
      return lead
        ? { x, y: 1 + Math.sin(time * 1.1 + group) * 0.06, z, tilt: 0.5, color: GOLD }
        : { x, y: CARD * (inside - 0.5), z, color: 0x4a5160 };
    }
    return lead ? { x, y: CARD / 2, z, size: 1.12, color: GOLD } : { x, y: CARD / 2, z, size: 0, color: GOLD };
  },
};

export const stories: Record<StoryName, Story> = { payments, records, patients };
