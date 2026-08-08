/** Germanic Fren Wasteland — canvas game engine */
import {
  CHARACTERS,
  ITEMS,
  playerWalkFrame,
  type CharacterId,
  type ItemId,
  type SpecialStat,
} from "@/game/data";
import { getImage, preloadAll } from "@/game/sprites";
import {
  WORLD_W,
  WORLD_H,
  buildWorld,
  hash2,
  moveCollide,
  sampleGround,
  terrainDamagePerSec,
  terrainSpeedMult,
  type Prop,
  type TileKind,
  type WorldData,
} from "@/game/world";

export { WORLD_W, WORLD_H };

export type Screen = "title" | "select" | "playing" | "dead" | "victory";
type Dir = 0 | 1 | 2 | 3;
type InvSlot = { id: ItemId; qty: number };
type Bullet = {
  x: number; y: number; vx: number; vy: number; dmg: number; life: number;
  from: "player" | "ally"; kind: "plasma" | "hotdog" | "bolt"; r: number;
};
type Enemy = {
  id: number; x: number; y: number; hp: number; maxHp: number; speed: number;
  r: number; type: "spider" | "heavy"; anim: number; hitFlash: number; attackCd: number;
};
type Ally = {
  kind: "chihuahua" | "hedgehog"; x: number; y: number; hp: number; maxHp: number;
  fireCd: number; anim: number;
};
type Crate = { id: number; x: number; y: number; opened: boolean; loot: InvSlot[] };
type Npc = {
  id: string; name: string; x: number; y: number; kind: "hedgehog" | "relay";
  talked: boolean; lines: string[];
};
type FloatTxt = { x: number; y: number; text: string; color: string; life: number };
type Particle = {
  x: number; y: number; vx: number; vy: number; life: number; color: string; size: number;
};

export type GameState = {
  screen: Screen;
  characterId: CharacterId | null;
  player: {
    x: number; y: number; hp: number; maxHp: number; speed: number; dir: Dir;
    walkFrame: number; walkT: number; fireCd: number; invuln: number; level: number;
    xp: number; xpToLevel: number; caps: number; special: Record<SpecialStat, number>;
    weapon: ItemId; dashCd: number; dashT: number;
  };
  inventory: InvSlot[];
  equippedWeapon: ItemId;
  bullets: Bullet[];
  enemies: Enemy[];
  allies: Ally[];
  crates: Crate[];
  rocks: { x: number; y: number; w: number; h: number }[];
  npcs: Npc[];
  floats: FloatTxt[];
  particles: Particle[];
  cam: { x: number; y: number };
  keys: Set<string>;
  mouse: { x: number; y: number; worldX: number; worldY: number; down: boolean };
  touch: {
    move: { active: boolean; dx: number; dy: number };
    aim: { active: boolean; dx: number; dy: number };
  };
  wave: number;
  kills: number;
  quest: {
    spidersKilled: number; gingerFound: number; chipFound: boolean; chipDelivered: boolean;
    relayHold: number; talkedScout: boolean; cratesOpened: number;
  };
  dialogue: { open: boolean; speaker: string; lines: string[]; index: number } | null;
  inventoryOpen: boolean;
  mapOpen: boolean;
  pauseOpen: boolean;
  message: string | null;
  messageT: number;
  shake: number;
  hitStop: number;
  time: number;
  spawnTimer: number;
  nextEnemyId: number;
  ready: boolean;
  victoryT: number;
  autoTarget: boolean;
  world: WorldData | null;
  targetId: number | null;
};

const SAVE_KEY = "germanic-fren-wasteland-v2";

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}
function dist(ax: number, ay: number, bx: number, by: number) {
  return Math.hypot(ax - bx, ay - by);
}
function frogFrameIndex(dir: Dir, walkFrame: number) {
  return dir * 4 + (walkFrame % 4) + 1;
}

function createState(): GameState {
  return {
    screen: "title",
    characterId: null,
    player: {
      x: 400, y: 400, hp: 100, maxHp: 100, speed: 165, dir: 0, walkFrame: 0, walkT: 0,
      fireCd: 0, invuln: 0, level: 1, xp: 0, xpToLevel: 40, caps: 50,
      special: { STR: 5, PER: 5, END: 5, CHA: 5, INT: 5, AGI: 5, LCK: 5 },
      weapon: "blaster", dashCd: 0, dashT: 0,
    },
    inventory: [
      { id: "stimpack", qty: 3 },
      { id: "ration", qty: 3 },
      { id: "ginger_ale", qty: 2 },
    ],
    equippedWeapon: "blaster",
    bullets: [], enemies: [], allies: [], crates: [], rocks: [], npcs: [],
    floats: [], particles: [],
    cam: { x: 0, y: 0 },
    keys: new Set(),
    mouse: { x: 0, y: 0, worldX: 0, worldY: 0, down: false },
    touch: {
      move: { active: false, dx: 0, dy: 0 },
      aim: { active: false, dx: 0, dy: 0 },
    },
    wave: 1, kills: 0,
    quest: {
      spidersKilled: 0, gingerFound: 0, chipFound: false, chipDelivered: false,
      relayHold: 0, talkedScout: false, cratesOpened: 0,
    },
    dialogue: null, inventoryOpen: false, mapOpen: false, pauseOpen: false,
    message: null, messageT: 0, shake: 0, hitStop: 0, time: 0, spawnTimer: 2.5,
    nextEnemyId: 1, ready: false, victoryT: 0, autoTarget: true, world: null, targetId: null,
  };
}

function drawSprite(
  ctx: CanvasRenderingContext2D, src: string, x: number, y: number, w: number, h: number,
  opts?: { alpha?: number; flipX?: boolean },
) {
  const img = getImage(src);
  ctx.save();
  if (opts?.alpha != null) ctx.globalAlpha = opts.alpha;
  if (opts?.flipX) {
    ctx.translate(x + w / 2, y + h / 2);
    ctx.scale(-1, 1);
    if (img) ctx.drawImage(img, -w / 2, -h / 2, w, h);
    else drawFallback(ctx, -w / 2, -h / 2, w, h, src);
  } else if (img) ctx.drawImage(img, x, y, w, h);
  else drawFallback(ctx, x, y, w, h, src);
  ctx.restore();
}

function drawFallback(
  ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, src: string,
) {
  const spider = src.includes("spider");
  const chihuahua = src.includes("chihuahua");
  const hotdog = src.includes("hotdog");
  ctx.fillStyle = spider ? "#4a4a55" : chihuahua ? "#c4a574" : hotdog ? "#e8b86d" : "#3d8b4a";
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2, w * 0.35, h * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (spider) {
    ctx.fillStyle = "#ff3030";
    ctx.beginPath();
    ctx.arc(x + w * 0.4, y + h * 0.4, 3, 0, Math.PI * 2);
    ctx.arc(x + w * 0.6, y + h * 0.4, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

declare global {
  interface Window {
    __controlsTest?: {
      getPos: () => { x: number; y: number };
      getDir: () => number;
      setKeys: (k: string[]) => void;
      getScreen: () => string;
      getTarget: () => number | null;
    };
  }
}

export class GameEngine {
  state: GameState = createState();
  canvas: HTMLCanvasElement | null = null;
  ctx: CanvasRenderingContext2D | null = null;
  raf = 0;
  last = 0;
  viewW = 960;
  viewH = 540;
  dpr = 1;
  listeners: Array<() => void> = [];
  onChange: (() => void) | null = null;
  private shakePhase = 0;
  private tileCache = new Map<string, string>();
  private notifyTimer = 0;

  notify() { this.onChange?.(); }

  async init(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    await preloadAll();
    this.state.ready = true;
    this.bindInput();
    this.resize();
    this.last = performance.now();
    this.loop(this.last);
    this.notify();
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    for (const off of this.listeners) off();
    this.listeners = [];
    this.canvas = null;
    this.ctx = null;
  }

  resize() {
    if (!this.canvas) return;
    const parent = this.canvas.parentElement;
    const w = parent?.clientWidth ?? window.innerWidth;
    const h = parent?.clientHeight ?? window.innerHeight;
    this.viewW = w;
    this.viewH = h;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx?.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  bindInput() {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Tab") e.preventDefault();
      this.state.keys.add(e.code);
      if (this.state.screen !== "playing") return;
      if (e.code === "KeyI" || e.code === "Tab") {
        this.state.inventoryOpen = !this.state.inventoryOpen;
        this.state.mapOpen = false;
        this.notify();
      }
      if (e.code === "KeyM") {
        this.state.mapOpen = !this.state.mapOpen;
        this.state.inventoryOpen = false;
        this.notify();
      }
      if (e.code === "KeyE") this.tryInteract();
      if (e.code === "Digit1") this.useItem("stimpack");
      if (e.code === "Digit2") this.useItem("ginger_ale");
      if (e.code === "Digit3") this.useItem("ration");
      if (e.code === "KeyQ") this.cycleWeapon();
      if (e.code === "Space") this.tryDash();
      if (e.code === "KeyT") {
        this.state.autoTarget = !this.state.autoTarget;
        this.toast(this.state.autoTarget ? "Auto-Target ON — auto fire" : "Free Aim");
        this.notify();
      }
      if (e.code === "KeyF") {
        // held fire via keys set
      }
      if (e.code === "Escape") {
        if (this.state.dialogue) this.state.dialogue = null;
        else if (this.state.inventoryOpen || this.state.mapOpen) {
          this.state.inventoryOpen = false;
          this.state.mapOpen = false;
        } else this.state.pauseOpen = !this.state.pauseOpen;
        this.notify();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => { this.state.keys.delete(e.code); };
    const onBlur = () => this.state.keys.clear();
    const onMove = (e: PointerEvent) => {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      this.state.mouse.x = e.clientX - rect.left;
      this.state.mouse.y = e.clientY - rect.top;
      this.state.mouse.worldX = this.state.mouse.x + this.state.cam.x;
      this.state.mouse.worldY = this.state.mouse.y + this.state.cam.y;
    };
    const onDown = (e: PointerEvent) => {
      if (!this.canvas) return;
      if (e.button === 0) this.state.mouse.down = true;
      const rect = this.canvas.getBoundingClientRect();
      this.state.mouse.x = e.clientX - rect.left;
      this.state.mouse.y = e.clientY - rect.top;
    };
    const onUp = () => { this.state.mouse.down = false; };
    const onResize = () => this.resize();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    window.addEventListener("resize", onResize);
    this.canvas?.addEventListener("pointermove", onMove);
    this.canvas?.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);

    this.listeners.push(() => window.removeEventListener("keydown", onKeyDown));
    this.listeners.push(() => window.removeEventListener("keyup", onKeyUp));
    this.listeners.push(() => window.removeEventListener("blur", onBlur));
    this.listeners.push(() => window.removeEventListener("resize", onResize));
    this.listeners.push(() => window.removeEventListener("pointerup", onUp));

    window.__controlsTest = {
      getPos: () => ({ x: this.state.player.x, y: this.state.player.y }),
      getDir: () => this.state.player.dir,
      setKeys: (k) => { this.state.keys = new Set(k); },
      getScreen: () => this.state.screen,
      getTarget: () => this.state.targetId,
    };
  }

  setTouchMove(dx: number, dy: number, active: boolean) {
    this.state.touch.move = { active, dx, dy };
  }

  setTouchAim(dx: number, dy: number, active: boolean) {
    this.state.touch.aim = { active, dx, dy };
    this.state.mouse.down = active;
  }

  /** Hold-to-fire from mobile FIRE button — direction comes from auto-target. */
  setTouchFire(active: boolean) {
    this.state.touch.aim = { active, dx: this.state.touch.aim.dx, dy: this.state.touch.aim.dy };
    this.state.mouse.down = active;
  }

  startTitle() { this.state.screen = "title"; this.notify(); }
  goSelect() { this.state.screen = "select"; this.notify(); }

  startGame(id: CharacterId) {
    const def = CHARACTERS.find((c) => c.id === id);
    if (!def) return;
    const s = createState();
    s.screen = "playing";
    s.characterId = id;
    s.ready = true;
    s.autoTarget = true;
    s.player.maxHp = def.baseHp + def.special.END * 4;
    s.player.hp = s.player.maxHp;
    s.player.speed = def.speed;
    s.player.special = { ...def.special };
    s.player.weapon = def.weapon;
    s.equippedWeapon = def.weapon;
    s.inventory = [
      { id: def.weapon, qty: 1 },
      { id: "stimpack", qty: 4 },
      { id: "ration", qty: 3 },
      { id: "ginger_ale", qty: 2 },
      { id: "flip_phone", qty: 1 },
    ];
    if (def.weapon !== "blaster" && def.id !== "chihuahua") {
      s.inventory.push({ id: "blaster", qty: 1 });
    }
    if (def.id === "pirate_frog") s.inventory.push({ id: "gold_chain", qty: 1 });
    this.seedWorld(s);
    this.state = s;
    this.toast("AUTO-FIRE ON · Move with stick · Hold FIRE or just let auto cook");
    this.notify();
  }

  private seedWorld(s: GameState) {
    const world = buildWorld(77);
    s.world = world;
    s.player.x = world.spawn.x;
    s.player.y = world.spawn.y;
    s.cam.x = clamp(s.player.x - this.viewW / 2, 0, WORLD_W - this.viewW);
    s.cam.y = clamp(s.player.y - this.viewH / 2, 0, WORLD_H - this.viewH);
    s.rocks = world.solids.map((r) => ({ x: r.x, y: r.y, w: r.w, h: r.h }));
    s.crates = [
      { id: 1, x: world.spawn.x + 220, y: world.spawn.y - 40, opened: false,
        loot: [{ id: "ginger_ale", qty: 1 }, { id: "scrap", qty: 3 }] },
      { id: 2, x: 1600, y: 900, opened: false,
        loot: [{ id: "stimpack", qty: 2 }, { id: "gold_chain", qty: 1 }, { id: "ginger_ale", qty: 1 }] },
      { id: 3, x: 2400, y: 1400, opened: false,
        loot: [{ id: "hotdog_launcher", qty: 1 }, { id: "ginger_ale", qty: 1 }, { id: "flip_phone", qty: 2 }] },
      { id: 4, x: 1100, y: 1700, opened: false,
        loot: [{ id: "sandbag", qty: 2 }, { id: "ration", qty: 4 }] },
      { id: 5, x: 2800, y: 600, opened: false,
        loot: [{ id: "quantum_chip", qty: 1 }, { id: "scrap", qty: 8 }] },
      { id: 6, x: 2000, y: 500, opened: false,
        loot: [{ id: "stimpack", qty: 1 }, { id: "ginger_ale", qty: 1 }] },
    ];
    s.npcs = [
      {
        id: "scout", name: "Spike Scout", x: world.scout.x, y: world.scout.y,
        kind: "hedgehog", talked: false,
        lines: [
          "Beep boop, Fren. Auto-lock is hot — hold FIRE or just let it cook.",
          "Loot crates for Ginger Ale. We need three for the fridge cache.",
          "Heavy units drop Quantum Chips — plug one into the ridge relay.",
          "I'll cover your six with the pulse crossbow. Stay frosty.",
        ],
      },
      {
        id: "relay", name: "Canyon Relay", x: world.relay.x, y: world.relay.y,
        kind: "relay", talked: false,
        lines: [
          "RELAY STATUS: OFFLINE",
          "Insert Quantum Chip to begin upload.",
          "Defend this position until transfer completes.",
        ],
      },
    ];
    if (s.characterId !== "chihuahua") {
      s.allies.push({ kind: "chihuahua", x: s.player.x - 40, y: s.player.y + 30, hp: 90, maxHp: 90, fireCd: 0, anim: 0 });
    }
    if (s.characterId !== "hedgehog") {
      s.allies.push({ kind: "hedgehog", x: s.player.x + 50, y: s.player.y - 20, hp: 100, maxHp: 100, fireCd: 0, anim: 0 });
    }
    // Fewer openers so mobile players don't get crushed at spawn
    for (let i = 0; i < 5; i++) {
      this.spawnEnemy(s, 1000 + Math.random() * 450, 750 + Math.random() * 350, "spider");
    }
    this.spawnEnemy(s, 1500, 1050, "heavy");
  }

  spawnEnemy(s: GameState, x: number, y: number, type: "spider" | "heavy") {
    const heavy = type === "heavy";
    s.enemies.push({
      id: s.nextEnemyId++, x, y,
      hp: heavy ? 80 : 32, maxHp: heavy ? 80 : 32,
      speed: heavy ? 62 : 85 + s.wave * 3,
      r: heavy ? 28 : 20, type,
      anim: Math.random() * 4, hitFlash: 0, attackCd: 0,
    });
  }

  toast(msg: string) { this.state.message = msg; this.state.messageT = 3.5; }
  addFloat(x: number, y: number, text: string, color: string) {
    this.state.floats.push({ x, y, text, color, life: 0.9 });
  }
  burst(x: number, y: number, color: string, n = 8) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 120;
      this.state.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0.3 + Math.random() * 0.4, color, size: 2 + Math.random() * 3,
      });
    }
  }

  addItem(id: ItemId, qty = 1) {
    const def = ITEMS[id];
    if (def.stackable) {
      const slot = this.state.inventory.find((s) => s.id === id);
      if (slot) slot.qty += qty;
      else this.state.inventory.push({ id, qty });
    } else {
      for (let i = 0; i < qty; i++) this.state.inventory.push({ id, qty: 1 });
    }
    if (id === "ginger_ale") this.state.quest.gingerFound += qty;
    if (id === "quantum_chip") this.state.quest.chipFound = true;
  }

  useItem(id: ItemId) {
    const slot = this.state.inventory.find((s) => s.id === id);
    if (!slot || slot.qty <= 0) { this.toast(`No ${ITEMS[id].name}`); return; }
    const def = ITEMS[id];
    if (def.type === "consumable" && def.heal) {
      if (this.state.player.hp >= this.state.player.maxHp) { this.toast("Already full HP"); return; }
      this.state.player.hp = Math.min(this.state.player.maxHp, this.state.player.hp + def.heal);
      slot.qty -= 1;
      if (slot.qty <= 0) this.state.inventory = this.state.inventory.filter((s) => s !== slot);
      this.addFloat(this.state.player.x, this.state.player.y - 30, `+${def.heal} HP`, "#33ff66");
      this.toast(`Used ${def.name}`);
      this.notify();
    } else if (def.type === "weapon") {
      this.state.equippedWeapon = id;
      this.state.player.weapon = id;
      this.toast(`Equipped ${def.name}`);
      this.notify();
    }
  }

  cycleWeapon() {
    const weapons = this.state.inventory.map((s) => s.id).filter((id) => ITEMS[id].type === "weapon");
    if (weapons.length === 0) return;
    const idx = weapons.indexOf(this.state.equippedWeapon);
    const next = weapons[(idx + 1) % weapons.length]!;
    this.state.equippedWeapon = next;
    this.state.player.weapon = next;
    this.toast(`Weapon: ${ITEMS[next].name}`);
    this.notify();
  }

  tryDash() {
    const p = this.state.player;
    if (p.dashCd > 0 || p.dashT > 0) return;
    p.dashT = 0.2;
    p.dashCd = 1.15 - p.special.AGI * 0.05;
    p.invuln = Math.max(p.invuln, 0.28);
    this.burst(p.x, p.y, "#4ecdc4", 6);
  }

  tryInteract() {
    const s = this.state;
    const p = s.player;
    for (const n of s.npcs) {
      if (dist(p.x, p.y, n.x, n.y) < 70) {
        if (n.id === "relay") {
          if (s.quest.chipFound && !s.quest.chipDelivered) {
            s.quest.chipDelivered = true;
            s.inventory = s.inventory.filter((i) => i.id !== "quantum_chip");
            this.toast("Quantum Chip inserted — HOLD THE RELAY!");
            this.notify();
            return;
          }
          if (s.quest.chipDelivered) {
            this.toast(
              s.quest.relayHold >= 20
                ? "Relay online. Mission complete!"
                : `Upload ${Math.floor((s.quest.relayHold / 20) * 100)}%… defend!`,
            );
            return;
          }
        }
        s.dialogue = { open: true, speaker: n.name, lines: n.lines, index: 0 };
        if (n.id === "scout") s.quest.talkedScout = true;
        n.talked = true;
        this.notify();
        return;
      }
    }
    for (const c of s.crates) {
      if (!c.opened && dist(p.x, p.y, c.x, c.y) < 55) {
        c.opened = true;
        s.quest.cratesOpened += 1;
        for (const loot of c.loot) {
          this.addItem(loot.id, loot.qty);
          this.addFloat(c.x, c.y - 20, `+${loot.qty} ${ITEMS[loot.id].name}`, "#d4a017");
        }
        this.burst(c.x, c.y, "#d4a017", 10);
        this.toast("Crate looted");
        this.notify();
        return;
      }
    }
  }

  advanceDialogue() {
    const d = this.state.dialogue;
    if (!d) return;
    if (d.index < d.lines.length - 1) d.index += 1;
    else this.state.dialogue = null;
    this.notify();
  }

  private collidesSolid(x: number, y: number, r: number): boolean {
    const world = this.state.world;
    if (!world) {
      for (const rock of this.state.rocks) {
        const nx = clamp(x, rock.x, rock.x + rock.w);
        const ny = clamp(y, rock.y, rock.y + rock.h);
        if (dist(x, y, nx, ny) < r) return true;
      }
      return false;
    }
    const moved = moveCollide(x, y, 0, 0, r, world.solids, world);
    return Math.hypot(moved.x - x, moved.y - y) > 0.01;
  }

  private moveEntity(x: number, y: number, dx: number, dy: number, r: number) {
    const world = this.state.world;
    if (world) return moveCollide(x, y, dx, dy, r, world.solids, world);
    let nx = x + dx;
    let ny = y + dy;
    if (this.collidesSolid(nx, y, r)) nx = x;
    if (this.collidesSolid(nx, ny, r)) ny = y;
    return { x: clamp(nx, 40, WORLD_W - 40), y: clamp(ny, 40, WORLD_H - 40) };
  }

  private findAutoTarget(px: number, py: number, range: number): Enemy | null {
    const s = this.state;
    // Sticky lock — keep current target until dead or far out of range
    if (s.targetId != null) {
      const cur = s.enemies.find((e) => e.id === s.targetId);
      if (cur) {
        const d = dist(px, py, cur.x, cur.y);
        if (d < range * 1.4) return cur;
      }
    }
    let best: Enemy | null = null;
    let bestD = range;
    for (const e of s.enemies) {
      let d = dist(px, py, e.x, e.y);
      if (e.type === "heavy") d *= 0.9; // prefer heavies slightly
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private loop = (t: number) => {
    let dt = (t - this.last) / 1000;
    this.last = t;
    dt = Math.min(dt, 0.1);
    if (this.state.hitStop > 0) {
      this.state.hitStop -= dt;
      dt *= 0.15;
    }
    const s = this.state;
    if (
      s.screen === "playing" && !s.inventoryOpen && !s.mapOpen && !s.pauseOpen && !s.dialogue
    ) {
      this.update(dt);
    } else if (s.screen === "playing") {
      s.time += dt;
      if (s.messageT > 0) s.messageT -= dt;
    }
    this.shakePhase += dt * 18;
    this.render();
    this.notifyTimer += dt;
    if (this.notifyTimer > 0.12) {
      this.notifyTimer = 0;
      if (s.screen === "playing") this.notify();
    }
    this.raf = requestAnimationFrame(this.loop);
  };

  update(dt: number) {
    const s = this.state;
    s.time += dt;
    if (s.messageT > 0) s.messageT -= dt;
    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 4);

    const p = s.player;
    p.fireCd = Math.max(0, p.fireCd - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    if (p.dashT > 0) p.dashT = Math.max(0, p.dashT - dt);

    let mx = 0;
    let my = 0;
    if (s.keys.has("KeyW") || s.keys.has("ArrowUp")) my -= 1;
    if (s.keys.has("KeyS") || s.keys.has("ArrowDown")) my += 1;
    if (s.keys.has("KeyA") || s.keys.has("ArrowLeft")) mx -= 1;
    if (s.keys.has("KeyD") || s.keys.has("ArrowRight")) mx += 1;
    if (s.touch.move.active) {
      mx += s.touch.move.dx;
      my += s.touch.move.dy;
    }
    const mlen = Math.hypot(mx, my);
    if (mlen > 0) {
      mx /= mlen;
      my /= mlen;
      let spd = p.speed * (1 + p.special.AGI * 0.02) * (p.dashT > 0 ? 2.6 : 1);
      if (s.world) {
        const tile = sampleGround(p.x, p.y, s.world);
        spd *= terrainSpeedMult(tile);
        const dmg = terrainDamagePerSec(tile);
        if (dmg > 0 && p.invuln <= 0) {
          p.hp -= dmg * dt;
          if (p.hp <= 0) {
            p.hp = 0;
            s.screen = "dead";
            this.notify();
          }
        }
      }
      const moved = this.moveEntity(p.x, p.y, mx * spd * dt, my * spd * dt, 16);
      p.x = moved.x;
      p.y = moved.y;
      p.walkT += dt;
      if (p.walkT > 0.12) {
        p.walkT = 0;
        p.walkFrame = (p.walkFrame + 1) % 4;
      }
      p.dir = (Math.abs(mx) > Math.abs(my) ? (mx < 0 ? 1 : 2) : my < 0 ? 3 : 0) as Dir;
    }

    // ---- AIM + AUTO-TARGET + FIRE ----
    let ax = s.mouse.worldX - p.x;
    let ay = s.mouse.worldY - p.y;

    const wdef = ITEMS[s.equippedWeapon];
    const range = (wdef.range ?? 400) * (1 + p.special.PER * 0.04);

    let target: Enemy | null = null;
    if (s.autoTarget) {
      target = this.findAutoTarget(p.x, p.y, range);
      s.targetId = target?.id ?? null;
    } else {
      s.targetId = null;
    }

    const stickMag = s.touch.aim.active
      ? Math.hypot(s.touch.aim.dx, s.touch.aim.dy)
      : 0;

    if (target && s.autoTarget) {
      // Auto-target always owns aim direction (sticky lock)
      ax = target.x - p.x;
      ay = target.y - p.y;
    } else if (s.touch.aim.active && stickMag > 0.25) {
      ax = s.touch.aim.dx;
      ay = s.touch.aim.dy;
    } else if (!s.autoTarget && s.touch.aim.active) {
      // Free-aim pad held with no stick deflection — face last dir
      const faces: [number, number][] = [[0, 1], [-1, 0], [1, 0], [0, -1]];
      const f = faces[p.dir] ?? [0, 1];
      ax = f[0];
      ay = f[1];
    }

    let alen = Math.hypot(ax, ay) || 1;
    ax /= alen;
    ay /= alen;
    if (Math.abs(ax) > 0.15 || Math.abs(ay) > 0.15) {
      p.dir = (Math.abs(ax) > Math.abs(ay) ? (ax < 0 ? 1 : 2) : ay < 0 ? 3 : 0) as Dir;
    }

    // Fire: hold pad / click / F  OR  auto-fire while locked
    const holdingFire = s.mouse.down || s.keys.has("KeyF") || s.touch.aim.active;
    const autoFire = s.autoTarget && target != null;
    if ((holdingFire || autoFire) && p.fireCd <= 0 && Math.hypot(ax, ay) > 0.01) {
      this.fireWeapon(p.x, p.y, ax, ay, "player");
    }

    s.cam.x = clamp(p.x - this.viewW / 2 + ax * 40, 0, Math.max(0, WORLD_W - this.viewW));
    s.cam.y = clamp(p.y - this.viewH / 2 + ay * 40, 0, Math.max(0, WORLD_H - this.viewH));
    s.mouse.worldX = s.mouse.x + s.cam.x;
    s.mouse.worldY = s.mouse.y + s.cam.y;

    // Allies
    for (const a of s.allies) {
      if (a.hp <= 0) continue;
      a.anim += dt * 6;
      a.fireCd = Math.max(0, a.fireCd - dt);
      const follow = a.kind === "chihuahua" ? 70 : 100;
      if (dist(a.x, a.y, p.x, p.y) > follow) {
        const ang = Math.atan2(p.y - a.y, p.x - a.x);
        const spd = a.kind === "chihuahua" ? 200 : 150;
        const moved = this.moveEntity(a.x, a.y, Math.cos(ang) * spd * dt, Math.sin(ang) * spd * dt, 14);
        a.x = moved.x;
        a.y = moved.y;
      }
      let nearest: Enemy | null = null;
      let nd = 420;
      for (const e of s.enemies) {
        const d = dist(a.x, a.y, e.x, e.y);
        if (d < nd) { nd = d; nearest = e; }
      }
      if (nearest && a.fireCd <= 0 && nd > 0) {
        const dx = (nearest.x - a.x) / nd;
        const dy = (nearest.y - a.y) / nd;
        if (a.kind === "chihuahua") {
          this.spawnBullet(a.x, a.y, dx, dy, 14, 0.9, "ally", "hotdog", 8);
          a.fireCd = 0.28;
        } else {
          this.spawnBullet(a.x, a.y, dx, dy, 18, 1.1, "ally", "bolt", 6);
          a.fireCd = 0.55;
        }
      }
    }

    // Enemies
    for (const e of s.enemies) {
      e.anim += dt * 5;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.attackCd = Math.max(0, e.attackCd - dt);
      const d = dist(e.x, e.y, p.x, p.y);
      if (d > 8) {
        let vx = ((p.x - e.x) / d) * e.speed;
        let vy = ((p.y - e.y) / d) * e.speed;
        for (const o of s.enemies) {
          if (o === e) continue;
          const od = dist(e.x, e.y, o.x, o.y);
          if (od < 40 && od > 0) {
            vx -= ((o.x - e.x) / od) * 30;
            vy -= ((o.y - e.y) / od) * 30;
          }
        }
        const moved = this.moveEntity(e.x, e.y, vx * dt, vy * dt, e.r * 0.6);
        e.x = moved.x;
        e.y = moved.y;
      }
      if (d < e.r + 18 && e.attackCd <= 0 && p.invuln <= 0) {
        const dmg = e.type === "heavy" ? 12 : 7;
        p.hp -= dmg;
        p.invuln = 0.55;
        e.attackCd = 0.95;
        s.shake = 0.25;
        this.addFloat(p.x, p.y - 20, `-${dmg}`, "#e85d4c");
        this.burst(p.x, p.y, "#e85d4c", 5);
        if (p.hp <= 0) {
          p.hp = 0;
          s.screen = "dead";
          this.notify();
        }
      }
      for (const a of s.allies) {
        if (a.hp <= 0) continue;
        if (dist(e.x, e.y, a.x, a.y) < e.r + 14 && e.attackCd <= 0.1) {
          a.hp -= e.type === "heavy" ? 8 : 5;
          if (a.hp < 0) a.hp = 0;
        }
      }
    }

    // Bullets
    for (const b of s.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (this.collidesSolid(b.x, b.y, b.r)) b.life = 0;
      if (b.from === "player" || b.from === "ally") {
        for (const e of s.enemies) {
          if (dist(b.x, b.y, e.x, e.y) < e.r + b.r) {
            e.hp -= b.dmg;
            e.hitFlash = 0.12;
            b.life = 0;
            s.hitStop = 0.04;
            this.addFloat(e.x, e.y - 18, `${Math.round(b.dmg)}`, "#f0e6d2");
            this.burst(e.x, e.y, "#33ff66", 4);
            if (e.hp <= 0) this.killEnemy(e);
            break;
          }
        }
      }
    }
    s.bullets = s.bullets.filter((b) => b.life > 0);

    // Spawns — gentler early game
    s.spawnTimer -= dt;
    const maxEnemies = 10 + s.wave * 2;
    if (s.spawnTimer <= 0 && s.enemies.length < maxEnemies) {
      s.spawnTimer = Math.max(1.1, 3.0 - s.wave * 0.1);
      const edge = Math.floor(Math.random() * 4);
      let x = 0, y = 0;
      if (edge === 0) { x = Math.random() * WORLD_W; y = 60; }
      else if (edge === 1) { x = WORLD_W - 60; y = Math.random() * WORLD_H; }
      else if (edge === 2) { x = Math.random() * WORLD_W; y = WORLD_H - 60; }
      else { x = 60; y = Math.random() * WORLD_H; }
      if (dist(x, y, p.x, p.y) > 320) {
        const type = Math.random() < 0.1 + s.wave * 0.015 ? "heavy" : "spider";
        this.spawnEnemy(s, x, y, type);
      }
    }

    if (s.quest.chipDelivered && s.quest.relayHold < 20) {
      const relay = s.npcs.find((n) => n.id === "relay");
      if (relay && dist(p.x, p.y, relay.x, relay.y) < 160) {
        s.quest.relayHold += dt;
        if (s.quest.relayHold >= 20) {
          s.screen = "victory";
          s.victoryT = 0;
          this.notify();
        }
      }
    }

    for (const f of s.floats) { f.y -= 28 * dt; f.life -= dt; }
    s.floats = s.floats.filter((f) => f.life > 0);
    for (const pt of s.particles) {
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 80 * dt; pt.life -= dt;
    }
    s.particles = s.particles.filter((pt) => pt.life > 0);

    const wave = 1 + Math.floor(s.kills / 8);
    if (wave > s.wave) {
      s.wave = wave;
      this.toast(`Wave ${s.wave} — spiders intensifying`);
    }
  }

  killEnemy(e: Enemy) {
    const s = this.state;
    s.enemies = s.enemies.filter((x) => x !== e);
    if (s.targetId === e.id) s.targetId = null;
    s.kills += 1;
    s.quest.spidersKilled += 1;
    const xp = e.type === "heavy" ? 25 : 10;
    const caps = e.type === "heavy" ? 18 : 6;
    s.player.xp += xp;
    s.player.caps += caps;
    this.addItem("scrap", e.type === "heavy" ? 3 : 1);
    if (e.type === "heavy" && Math.random() < 0.55 && !s.quest.chipFound) {
      this.addItem("quantum_chip", 1);
      this.toast("Quantum Chip recovered!");
    }
    if (Math.random() < 0.15) this.addItem("stimpack", 1);
    if (Math.random() < 0.12) this.addItem("ginger_ale", 1);
    this.burst(e.x, e.y, "#888", 14);
    s.shake = 0.15;
    while (s.player.xp >= s.player.xpToLevel) {
      s.player.xp -= s.player.xpToLevel;
      s.player.level += 1;
      s.player.xpToLevel = Math.floor(s.player.xpToLevel * 1.35);
      s.player.maxHp += 12;
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + 30);
      this.toast(`LEVEL UP — ${s.player.level}`);
      this.addFloat(s.player.x, s.player.y - 40, "LEVEL UP", "#d4a017");
    }
  }

  fireWeapon(x: number, y: number, dx: number, dy: number, from: "player" | "ally") {
    const s = this.state;
    const o = ITEMS[s.equippedWeapon];
    const base = o.damage ?? 12;
    const per = s.player.special.PER;
    const str = s.player.special.STR;
    const dmg = base + per * 0.6 + (o.id === "cutlass" ? str * 0.8 : 0);
    const rate = o.fireRate ?? 0.25;
    s.player.fireCd = rate * (1 - s.player.special.AGI * 0.02);

    if (o.id === "cutlass") {
      for (const e of s.enemies) {
        if (dist(x, y, e.x, e.y) < (o.range ?? 70)) {
          const ang = Math.atan2(e.y - y, e.x - x);
          let diff = Math.abs(ang - Math.atan2(dy, dx));
          if (diff > Math.PI) diff = Math.PI * 2 - diff;
          if (diff < 1.2) {
            e.hp -= dmg;
            e.hitFlash = 0.12;
            this.addFloat(e.x, e.y - 18, `${Math.round(dmg)}`, "#f0e6d2");
            this.burst(e.x, e.y, "#d4a017", 5);
            if (e.hp <= 0) this.killEnemy(e);
          }
        }
      }
      s.shake = 0.08;
      this.burst(x + dx * 30, y + dy * 30, "#d4a017", 4);
      return;
    }

    const kind: Bullet["kind"] =
      o.id === "hotdog_launcher" ? "hotdog" : o.id === "crossbow" ? "bolt" : "plasma";
    const spd = kind === "bolt" ? 520 : kind === "hotdog" ? 480 : 560;
    this.spawnBullet(x + dx * 22, y + dy * 22, dx, dy, dmg, (o.range ?? 400) / spd, from, kind, 7, spd);
    if (kind === "hotdog") {
      const px = -dy * 0.15;
      const py = dx * 0.15;
      this.spawnBullet(
        x + dx * 22 + px * 20, y + dy * 22 + py * 20,
        dx + px, dy + py, dmg * 0.7, 0.85, from, kind, 6, spd,
      );
    }
  }

  spawnBullet(
    x: number, y: number, dx: number, dy: number, dmg: number, life: number,
    from: "player" | "ally", kind: Bullet["kind"], r: number, speed = 500,
  ) {
    const len = Math.hypot(dx, dy) || 1;
    this.state.bullets.push({
      x, y, vx: (dx / len) * speed, vy: (dy / len) * speed,
      dmg, life, from, kind, r,
    });
  }

  render() {
    const ctx = this.ctx;
    if (!ctx || !this.canvas) return;
    const s = this.state;
    const w = this.viewW;
    const h = this.viewH;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (s.screen === "title" || s.screen === "select") {
      this.renderMenuBg(ctx, w, h);
      ctx.restore();
      return;
    }

    const sh = s.shake;
    const shakeX = sh > 0 ? Math.sin(this.shakePhase * 1.7) * 3.2 * sh : 0;
    const shakeY = sh > 0 ? Math.cos(this.shakePhase * 2.1) * 2.6 * sh : 0;

    ctx.save();
    ctx.translate(-s.cam.x + shakeX, -s.cam.y + shakeY);

    this.drawTerrain(ctx);
    this.drawWaterAndPaths(ctx);
    this.drawDunes(ctx);
    this.drawCraters(ctx);
    this.drawSolids(ctx);
    this.drawProps(ctx);
    this.drawCrates(ctx);
    this.drawNpcs(ctx);
    this.drawEnemies(ctx);
    this.drawAllies(ctx);
    this.drawPlayer(ctx);
    this.drawTargetReticle(ctx);
    this.drawBullets(ctx);
    this.drawParticles(ctx);
    this.drawFloats(ctx);

    ctx.restore();

    const grad = ctx.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, h * 0.78);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(10,6,4,0.48)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (s.screen === "dead")
      this.drawOverlay(ctx, w, h, "KIA — Wasteland claims another Fren", "Tap Restart");
    if (s.screen === "victory")
      this.drawOverlay(ctx, w, h, "RELAY ONLINE — Canyon secured!", "Victory · New Run");

    ctx.restore();
  }

  private renderMenuBg(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const s = this.state;
    const hero = getImage("/game/art/hero-power-armor.jpg");
    const battle = getImage("/game/art/battle-scene.jpg");
    const bg = s.screen === "title" && hero ? hero : battle ?? hero;
    if (bg) {
      const focusY = bg === hero ? 0.38 : 0.5;
      const scale = Math.max(w / bg.width, h / bg.height) * (bg === hero ? 1.12 : 1);
      const bw = bg.width * scale;
      const bh = bg.height * scale;
      const dx = (w - bw) / 2;
      const dy = h * 0.08 - bh * focusY * 0.35;
      ctx.drawImage(bg, dx, dy, bw, bh);
      if (s.screen === "title") {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "rgba(8,6,4,0.25)");
        g.addColorStop(0.42, "rgba(8,6,4,0.12)");
        g.addColorStop(0.68, "rgba(8,6,4,0.55)");
        g.addColorStop(1, "rgba(8,6,4,0.92)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.fillStyle = "rgba(8,6,4,0.72)";
        ctx.fillRect(0, 0, w, h);
      }
    } else {
      ctx.fillStyle = "#1a1510";
      ctx.fillRect(0, 0, w, h);
    }
  }

  private groundColor(kind: TileKind, n: number): string {
    const key = `${kind}:${(n * 10) | 0}`;
    const hit = this.tileCache.get(key);
    if (hit) return hit;
    let c: string;
    switch (kind) {
      case "road": c = `rgb(${58 + n * 14},${54 + n * 12},${46 + n * 10})`; break;
      case "cracked": c = `rgb(${168 + n * 20},${128 + n * 16},${78 + n * 10})`; break;
      case "ash": c = `rgb(${110 + n * 18},${98 + n * 14},${78 + n * 10})`; break;
      case "toxic": c = `rgb(${70 + n * 20},${130 + n * 40},${40 + n * 10})`; break;
      case "shallow": c = `rgb(${50 + n * 10},${110 + n * 20},${120 + n * 20})`; break;
      case "deep": c = `rgb(${30 + n * 8},${80 + n * 16},${100 + n * 18})`; break;
      case "mesa": c = `rgb(${150 + n * 20},${90 + n * 12},${55 + n * 8})`; break;
      case "scrapyard": c = `rgb(${100 + n * 16},${88 + n * 12},${70 + n * 10})`; break;
      case "glow": c = `rgb(${90 + n * 30},${140 + n * 40},${100 + n * 20})`; break;
      case "crater": c = `rgb(${70 + n * 12},${58 + n * 10},${48 + n * 8})`; break;
      case "grass": c = `rgb(${90 + n * 20},${120 + n * 25},${55 + n * 12})`; break;
      case "salt": c = `rgb(${190 + n * 20},${180 + n * 18},${160 + n * 14})`; break;
      default: c = `rgb(${150 + n * 30},${118 + n * 20},${70 + n * 10})`;
    }
    this.tileCache.set(key, c);
    return c;
  }

  private drawTerrain(ctx: CanvasRenderingContext2D) {
    const s = this.state;
    const cam = s.cam;
    const tile = 28;
    const x0 = Math.floor(cam.x / tile) * tile - tile;
    const y0 = Math.floor(cam.y / tile) * tile - tile;
    const x1 = cam.x + this.viewW + tile;
    const y1 = cam.y + this.viewH + tile;
    for (let y = y0; y < y1; y += tile) {
      for (let x = x0; x < x1; x += tile) {
        const n = hash2(Math.floor(x / tile), Math.floor(y / tile));
        const kind = s.world ? sampleGround(x + tile / 2, y + tile / 2, s.world) : "sand";
        ctx.fillStyle = this.groundColor(kind, n);
        ctx.fillRect(x, y, tile + 1, tile + 1);
      }
    }
  }

  private drawWaterAndPaths(ctx: CanvasRenderingContext2D) {
    const world = this.state.world;
    if (!world) return;
    for (const L of world.lakes) {
      if (L.x + L.rx < this.state.cam.x - 40 || L.x - L.rx > this.state.cam.x + this.viewW + 40) continue;
      if (L.y + L.ry < this.state.cam.y - 40 || L.y - L.ry > this.state.cam.y + this.viewH + 40) continue;
      ctx.save();
      ctx.translate(L.x, L.y);
      ctx.scale(L.rx, L.ry);
      const g = ctx.createRadialGradient(0, 0, 0.2, 0, 0, 1);
      if (L.toxic) {
        g.addColorStop(0, "rgba(160,255,60,0.35)");
        g.addColorStop(1, "rgba(40,90,20,0.15)");
      } else {
        g.addColorStop(0, "rgba(120,220,240,0.35)");
        g.addColorStop(1, "rgba(20,60,90,0.12)");
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const river of world.rivers) {
      if (river.points.length < 2) continue;
      ctx.strokeStyle = river.toxic ? "rgba(120,200,50,0.45)" : "rgba(60,150,180,0.4)";
      ctx.lineWidth = river.width * 0.55;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(river.points[0]!.x, river.points[0]!.y);
      for (let i = 1; i < river.points.length; i++) ctx.lineTo(river.points[i]!.x, river.points[i]!.y);
      ctx.stroke();
    }
  }

  private drawDunes(ctx: CanvasRenderingContext2D) {
    const world = this.state.world;
    if (!world) return;
    const cam = this.state.cam;
    ctx.fillStyle = "rgba(200,160,90,0.08)";
    for (const d of world.dunes) {
      if (d.x + d.rx < cam.x || d.x - d.rx > cam.x + this.viewW) continue;
      if (d.y + d.ry < cam.y || d.y - d.ry > cam.y + this.viewH) continue;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.rx, d.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawCraters(ctx: CanvasRenderingContext2D) {
    const world = this.state.world;
    if (!world) return;
    const cam = this.state.cam;
    for (const c of world.craters) {
      if (c.x + c.r < cam.x || c.x - c.r > cam.x + this.viewW) continue;
      if (c.y + c.r < cam.y || c.y - c.r > cam.y + this.viewH) continue;
      ctx.strokeStyle = "rgba(40,30,20,0.35)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r * 0.9, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private drawSolids(ctx: CanvasRenderingContext2D) {
    const world = this.state.world;
    const cam = this.state.cam;
    const solids = world?.solids ?? this.state.rocks.map((r) => ({ ...r, kind: "rock" as const }));
    for (const r of solids) {
      if (r.x + r.w < cam.x - 20 || r.x > cam.x + this.viewW + 20) continue;
      if (r.y + r.h < cam.y - 20 || r.y > cam.y + this.viewH + 20) continue;
      if (r.kind === "mesa") {
        ctx.fillStyle = "#8a5a38";
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, r.w, r.h, 6);
        ctx.fill();
        ctx.fillStyle = "#a06848";
        ctx.fillRect(r.x + 4, r.y + 3, r.w * 0.7, r.h * 0.25);
      } else if (r.kind === "ruin") {
        ctx.fillStyle = "#5a5048";
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.fillStyle = "#6e6458";
        ctx.fillRect(r.x + 3, r.y + 3, r.w * 0.4, r.h * 0.35);
      } else if (r.kind === "car") {
        ctx.fillStyle = "#3a4540";
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, r.w, r.h, 4);
        ctx.fill();
        ctx.fillStyle = "#1a2020";
        ctx.fillRect(r.x + r.w * 0.15, r.y + 2, r.w * 0.7, r.h * 0.35);
      } else if (r.kind === "fence") {
        ctx.fillStyle = "#6a5a40";
        ctx.fillRect(r.x, r.y, r.w, r.h);
      } else {
        ctx.fillStyle = "#5a4634";
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, r.w, r.h, 8);
        ctx.fill();
        ctx.fillStyle = "#6e5640";
        ctx.beginPath();
        ctx.roundRect(r.x + 4, r.y + 4, r.w * 0.55, r.h * 0.4, 6);
        ctx.fill();
      }
    }
  }

  private drawProps(ctx: CanvasRenderingContext2D) {
    const world = this.state.world;
    if (!world) return;
    const cam = this.state.cam;
    for (const p of world.props) {
      if (p.x < cam.x - 40 || p.x > cam.x + this.viewW + 40) continue;
      if (p.y < cam.y - 60 || p.y > cam.y + this.viewH + 40) continue;
      this.drawOneProp(ctx, p);
    }
  }

  private drawOneProp(ctx: CanvasRenderingContext2D, p: Prop) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    const sc = p.scale;
    switch (p.kind) {
      case "cactus":
        ctx.fillStyle = "#3a8a4a";
        ctx.fillRect(-4 * sc, -22 * sc, 8 * sc, 24 * sc);
        ctx.fillRect(-12 * sc, -14 * sc, 10 * sc, 5 * sc);
        ctx.fillRect(4 * sc, -18 * sc, 10 * sc, 5 * sc);
        break;
      case "barrel":
        ctx.fillStyle = "#6a5030";
        ctx.fillRect(-7 * sc, -12 * sc, 14 * sc, 16 * sc);
        ctx.strokeStyle = "#d4a017";
        ctx.strokeRect(-7 * sc, -12 * sc, 14 * sc, 16 * sc);
        break;
      case "billboard":
      case "neon":
        ctx.fillStyle = "#2a2a28";
        ctx.fillRect(-3 * sc, -28 * sc, 6 * sc, 28 * sc);
        ctx.fillStyle = p.kind === "neon" ? "#33ff66" : "#8a7030";
        ctx.fillRect(-16 * sc, -48 * sc, 32 * sc, 20 * sc);
        break;
      case "car":
      case "wreck":
        ctx.fillStyle = "#3a4548";
        ctx.fillRect(-18 * sc, -8 * sc, 36 * sc, 14 * sc);
        break;
      case "bus":
        ctx.fillStyle = "#4a5a40";
        ctx.fillRect(-30 * sc, -12 * sc, 60 * sc, 18 * sc);
        break;
      case "crystal":
        ctx.fillStyle = "rgba(80,220,200,0.85)";
        ctx.beginPath();
        ctx.moveTo(0, -16 * sc);
        ctx.lineTo(6 * sc, 4 * sc);
        ctx.lineTo(-6 * sc, 4 * sc);
        ctx.fill();
        break;
      case "deadtree":
        ctx.strokeStyle = "#5a4030";
        ctx.lineWidth = 3 * sc;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -28 * sc);
        ctx.lineTo(-10 * sc, -36 * sc);
        ctx.moveTo(0, -20 * sc);
        ctx.lineTo(12 * sc, -30 * sc);
        ctx.stroke();
        break;
      case "sandbag":
        ctx.fillStyle = "#8a7040";
        ctx.fillRect(-12 * sc, -6 * sc, 24 * sc, 10 * sc);
        break;
      case "sign":
        ctx.fillStyle = "#8a3030";
        ctx.fillRect(-10 * sc, -22 * sc, 20 * sc, 12 * sc);
        ctx.fillStyle = "#5a4030";
        ctx.fillRect(-2 * sc, -10 * sc, 4 * sc, 12 * sc);
        break;
      case "totem":
        ctx.fillStyle = "#6a5040";
        ctx.fillRect(-5 * sc, -26 * sc, 10 * sc, 28 * sc);
        ctx.fillStyle = "#d4a017";
        ctx.beginPath();
        ctx.arc(0, -28 * sc, 7 * sc, 0, Math.PI * 2);
        ctx.fill();
        break;
      case "mushroom":
        ctx.fillStyle = "#c05070";
        ctx.beginPath();
        ctx.ellipse(0, -10 * sc, 10 * sc, 6 * sc, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e8d0b0";
        ctx.fillRect(-2 * sc, -8 * sc, 4 * sc, 10 * sc);
        break;
      case "tire":
        ctx.strokeStyle = "#2a2a2a";
        ctx.lineWidth = 4 * sc;
        ctx.beginPath();
        ctx.arc(0, 0, 8 * sc, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case "pyramid":
        ctx.fillStyle = "#b09050";
        ctx.beginPath();
        ctx.moveTo(0, -20 * sc);
        ctx.lineTo(16 * sc, 8 * sc);
        ctx.lineTo(-16 * sc, 8 * sc);
        ctx.fill();
        break;
      case "lamp":
        ctx.strokeStyle = "#aaa";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -26 * sc);
        ctx.stroke();
        ctx.fillStyle = "rgba(255,220,120,0.7)";
        ctx.beginPath();
        ctx.arc(0, -28 * sc, 5 * sc, 0, Math.PI * 2);
        ctx.fill();
        break;
      case "fence":
        ctx.fillStyle = "#6a5a40";
        ctx.fillRect(-10 * sc, -4 * sc, 20 * sc, 6 * sc);
        break;
      default:
        ctx.fillStyle = "#6a5a40";
        ctx.fillRect(-6 * sc, -6 * sc, 12 * sc, 10 * sc);
    }
    ctx.restore();
  }

  private drawCrates(ctx: CanvasRenderingContext2D) {
    for (const c of this.state.crates) {
      ctx.save();
      ctx.translate(c.x, c.y);
      if (c.opened) {
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = "#4a3a20";
      } else {
        ctx.fillStyle = "#8b6914";
        ctx.shadowColor = `rgba(212,160,23,${0.3 + (0.5 + Math.sin(this.state.time * 3) * 0.5) * 0.4})`;
        ctx.shadowBlur = 12;
      }
      ctx.fillRect(-16, -14, 32, 28);
      ctx.strokeStyle = "#d4a017";
      ctx.lineWidth = 2;
      ctx.strokeRect(-16, -14, 32, 28);
      ctx.shadowBlur = 0;
      ctx.fillStyle = c.opened ? "#666" : "#f0e6d2";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(c.opened ? "EMPTY" : "LOOT", 0, 4);
      ctx.restore();
    }
  }

  private drawNpcs(ctx: CanvasRenderingContext2D) {
    for (const n of this.state.npcs) {
      if (n.kind === "hedgehog") {
        drawSprite(ctx, "/game/sprites/hedgehog/sheet-transparent.png", n.x - 32, n.y - 48, 64, 80);
      } else {
        ctx.fillStyle = "#2a3540";
        ctx.fillRect(n.x - 10, n.y - 60, 20, 70);
        ctx.fillStyle = this.state.quest.chipDelivered ? "#33ff66" : "#e85d4c";
        ctx.beginPath();
        ctx.arc(n.x, n.y - 70, 10, 0, Math.PI * 2);
        ctx.fill();
        if (this.state.quest.chipDelivered) {
          ctx.strokeStyle = "rgba(51,255,102,0.5)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(n.x, n.y - 70, 16 + (this.state.time % 1) * 10, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.fillStyle = "#f0e6d2";
      ctx.font = "11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(n.name, n.x, n.y + 30);
      if (dist(this.state.player.x, this.state.player.y, n.x, n.y) < 70) {
        ctx.fillStyle = "#d4a017";
        ctx.fillText("[E] Talk", n.x, n.y + 44);
      }
    }
  }

  private drawAllies(ctx: CanvasRenderingContext2D) {
    for (const a of this.state.allies) {
      if (a.hp <= 0) continue;
      const frame = (Math.floor(a.anim) % 4) + 1;
      if (a.kind === "chihuahua") {
        drawSprite(ctx, `/game/sprites/chihuahua/sheet-${frame}.png`, a.x - 40, a.y - 40, 80, 68);
      } else {
        drawSprite(ctx, "/game/sprites/hedgehog/sheet-transparent.png", a.x - 28, a.y - 40, 56, 70);
      }
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(a.x - 16, a.y - 48, 32, 4);
      ctx.fillStyle = "#33ff66";
      ctx.fillRect(a.x - 16, a.y - 48, 32 * (a.hp / a.maxHp), 4);
    }
  }

  private drawEnemies(ctx: CanvasRenderingContext2D) {
    for (const e of this.state.enemies) {
      const frame = (Math.floor(e.anim) % 4) + 1;
      const size = e.type === "heavy" ? 80 : 58;
      ctx.save();
      if (e.hitFlash > 0) ctx.globalAlpha = 0.55;
      if (e.type === "heavy") ctx.filter = "hue-rotate(-20deg) brightness(0.85) saturate(1.2)";
      drawSprite(ctx, `/game/sprites/spider/sheet-${frame}.png`, e.x - size / 2, e.y - size / 2, size, size);
      ctx.filter = "none";
      ctx.restore();
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(e.x - 16, e.y - size / 2 - 8, 32, 4);
      ctx.fillStyle = "#e85d4c";
      ctx.fillRect(e.x - 16, e.y - size / 2 - 8, 32 * (e.hp / e.maxHp), 4);
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.state.player;
    if (p.invuln > 0 && Math.floor(this.state.time * 20) % 2 === 0) return;
    const frame = frogFrameIndex(p.dir, p.walkFrame);
    const src = playerWalkFrame(this.state.characterId, frame);
    const bob = Math.sin(this.state.time * 8) * (p.walkFrame > 0 ? 1.5 : 0);
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 22, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(212,160,23,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 22, 22, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawSprite(ctx, src, p.x - 32, p.y - 40 + bob, 64, 72);
    if (p.dashT > 0) {
      ctx.strokeStyle = "rgba(78,205,196,0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 32, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private drawTargetReticle(ctx: CanvasRenderingContext2D) {
    if (!this.state.autoTarget || this.state.targetId == null) return;
    const e = this.state.enemies.find((x) => x.id === this.state.targetId);
    if (!e) return;
    const t = this.state.time;
    ctx.strokeStyle = `rgba(212,160,23,${0.55 + Math.sin(t * 8) * 0.25})`;
    ctx.lineWidth = 2;
    const r = e.r + 10 + Math.sin(t * 6) * 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
    ctx.stroke();
    for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
      ctx.beginPath();
      ctx.moveTo(e.x + Math.cos(a) * (r - 6), e.y + Math.sin(a) * (r - 6));
      ctx.lineTo(e.x + Math.cos(a) * (r + 6), e.y + Math.sin(a) * (r + 6));
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(212,160,23,0.9)";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("LOCK", e.x, e.y - r - 8);
  }

  private drawBullets(ctx: CanvasRenderingContext2D) {
    for (const b of this.state.bullets) {
      const ang = Math.atan2(b.vy, b.vx);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(ang);
      if (b.kind === "hotdog") {
        drawSprite(
          ctx,
          `/game/sprites/hotdog/projectile-${(Math.floor(this.state.time * 12) % 4) + 1}.png`,
          -22, -12, 44, 24,
        );
      } else if (b.kind === "bolt") {
        ctx.fillStyle = "#4ecdc4";
        ctx.fillRect(-10, -2, 20, 4);
        ctx.fillStyle = "#a0fff5";
        ctx.fillRect(6, -3, 8, 6);
      } else {
        ctx.fillStyle = "#33ff66";
        ctx.shadowColor = "#33ff66";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    for (const p of this.state.particles) {
      ctx.globalAlpha = clamp(p.life * 2, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  private drawFloats(ctx: CanvasRenderingContext2D) {
    for (const f of this.state.floats) {
      ctx.globalAlpha = clamp(f.life * 1.5, 0, 1);
      ctx.fillStyle = f.color;
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  private drawOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, title: string, sub: string) {
    ctx.fillStyle = "rgba(8,6,4,0.72)";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#f0e6d2";
    ctx.font = "bold 32px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(title, w / 2, h / 2 - 10);
    ctx.fillStyle = "#d4a017";
    ctx.font = "16px sans-serif";
    ctx.fillText(sub, w / 2, h / 2 + 28);
  }

  save() {
    try {
      const payload = {
        characterId: this.state.characterId,
        player: this.state.player,
        inventory: this.state.inventory,
        equippedWeapon: this.state.equippedWeapon,
        kills: this.state.kills,
        wave: this.state.wave,
        quest: this.state.quest,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      this.toast("Game saved");
    } catch {
      this.toast("Save failed");
    }
  }
}
