/** Dense Fallout-meets-dreamland wasteland generation + solid collision. */

export const WORLD_W = 4000;
export const WORLD_H = 3000;

export type TileKind =
  | "sand"
  | "cracked"
  | "ash"
  | "road"
  | "toxic"
  | "shallow"
  | "deep"
  | "mesa"
  | "scrapyard"
  | "glow"
  | "crater"
  | "grass"
  | "salt";

export type PropKind =
  | "cactus"
  | "barrel"
  | "car"
  | "ruin"
  | "billboard"
  | "scrap"
  | "bones"
  | "crystal"
  | "tire"
  | "satellite"
  | "totem"
  | "fridge"
  | "sign"
  | "pipe"
  | "mushroom"
  | "bus"
  | "fence"
  | "radio"
  | "golem"
  | "well"
  | "deadtree"
  | "tent"
  | "sandbag"
  | "statue"
  | "neon"
  | "wreck"
  | "antenna"
  | "mailbox"
  | "hydrant"
  | "lamp"
  | "vending"
  | "mechpart"
  | "geode"
  | "pyramid";

export type Solid = {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "rock" | "ruin" | "car" | "mesa" | "prop" | "fence";
};

export type Prop = {
  x: number;
  y: number;
  kind: PropKind;
  rot: number;
  scale: number;
  solid?: boolean;
  w?: number;
  h?: number;
};

export type Lake = {
  x: number;
  y: number;
  rx: number;
  ry: number;
  toxic: boolean;
};

export type RiverPoint = { x: number; y: number };

export type River = {
  points: RiverPoint[];
  width: number;
  toxic: boolean;
};

export type PathSeg = { x1: number; y1: number; x2: number; y2: number; width: number };

export type Crater = { x: number; y: number; r: number };

export type WorldData = {
  solids: Solid[];
  props: Prop[];
  lakes: Lake[];
  rivers: River[];
  /** @deprecated use rivers[0] for single-river callers */
  river: RiverPoint[];
  paths: PathSeg[];
  dunes: { x: number; y: number; rx: number; ry: number }[];
  glowZones: { x: number; y: number; r: number; hue: number }[];
  craters: Crater[];
  scrapFields: { x: number; y: number; r: number }[];
  spawn: { x: number; y: number };
  scout: { x: number; y: number };
  relay: { x: number; y: number };
  solidGrid: Map<string, number[]>;
};

const GRID = 96;

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dist(ax: number, ay: number, bx: number, by: number) {
  return Math.hypot(ax - bx, ay - by);
}

function nearAny(x: number, y: number, pts: { x: number; y: number }[], r: number) {
  for (const p of pts) if (dist(x, y, p.x, p.y) < r) return true;
  return false;
}

export function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function distToSeg(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function genRiver(
  rng: () => number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  step: number,
  wiggle: number,
): RiverPoint[] {
  const pts: RiverPoint[] = [];
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const n = Math.max(4, Math.floor(len / step));
  let px = 0;
  let py = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const baseX = x0 + dx * t;
    const baseY = y0 + dy * t;
    // smooth perpendicular wander
    px = px * 0.65 + (rng() - 0.5) * wiggle;
    py = py * 0.65 + (rng() - 0.5) * wiggle;
    const nx = clamp(baseX + px, 40, WORLD_W - 40);
    const ny = clamp(baseY + py, 40, WORLD_H - 40);
    pts.push({ x: nx, y: ny });
  }
  return pts;
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

export function buildSolidGrid(solids: Solid[]): Map<string, number[]> {
  const grid = new Map<string, number[]>();
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i]!;
    const x0 = Math.floor(s.x / GRID);
    const y0 = Math.floor(s.y / GRID);
    const x1 = Math.floor((s.x + s.w) / GRID);
    const y1 = Math.floor((s.y + s.h) / GRID);
    for (let gy = y0; gy <= y1; gy++) {
      for (let gx = x0; gx <= x1; gx++) {
        const key = `${gx},${gy}`;
        let arr = grid.get(key);
        if (!arr) {
          arr = [];
          grid.set(key, arr);
        }
        arr.push(i);
      }
    }
  }
  return grid;
}

function querySolids(cx: number, cy: number, r: number, world: WorldData): Solid[] {
  const solids = world.solids;
  const grid = world.solidGrid;
  const pad = r + 4;
  const x0 = Math.floor((cx - pad) / GRID);
  const y0 = Math.floor((cy - pad) / GRID);
  const x1 = Math.floor((cx + pad) / GRID);
  const y1 = Math.floor((cy + pad) / GRID);
  const seen = new Set<number>();
  const out: Solid[] = [];
  for (let gy = y0; gy <= y1; gy++) {
    for (let gx = x0; gx <= x1; gx++) {
      const arr = grid.get(`${gx},${gy}`);
      if (!arr) continue;
      for (const idx of arr) {
        if (seen.has(idx)) continue;
        seen.add(idx);
        out.push(solids[idx]!);
      }
    }
  }
  return out;
}

export function sampleGround(x: number, y: number, world: WorldData): TileKind {
  for (const L of world.lakes) {
    const nx = (x - L.x) / L.rx;
    const ny = (y - L.y) / L.ry;
    const e = nx * nx + ny * ny;
    if (e < 1) return L.toxic ? "toxic" : "deep";
    if (e < 1.28) return L.toxic ? "toxic" : "shallow";
    if (e < 1.55) return "ash";
  }
  for (const river of world.rivers) {
    const half = river.width * 0.5;
    for (let i = 0; i < river.points.length - 1; i++) {
      const a = river.points[i]!;
      const b = river.points[i + 1]!;
      const d = distToSeg(x, y, a.x, a.y, b.x, b.y);
      if (d < half * 0.55) return river.toxic ? "toxic" : "deep";
      if (d < half) return river.toxic ? "toxic" : "shallow";
      if (d < half + 22) return "ash";
    }
  }
  for (const c of world.craters) {
    const d = dist(x, y, c.x, c.y);
    if (d < c.r * 0.45) return "crater";
    if (d < c.r) return "ash";
  }
  for (const p of world.paths) {
    const d = distToSeg(x, y, p.x1, p.y1, p.x2, p.y2);
    if (d < p.width * 0.5) return "road";
    if (d < p.width * 0.5 + 12) return "ash";
  }
  for (const g of world.glowZones) {
    if (dist(x, y, g.x, g.y) < g.r) return "glow";
  }
  for (const f of world.scrapFields) {
    if (dist(x, y, f.x, f.y) < f.r) return "scrapyard";
  }
  // multi-octave ground variety
  const n1 = hash2(Math.floor(x / 48), Math.floor(y / 48));
  const n2 = hash2(Math.floor(x / 18), Math.floor(y / 18));
  const n3 = hash2(Math.floor(x / 96), Math.floor(y / 72));
  if (n3 > 0.88) return "salt";
  if (n3 < 0.08) return "grass";
  if (n1 > 0.78) return "scrapyard";
  if (n1 > 0.52) return "cracked";
  if (n2 < 0.1) return "ash";
  return "sand";
}

export function buildWorld(seed = 77): WorldData {
  const rng = mulberry32(seed);
  const spawn = { x: 560, y: 620 };
  const scout = { x: 680, y: 520 };
  const relay = { x: 3520, y: 560 };

  // --- Rivers: main artery + tributaries ---
  const rivers: River[] = [
    {
      points: genRiver(rng, 40, 1100, WORLD_W - 40, 1700, 70, 140),
      width: 78,
      toxic: false,
    },
    {
      points: genRiver(rng, 200, 400, 1800, 1400, 80, 110),
      width: 52,
      toxic: false,
    },
    {
      points: genRiver(rng, 2200, 200, 3600, 2200, 85, 120),
      width: 48,
      toxic: true,
    },
    {
      points: genRiver(rng, 100, 2200, 1600, 2600, 90, 90),
      width: 44,
      toxic: true,
    },
    {
      points: genRiver(rng, 2800, 800, 3900, 400, 75, 80),
      width: 40,
      toxic: false,
    },
  ];

  // --- Lakes: dense, varied, dream-toxic mix ---
  const lakes: Lake[] = [
    // near spawn — player sees water immediately
    { x: 920, y: 780, rx: 110, ry: 72, toxic: false },
    { x: 380, y: 980, rx: 70, ry: 48, toxic: false },
    { x: 1200, y: 420, rx: 88, ry: 58, toxic: false },
    { x: 1500, y: 1200, rx: 160, ry: 100, toxic: true },
    { x: 2100, y: 700, rx: 95, ry: 70, toxic: false },
    { x: 2400, y: 1600, rx: 180, ry: 120, toxic: true },
    { x: 3100, y: 1100, rx: 120, ry: 80, toxic: false },
    { x: 3400, y: 1900, rx: 150, ry: 95, toxic: true },
    { x: 700, y: 1800, rx: 140, ry: 90, toxic: true },
    { x: 1700, y: 2100, rx: 100, ry: 65, toxic: false },
    { x: 2800, y: 400, rx: 75, ry: 55, toxic: false },
    { x: 500, y: 1400, rx: 60, ry: 45, toxic: false },
    { x: 1900, y: 400, rx: 85, ry: 50, toxic: false },
    { x: 3600, y: 1400, rx: 90, ry: 60, toxic: true },
    { x: 1100, y: 2400, rx: 130, ry: 80, toxic: true },
    { x: 2500, y: 2400, rx: 110, ry: 70, toxic: false },
    { x: 3200, y: 700, rx: 55, ry: 40, toxic: false },
    { x: 800, y: 400, rx: 48, ry: 36, toxic: false },
  ];
  // sprinkle more small ponds
  for (let i = 0; i < 14; i++) {
    lakes.push({
      x: 120 + rng() * (WORLD_W - 240),
      y: 120 + rng() * (WORLD_H - 240),
      rx: 28 + rng() * 50,
      ry: 20 + rng() * 38,
      toxic: rng() > 0.55,
    });
  }

  // --- Paths: highway + spider trails + dream roads ---
  const paths: PathSeg[] = [
    // main highway spawn → relay
    { x1: spawn.x, y1: spawn.y, x2: 1400, y2: 900, width: 52 },
    { x1: 1400, y1: 900, x2: 2200, y2: 1100, width: 48 },
    { x1: 2200, y1: 1100, x2: 3000, y2: 800, width: 48 },
    { x1: 3000, y1: 800, x2: relay.x, y2: relay.y, width: 54 },
    // south fork
    { x1: spawn.x, y1: spawn.y, x2: 900, y2: 1500, width: 38 },
    { x1: 900, y1: 1500, x2: 1800, y2: 2000, width: 36 },
    { x1: 1800, y1: 2000, x2: 2800, y2: 2200, width: 36 },
    // north ridge road
    { x1: 400, y1: 350, x2: 1600, y2: 300, width: 40 },
    { x1: 1600, y1: 300, x2: 2800, y2: 450, width: 40 },
    { x1: 2800, y1: 450, x2: 3600, y2: 350, width: 38 },
    // cross trails
    { x1: 600, y1: 500, x2: 600, y2: 2000, width: 28 },
    { x1: 1600, y1: 400, x2: 1600, y2: 2200, width: 30 },
    { x1: 2400, y1: 500, x2: 2400, y2: 2300, width: 30 },
    { x1: 3200, y1: 400, x2: 3200, y2: 2000, width: 28 },
    // spider scratch trails (narrow)
    { x1: 1000, y1: 1000, x2: 2000, y2: 1600, width: 18 },
    { x1: 2000, y1: 600, x2: 2600, y2: 1400, width: 16 },
    { x1: 700, y1: 800, x2: 1400, y2: 1800, width: 16 },
    { x1: 2800, y1: 1200, x2: 3500, y2: 1800, width: 18 },
    // outpost ring roads
    { x1: 480, y1: 500, x2: 780, y2: 500, width: 34 },
    { x1: 780, y1: 500, x2: 780, y2: 780, width: 34 },
    { x1: 780, y1: 780, x2: 480, y2: 780, width: 34 },
    { x1: 480, y1: 780, x2: 480, y2: 500, width: 34 },
  ];
  // random connector paths
  for (let i = 0; i < 18; i++) {
    const x1 = 200 + rng() * (WORLD_W - 400);
    const y1 = 200 + rng() * (WORLD_H - 400);
    const ang = rng() * Math.PI * 2;
    const len = 200 + rng() * 420;
    paths.push({
      x1,
      y1,
      x2: clamp(x1 + Math.cos(ang) * len, 40, WORLD_W - 40),
      y2: clamp(y1 + Math.sin(ang) * len, 40, WORLD_H - 40),
      width: 14 + rng() * 20,
    });
  }

  const dunes: { x: number; y: number; rx: number; ry: number }[] = [];
  for (let i = 0; i < 120; i++) {
    dunes.push({
      x: 80 + rng() * (WORLD_W - 160),
      y: 80 + rng() * (WORLD_H - 160),
      rx: 30 + rng() * 90,
      ry: 14 + rng() * 42,
    });
  }

  const glowZones = [
    { x: 1500, y: 1100, r: 140, hue: 140 },
    { x: 2500, y: 700, r: 100, hue: 280 },
    { x: 900, y: 1400, r: 110, hue: 40 },
    { x: 3200, y: 1500, r: 120, hue: 180 },
    { x: 1800, y: 1900, r: 90, hue: 200 },
    { x: 600, y: 700, r: 70, hue: 50 },
    { x: 3500, y: 900, r: 85, hue: 310 },
    { x: 1200, y: 2000, r: 95, hue: 160 },
    { x: 2700, y: 2000, r: 80, hue: 20 },
  ];

  const craters: Crater[] = [];
  for (let i = 0; i < 55; i++) {
    craters.push({
      x: 100 + rng() * (WORLD_W - 200),
      y: 100 + rng() * (WORLD_H - 200),
      r: 24 + rng() * 70,
    });
  }

  const scrapFields: { x: number; y: number; r: number }[] = [
    { x: 1100, y: 900, r: 160 },
    { x: 2000, y: 1400, r: 200 },
    { x: 3000, y: 1200, r: 150 },
    { x: 800, y: 1600, r: 120 },
    { x: 2600, y: 500, r: 130 },
    { x: 1600, y: 500, r: 100 },
  ];
  for (let i = 0; i < 10; i++) {
    scrapFields.push({
      x: 200 + rng() * (WORLD_W - 400),
      y: 200 + rng() * (WORLD_H - 400),
      r: 60 + rng() * 100,
    });
  }

  const solids: Solid[] = [];
  const props: Prop[] = [];
  // only tight protect around spawn so world feels dense nearby
  const protect = [spawn, scout, relay];

  // Mesas / buttes — many small cliffs
  for (let i = 0; i < 48; i++) {
    const x = 60 + rng() * (WORLD_W - 180);
    const y = 60 + rng() * (WORLD_H - 180);
    if (nearAny(x, y, protect, 200)) continue;
    solids.push({
      x,
      y,
      w: 40 + rng() * 64,
      h: 34 + rng() * 50,
      kind: "mesa",
    });
  }

  // Ruin clusters (Fallout settlements)
  for (let c = 0; c < 22; c++) {
    const cx = 150 + rng() * (WORLD_W - 300);
    const cy = 150 + rng() * (WORLD_H - 300);
    if (nearAny(cx, cy, protect, 180)) continue;
    const count = 4 + Math.floor(rng() * 6);
    for (let j = 0; j < count; j++) {
      solids.push({
        x: cx + (rng() - 0.5) * 200,
        y: cy + (rng() - 0.5) * 180,
        w: 32 + rng() * 60,
        h: 26 + rng() * 52,
        kind: "ruin",
      });
    }
  }
  // outpost sandbag walls near spawn (partial)
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    if (i === 0 || i === 1) continue; // leave entrance open
    const x = spawn.x + Math.cos(ang) * 95 - 14;
    const y = spawn.y + Math.sin(ang) * 75 - 8;
    solids.push({ x, y, w: 28, h: 14, kind: "fence" });
    props.push({ x: x + 14, y: y + 7, kind: "sandbag", rot: ang, scale: 1, solid: true, w: 28, h: 14 });
  }

  // Rocks
  for (let i = 0; i < 220; i++) {
    const x = 50 + rng() * (WORLD_W - 100);
    const y = 50 + rng() * (WORLD_H - 100);
    if (nearAny(x, y, protect, 90)) continue;
    if (inDeepWater(x, y, lakes, rivers)) continue;
    solids.push({
      x,
      y,
      w: 18 + rng() * 38,
      h: 16 + rng() * 32,
      kind: "rock",
    });
  }

  const propKinds: PropKind[] = [
    "cactus",
    "barrel",
    "car",
    "billboard",
    "scrap",
    "bones",
    "crystal",
    "tire",
    "satellite",
    "totem",
    "fridge",
    "sign",
    "pipe",
    "mushroom",
    "bus",
    "radio",
    "golem",
    "well",
    "deadtree",
    "tent",
    "statue",
    "neon",
    "wreck",
    "antenna",
    "mailbox",
    "hydrant",
    "lamp",
    "vending",
    "mechpart",
    "geode",
    "pyramid",
  ];

  // Dense prop scatter
  for (let i = 0; i < 620; i++) {
    const x = 60 + rng() * (WORLD_W - 120);
    const y = 60 + rng() * (WORLD_H - 120);
    if (nearAny(x, y, protect, 55)) continue;
    if (inDeepWater(x, y, lakes, rivers)) continue;
    const kind = propKinds[Math.floor(rng() * propKinds.length)]!;
    const solidKinds: PropKind[] = [
      "car",
      "bus",
      "fridge",
      "well",
      "golem",
      "satellite",
      "wreck",
      "vending",
      "tent",
      "statue",
      "pyramid",
      "antenna",
    ];
    const solid = solidKinds.includes(kind);
    const scale = 0.7 + rng() * 0.65;
    let w = 26 * scale;
    let h = 22 * scale;
    if (kind === "bus") {
      w = 72;
      h = 30;
    }
    if (kind === "car" || kind === "wreck") {
      w = 44;
      h = 24;
    }
    if (kind === "billboard" || kind === "neon") {
      w = 22;
      h = 50;
    }
    if (kind === "deadtree") {
      w = 16;
      h = 40;
    }
    if (kind === "pyramid") {
      w = 40;
      h = 36;
    }
    props.push({ x, y, kind, rot: (rng() - 0.5) * 0.55, scale, solid, w, h });
    if (solid) {
      solids.push({
        x: x - w / 2,
        y: y - h / 2,
        w,
        h,
        kind: kind === "car" || kind === "bus" || kind === "wreck" ? "car" : "prop",
      });
    }
  }

  // Fence lines along highway
  for (let i = 0; i < 40; i++) {
    const t = i / 40;
    const x = spawn.x + (1400 - spawn.x) * t;
    const y = spawn.y + (900 - spawn.y) * t + 40;
    props.push({ x, y, kind: "fence", rot: 0.3, scale: 1, solid: true, w: 22, h: 10 });
    solids.push({ x: x - 11, y: y - 5, w: 22, h: 10, kind: "fence" });
  }

  // Dream totem rows
  for (let i = 0; i < 12; i++) {
    props.push({
      x: 2000 + i * 36,
      y: 1500 + Math.sin(i) * 20,
      kind: "totem",
      rot: 0,
      scale: 0.9 + (i % 3) * 0.15,
    });
  }

  // Crystal garden near glow
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    props.push({
      x: 1500 + Math.cos(ang) * (40 + (i % 5) * 18),
      y: 1100 + Math.sin(ang) * (40 + (i % 5) * 14),
      kind: "crystal",
      rot: rng(),
      scale: 0.6 + rng() * 0.8,
    });
  }

  const solidGrid = buildSolidGrid(solids);

  return {
    solids,
    props,
    lakes,
    rivers,
    river: rivers[0]!.points,
    paths,
    dunes,
    glowZones,
    craters,
    scrapFields,
    spawn,
    scout,
    relay,
    solidGrid,
  };
}

function inDeepWater(x: number, y: number, lakes: Lake[], rivers: River[]): boolean {
  for (const L of lakes) {
    const nx = (x - L.x) / L.rx;
    const ny = (y - L.y) / L.ry;
    if (nx * nx + ny * ny < 0.75) return true;
  }
  for (const river of rivers) {
    const half = river.width * 0.35;
    for (let i = 0; i < river.points.length - 1; i++) {
      const a = river.points[i]!;
      const b = river.points[i + 1]!;
      if (distToSeg(x, y, a.x, a.y, b.x, b.y) < half) return true;
    }
  }
  return false;
}

/** Circle vs AABB penetration push-out (stable, no stickiness). */
function resolveCircleSolid(cx: number, cy: number, r: number, s: Solid): { x: number; y: number } {
  // Closest point on AABB
  const nearestX = clamp(cx, s.x, s.x + s.w);
  const nearestY = clamp(cy, s.y, s.y + s.h);
  let ddx = cx - nearestX;
  let ddy = cy - nearestY;
  let d2 = ddx * ddx + ddy * ddy;

  // Center inside box — push out on shortest axis
  if (d2 < 1e-8) {
    const left = cx - s.x;
    const right = s.x + s.w - cx;
    const top = cy - s.y;
    const bottom = s.y + s.h - cy;
    const m = Math.min(left, right, top, bottom);
    if (m === left) return { x: s.x - r, y: cy };
    if (m === right) return { x: s.x + s.w + r, y: cy };
    if (m === top) return { x: cx, y: s.y - r };
    return { x: cx, y: s.y + s.h + r };
  }

  if (d2 >= r * r) return { x: cx, y: cy };
  const d = Math.sqrt(d2);
  const pen = r - d + 0.05; // tiny skin to avoid re-hit jitter
  return { x: cx + (ddx / d) * pen, y: cy + (ddy / d) * pen };
}

/**
 * Axis-separated slide collision with substeps (prevents tunneling on dash).
 * Uses spatial grid for nearby solids only.
 */
export function moveCollide(
  x: number,
  y: number,
  dx: number,
  dy: number,
  r: number,
  solids: Solid[],
  world?: WorldData,
): { x: number; y: number } {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 10));
  let cx = x;
  let cy = y;
  const sdx = dx / steps;
  const sdy = dy / steps;

  for (let step = 0; step < steps; step++) {
    // Move X
    cx += sdx;
    {
      const near = world ? querySolids(cx, cy, r, world) : solids;
      for (const s of near) {
        const out = resolveCircleSolid(cx, cy, r, s);
        // only apply X component of resolution for axis-sep feel
        if (out.x !== cx || out.y !== cy) {
          cx = out.x;
          // if still overlapping after X push, allow full push
          const out2 = resolveCircleSolid(cx, cy, r, s);
          cx = out2.x;
          cy = out2.y;
        }
      }
    }
    // Move Y
    cy += sdy;
    {
      const near = world ? querySolids(cx, cy, r, world) : solids;
      for (const s of near) {
        const out = resolveCircleSolid(cx, cy, r, s);
        if (out.x !== cx || out.y !== cy) {
          cy = out.y;
          const out2 = resolveCircleSolid(cx, cy, r, s);
          cx = out2.x;
          cy = out2.y;
        }
      }
    }
  }

  cx = clamp(cx, 40, WORLD_W - 40);
  cy = clamp(cy, 40, WORLD_H - 40);
  return { x: cx, y: cy };
}

export function pointInSolid(x: number, y: number, solids: Solid[], pad = 0): boolean {
  for (const s of solids) {
    if (x >= s.x - pad && x <= s.x + s.w + pad && y >= s.y - pad && y <= s.y + s.h + pad)
      return true;
  }
  return false;
}

export function terrainSpeedMult(kind: TileKind): number {
  switch (kind) {
    case "road":
      return 1.2;
    case "sand":
      return 1;
    case "grass":
      return 1.05;
    case "cracked":
      return 0.94;
    case "ash":
      return 0.88;
    case "scrapyard":
      return 0.82;
    case "salt":
      return 0.92;
    case "shallow":
      return 0.52;
    case "deep":
      return 0.26;
    case "toxic":
      return 0.48;
    case "glow":
      return 1.1;
    case "crater":
      return 0.7;
    case "mesa":
      return 0.7;
    default:
      return 1;
  }
}

export function terrainDamagePerSec(kind: TileKind): number {
  if (kind === "toxic") return 8;
  if (kind === "deep") return 2;
  if (kind === "crater") return 1;
  return 0;
}
