export type SpecialStat = "STR" | "PER" | "END" | "CHA" | "INT" | "AGI" | "LCK";

export type ItemId =
  | "blaster"
  | "cutlass"
  | "hotdog_launcher"
  | "ginger_ale"
  | "flip_phone"
  | "gold_chain"
  | "sandbag"
  | "stimpack"
  | "scrap"
  | "quantum_chip"
  | "crossbow"
  | "ration";

export type ItemDef = {
  id: ItemId;
  name: string;
  desc: string;
  type: "weapon" | "consumable" | "junk" | "quest" | "armor";
  value: number;
  weight: number;
  stackable: boolean;
  heal?: number;
  damage?: number;
  fireRate?: number;
  range?: number;
  icon: string;
};

export const ITEMS: Record<ItemId, ItemDef> = {
  blaster: {
    id: "blaster",
    name: "Blaster Pistol Q-7",
    desc: "Standard-issue quantum blaster. Reliable green plasma.",
    type: "weapon",
    value: 120,
    weight: 2,
    stackable: false,
    damage: 14,
    fireRate: 0.22,
    range: 420,
    icon: "⚡",
  },
  cutlass: {
    id: "cutlass",
    name: "Cutlass Q-7",
    desc: "A frog pirate's best friend. Close-range slash.",
    type: "weapon",
    value: 80,
    weight: 3,
    stackable: false,
    damage: 22,
    fireRate: 0.45,
    range: 70,
    icon: "🗡",
  },
  hotdog_launcher: {
    id: "hotdog_launcher",
    name: "Hot-Dog Laser",
    desc: "Mustard-charged projectile. Peak wasteland tech.",
    type: "weapon",
    value: 200,
    weight: 4,
    stackable: false,
    damage: 18,
    fireRate: 0.18,
    range: 500,
    icon: "🌭",
  },
  ginger_ale: {
    id: "ginger_ale",
    name: "Ginger Ale",
    desc: "Ice-cold wasteland nectar. Restores HP & morale.",
    type: "consumable",
    value: 25,
    weight: 0.5,
    stackable: true,
    heal: 35,
    icon: "🥤",
  },
  flip_phone: {
    id: "flip_phone",
    name: "Purple Flip Phone",
    desc: "Pre-war communicator. Still gets one bar.",
    type: "junk",
    value: 40,
    weight: 0.3,
    stackable: true,
    icon: "📱",
  },
  gold_chain: {
    id: "gold_chain",
    name: "Gold Chain",
    desc: "Heavy flex. CHA + style points.",
    type: "junk",
    value: 60,
    weight: 0.4,
    stackable: true,
    icon: "⛓",
  },
  sandbag: {
    id: "sandbag",
    name: "Sandbag",
    desc: "Fortification kit. Looks cool near foxholes.",
    type: "junk",
    value: 10,
    weight: 5,
    stackable: true,
    icon: "🛡",
  },
  stimpack: {
    id: "stimpack",
    name: "Stimpack",
    desc: "Battlefield inject. Fast heal.",
    type: "consumable",
    value: 45,
    weight: 0.2,
    stackable: true,
    heal: 50,
    icon: "💉",
  },
  scrap: {
    id: "scrap",
    name: "Mech Scrap",
    desc: "Salvaged spider-bot plating.",
    type: "junk",
    value: 8,
    weight: 1,
    stackable: true,
    icon: "🔩",
  },
  quantum_chip: {
    id: "quantum_chip",
    name: "Quantum Chip",
    desc: "Quest item. Powers the canyon relay.",
    type: "quest",
    value: 0,
    weight: 0.1,
    stackable: false,
    icon: "💎",
  },
  crossbow: {
    id: "crossbow",
    name: "Pulse Crossbow",
    desc: "Hedgehog-issue silent bolts.",
    type: "weapon",
    value: 150,
    weight: 3.5,
    stackable: false,
    damage: 20,
    fireRate: 0.55,
    range: 480,
    icon: "🏹",
  },
  ration: {
    id: "ration",
    name: "Canned Ration",
    desc: "Pre-war mystery meat. Still edible.",
    type: "consumable",
    value: 12,
    weight: 0.4,
    stackable: true,
    heal: 20,
    icon: "🥫",
  },
};

export type CharacterId = "germanic_fren" | "pirate_frog" | "chihuahua" | "hedgehog";

export type CharacterDef = {
  id: CharacterId;
  name: string;
  role: string;
  className: string;
  blurb: string;
  specialty: string;
  baseHp: number;
  speed: number;
  special: Record<SpecialStat, number>;
  weapon: ItemId;
  portrait: string;
  spriteDir: string;
  sprite: string;
  playable: boolean;
};

export const CHARACTERS: CharacterDef[] = [
  {
    id: "germanic_fren",
    name: "Germanic Fren",
    role: "American Patriot",
    className: "Fedora Frog · Dot Connector",
    blurb: "The real Fren. Leather jacket, brown fedora, putting the 'tism in patriotism.",
    specialty: "Connect dots · Blast spiders · Stay based",
    baseHp: 120,
    speed: 165,
    special: { STR: 6, PER: 8, END: 6, CHA: 6, INT: 8, AGI: 7, LCK: 6 },
    weapon: "blaster",
    portrait: "/game/art/germanic-fren-pfp.jpg",
    spriteDir: "/game/sprites/germanic",
    sprite: "/game/sprites/germanic/sheet-transparent.png",
    playable: true,
  },
  {
    id: "pirate_frog",
    name: "Pathfinder Fren",
    role: "Quantum Scoundrel",
    className: "Frog Pirate · Traveler",
    blurb: "Explore. Learn. Quantum Leap. Cutlass ready, hoverbike fueled.",
    specialty: "Stealth · Dash · Pilot",
    baseHp: 100,
    speed: 190,
    special: { STR: 5, PER: 8, END: 5, CHA: 7, INT: 6, AGI: 9, LCK: 7 },
    weapon: "cutlass",
    portrait: "/game/sprites/pirate/sheet-transparent.png",
    spriteDir: "/game/sprites/frog",
    sprite: "/game/sprites/frog/sheet-transparent.png",
    playable: true,
  },
  {
    id: "chihuahua",
    name: "Hot-Dog Squadron",
    role: "Cavalry Unit",
    className: "Chihuahua + Pink Alien",
    blurb: "Ride-or-die doggo with mustard lasers. Absolute unit.",
    specialty: "Laser dual-wield · Morale",
    baseHp: 90,
    speed: 210,
    special: { STR: 4, PER: 6, END: 5, CHA: 9, INT: 4, AGI: 9, LCK: 8 },
    weapon: "hotdog_launcher",
    portrait: "/game/sprites/chihuahua/sheet-1.png",
    spriteDir: "/game/sprites/chihuahua",
    sprite: "/game/sprites/chihuahua/sheet-transparent.png",
    playable: true,
  },
  {
    id: "hedgehog",
    name: "Spike Scout",
    role: "Marksman",
    className: "Hedgehog Cat",
    blurb: "Quiet paws. Loud bolts. Holds the ridge with a pulse crossbow.",
    specialty: "Sniper · Scout · Ambush",
    baseHp: 95,
    speed: 175,
    special: { STR: 5, PER: 9, END: 5, CHA: 4, INT: 6, AGI: 7, LCK: 6 },
    weapon: "crossbow",
    portrait: "/game/sprites/hedgehog/sheet-transparent.png",
    spriteDir: "/game/sprites/hedgehog",
    sprite: "/game/sprites/hedgehog/sheet-transparent.png",
    playable: true,
  },
];

export type QuestId = "boot_camp" | "spider_purge" | "ginger_cache" | "relay_online";

export type QuestDef = {
  id: QuestId;
  title: string;
  stages: string[];
};

export const QUESTS: QuestDef[] = [
  {
    id: "boot_camp",
    title: "Welcome to the Canyon",
    stages: [
      "Talk to Spike Scout at the sandbag outpost.",
      "Loot a supply crate.",
      "Survive the first spider patrol.",
    ],
  },
  {
    id: "spider_purge",
    title: "Purge the Mech Spiders",
    stages: ["Eliminate 12 spider bots.", "Claim the Quantum Chip from a heavy unit."],
  },
  {
    id: "ginger_cache",
    title: "Ginger Ale Cache",
    stages: ["Find 3 Ginger Ales in the ruins.", "Return to the outpost fridge."],
  },
  {
    id: "relay_online",
    title: "Bring the Relay Online",
    stages: ["Deliver the Quantum Chip to the canyon relay.", "Hold the ridge until upload completes."],
  },
];

export const WORLD = {
  width: 4000,
  height: 3000,
  tile: 28,
};

export const LORE_LINES = [
  "War never changes… but the hot dogs do.",
  "Beep boop. Germanic Fren online.",
  "He's hackin' n' whackin' n' smackin'.",
  "Explore. Learn. Quantum Leap.",
  "Spider mechs hate this one simple mustard trick.",
  "Pip-Pad firmware v6.66 — ale not included.",
];

/** Walk-frame path for a playable character (4-dir frog sheet style). */
export function playerWalkFrame(characterId: CharacterId | null, frameIndex: number): string {
  const def = CHARACTERS.find((c) => c.id === characterId);
  if (characterId === "germanic_fren" || def?.id === "germanic_fren") {
    return `/game/sprites/germanic/player_sheet-${frameIndex}.png`;
  }
  if (characterId === "pirate_frog") {
    return `/game/sprites/frog/player_sheet-${frameIndex}.png`;
  }
  return `/game/sprites/frog/player_sheet-${frameIndex}.png`;
}
