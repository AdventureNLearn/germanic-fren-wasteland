import { useEffect, useRef, useState } from "react";
import {
  ChevronRight,
  Crosshair,
  Heart,
  Map as MapIcon,
  Package,
  RotateCcw,
  Skull,
  Smartphone,
  Trophy,
  Zap,
} from "lucide-react";
import { GameEngine, WORLD_W, WORLD_H } from "@/game/engine";
import { CHARACTERS, ITEMS, QUESTS, type CharacterId } from "@/game/data";

const TAGLINE =
  "Fallout-style canyon RPG starring @GermanicFren. Power armor optional. Brains optional. Vibes mandatory.";

const AimIcon = Crosshair;

export function GameApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [tick, setTick] = useState(0);
  const [mounted, setMounted] = useState(false);
  const moveStickRef = useRef<{ id: number | null; cx: number; cy: number }>({
    id: null,
    cx: 0,
    cy: 0,
  });
  const aimStickRef = useRef<{ id: number | null; cx: number; cy: number }>({
    id: null,
    cx: 0,
    cy: 0,
  });

  useEffect(() => {
    setMounted(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GameEngine();
    engineRef.current = engine;
    engine.onChange = () => setTick((t) => t + 1);
    void engine.init(canvas);
    const onResize = () => engine.resize();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const s = engineRef.current?.state;
  const screen = s?.screen ?? "title";

  const start = (id: CharacterId) => {
    engineRef.current?.startGame(id);
    setTick((t) => t + 1);
  };

  const bindStick = (which: "move" | "aim", e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const ref = which === "move" ? moveStickRef : aimStickRef;
    ref.current = {
      id: e.pointerId,
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
    };
    moveStick(which, e);
  };

  const moveStick = (which: "move" | "aim", e: React.PointerEvent) => {
    const ref = which === "move" ? moveStickRef : aimStickRef;
    if (ref.current.id !== e.pointerId && ref.current.id !== null) return;
    const dx = e.clientX - ref.current.cx;
    const dy = e.clientY - ref.current.cy;
    const len = Math.hypot(dx, dy) || 1;
    const max = 48;
    const scale = Math.min(1, len / max);
    const nx = dx / len;
    const ny = dy / len;
    if (which === "move") engineRef.current?.setTouchMove(nx * scale, ny * scale, true);
    else engineRef.current?.setTouchAim(nx * scale, ny * scale, true);
  };

  const endStick = (which: "move" | "aim", e: React.PointerEvent) => {
    const ref = which === "move" ? moveStickRef : aimStickRef;
    if (ref.current.id !== e.pointerId && ref.current.id !== null) return;
    ref.current.id = null;
    if (which === "move") engineRef.current?.setTouchMove(0, 0, false);
    else engineRef.current?.setTouchAim(0, 0, false);
  };

  void tick;
  const charDef = s?.characterId
    ? CHARACTERS.find((c) => c.id === s.characterId)
    : undefined;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-bg text-fg">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-none"
        style={{ touchAction: "none" }}
      />

      {screen === "title" && (
        <div className="absolute inset-0 z-20 flex flex-col overflow-hidden bg-bg pt-[var(--grok-banner-h,0px)]">
          {/* Full-bleed power-armor hero */}
          <div className="absolute inset-0 z-0">
            {mounted ? (
              <img
                src="/game/art/hero-power-armor.jpg"
                alt="Germanic Fren in Vault-Tec power armor"
                className="h-full w-full object-cover object-[50%_18%]"
                draggable={false}
              />
            ) : (
              <div className="h-full w-full bg-bg" />
            )}
            {/* Readability scrims — keep face visible, darken edges for type */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,transparent_0%,rgba(8,6,4,0.15)_45%,rgba(8,6,4,0.75)_100%)]" />
            <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-bg/80 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-t from-bg via-bg/90 to-transparent" />
          </div>

          <div className="relative z-10 mx-auto flex h-full w-full max-w-3xl flex-col items-center justify-end px-4 pb-5 text-center sm:pb-8">
            <p className="mb-1.5 font-mono text-[10px] tracking-[0.35em] text-primary uppercase sm:mb-2 sm:text-xs">
              Beep Boop · Vault-Tec Approved
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-fg drop-shadow-[0_2px_16px_rgba(0,0,0,0.9)] sm:text-5xl md:text-6xl">
              Germanic Fren
            </h1>
            <p className="mt-0.5 font-display text-lg text-primary sm:text-2xl">Wasteland</p>
            <p className="mt-2 max-w-md text-xs text-fg/90 leading-relaxed drop-shadow-md sm:mt-3 sm:text-sm">
              {TAGLINE}
            </p>

            <div className="pip-panel mt-3 w-full max-w-lg rounded-lg px-3 py-2 sm:mt-4 sm:px-4 sm:py-2.5">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-pip-dim/60 sm:h-10 sm:w-10">
                  <span className="text-base sm:text-lg" aria-hidden>
                    👍
                  </span>
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <p className="pip-text font-mono text-[10px] leading-snug tracking-wide sm:text-xs">
                    THEY CANNOT OUTSMART YOU
                    <span className="hidden sm:inline"> </span>
                    <br className="sm:hidden" />
                    IF YOU ARE NOT SMART
                  </p>
                </div>
                <div className="shrink-0 grid grid-cols-2 gap-x-2 gap-y-0.5 font-mono text-[10px] leading-tight text-pip-dim sm:text-[11px]">
                  <span>
                    INT <span className="text-pip-glow">1</span>
                  </span>
                  <span>
                    PER <span className="text-pip-glow">1</span>
                  </span>
                  <span>
                    CHA <span className="text-pip-glow">10</span>
                  </span>
                  <span>
                    LCK <span className="text-pip-glow">1</span>
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="wasteland-btn mt-4 animate-[pulse-glow_2.4s_ease-in-out_infinite] rounded-lg px-8 py-3 text-base font-semibold tracking-wide sm:mt-5 sm:py-3.5"
              onClick={() => {
                engineRef.current?.goSelect();
                setTick((t) => t + 1);
              }}
            >
              Enter the Canyon
            </button>

            <div className="mt-3 grid w-full max-w-md grid-cols-3 gap-1.5 text-left text-[10px] text-muted sm:mt-5 sm:gap-3 sm:text-[11px]">
              <Feature icon={<Crosshair className="h-3.5 w-3.5 text-accent sm:h-4 sm:w-4" />} label="Auto-target" />
              <Feature icon={<Package className="h-3.5 w-3.5 text-primary sm:h-4 sm:w-4" />} label="Pip-Pad loot" />
              <Feature icon={<Skull className="h-3.5 w-3.5 text-danger sm:h-4 sm:w-4" />} label="Mech spiders" />
            </div>
          </div>
        </div>
      )}

      {screen === "select" && (
        <div className="absolute inset-0 z-20 overflow-y-auto bg-bg/90 px-3 py-6 pt-[calc(var(--grok-banner-h,0px)+1rem)] sm:px-6">
          <div className="mx-auto max-w-5xl">
            <button
              type="button"
              className="mb-4 text-sm text-muted hover:text-fg"
              onClick={() => {
                engineRef.current?.startTitle();
                setTick((t) => t + 1);
              }}
            >
              ← Back
            </button>
            <h2 className="font-display text-2xl font-bold text-fg sm:text-3xl">
              Choose your Fren
            </h2>
            <p className="mt-1 text-sm text-muted">
              Starring @GermanicFren · roster of wasteland legends
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {CHARACTERS.filter((c) => c.playable).map((c) => {
                const isPfp = c.id === "germanic_fren";
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => start(c.id)}
                    className="group flex gap-4 rounded-xl border border-border bg-surface p-4 text-left transition hover:border-primary hover:bg-surface-2"
                  >
                    <div
                      className={`relative h-28 w-24 shrink-0 overflow-hidden bg-surface-2 ${
                        isPfp ? "rounded-full border-2 border-primary/70" : "rounded-lg"
                      }`}
                    >
                      {mounted && (
                        <img
                          src={c.portrait}
                          alt={c.name}
                          className={`h-full w-full ${isPfp ? "object-cover" : "object-contain"}`}
                          crossOrigin="anonymous"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-lg font-semibold text-fg group-hover:text-primary">
                            {c.name}
                          </h3>
                          <p className="text-xs text-accent">{c.role}</p>
                        </div>
                        <ChevronRight className="h-5 w-5 shrink-0 text-muted group-hover:text-primary" />
                      </div>
                      <p className="mt-1 text-[11px] uppercase tracking-wide text-muted">
                        {c.className}
                      </p>
                      <p className="mt-2 text-sm leading-snug text-muted">{c.blurb}</p>
                      <p className="mt-2 font-mono text-[11px] text-primary">{c.specialty}</p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {(Object.entries(c.special) as [string, number][]).map(([k, v]) => (
                          <span
                            key={k}
                            className="rounded bg-bg px-1.5 py-0.5 font-mono text-[10px] text-muted"
                          >
                            {k}:{v}
                          </span>
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {screen === "playing" && s && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-[var(--grok-banner-h,0.5rem)] z-10 flex justify-between gap-2 p-2 sm:p-3">
            <div className="pip-panel pointer-events-auto flex max-w-[min(100%,320px)] items-start gap-2.5 rounded-lg px-2.5 py-2">
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-primary/80 shadow-[0_0_12px_rgba(212,160,23,0.35)]">
                {mounted && charDef && (
                  <img
                    src={charDef.portrait}
                    alt={charDef.name}
                    className="h-full w-full object-cover"
                    crossOrigin="anonymous"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-mono text-[10px] text-primary">
                  {charDef?.name ?? "Fren"}
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <Heart className="h-3.5 w-3.5 shrink-0 text-danger" />
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/50">
                    <div
                      className="h-full rounded-full bg-danger transition-[width] duration-150"
                      style={{ width: `${(s.player.hp / s.player.maxHp) * 100}%` }}
                    />
                  </div>
                  <span className="pip-text font-mono text-[11px]">
                    {Math.ceil(s.player.hp)}/{s.player.maxHp}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 font-mono text-[10px] text-pip-dim">
                  <span>
                    LV {s.player.level} · {s.player.xp}/{s.player.xpToLevel}
                  </span>
                  <span className="text-primary">{s.player.caps}¢</span>
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] text-pip-glow">
                  <Zap className="h-3 w-3" />
                  <span className="truncate">{ITEMS[s.equippedWeapon].name}</span>
                </div>
              </div>
            </div>

            <div className="pip-panel pointer-events-auto rounded-lg px-3 py-2 text-right">
              <div className="flex items-center justify-end gap-1.5 font-mono text-[10px] text-pip-dim">
                <AimIcon
                  className={`h-3 w-3 ${s.autoTarget ? "text-primary" : "text-pip-dim"}`}
                />
                {s.autoTarget ? "AUTO FIRE" : "FREE AIM"}
              </div>
              <div className="font-mono text-[10px] text-pip-dim">WAVE {s.wave}</div>
              <div className="pip-text font-mono text-sm">{s.kills} kills</div>
              <div className="mt-1 font-mono text-[10px] text-pip-dim">
                Spiders {s.quest.spidersKilled}/12 · Ale {s.quest.gingerFound}/3
              </div>
              {s.quest.chipDelivered && (
                <div className="mt-1 font-mono text-[10px] text-accent">
                  Relay {Math.min(100, Math.floor((s.quest.relayHold / 20) * 100))}%
                </div>
              )}
            </div>
          </div>

          <div className="pointer-events-none absolute bottom-24 left-1/2 z-10 hidden w-[min(92%,420px)] -translate-x-1/2 sm:bottom-6 sm:block">
            <div className="pip-panel rounded-lg px-3 py-2 text-center">
              <p className="font-mono text-[10px] uppercase tracking-wider text-pip-dim">
                Active Ops
              </p>
              <p className="pip-text mt-0.5 text-xs">
                {!s.quest.talkedScout
                  ? "Talk to Spike Scout (E)"
                  : !s.quest.chipFound
                    ? "Hunt heavies · loot crates · avoid toxic lakes"
                    : !s.quest.chipDelivered
                      ? "Deliver Quantum Chip to ridge Relay (NE)"
                      : s.quest.relayHold < 20
                        ? "HOLD THE RELAY — stay in the zone"
                        : "Mission complete"}
              </p>
            </div>
          </div>

          {s.message && s.messageT > 0 && (
            <div className="pointer-events-none absolute left-1/2 top-[calc(var(--grok-banner-h,0px)+5.5rem)] z-20 -translate-x-1/2 rounded-md border border-border bg-surface/95 px-4 py-2 text-center text-sm text-fg shadow-lg">
              {s.message}
            </div>
          )}

          <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden font-mono text-[10px] text-muted/70 md:block">
            WASD / stick · AUTO-FIRE on lock · Hold FIRE · T toggle · Space dash · E use · I inv
          </div>

          <div className="absolute right-2 top-[calc(var(--grok-banner-h,0px)+6.5rem)] z-20 flex flex-col gap-2 sm:right-3">
            <IconBtn
              label="Auto-target"
              onClick={() => {
                if (!engineRef.current) return;
                engineRef.current.state.autoTarget = !engineRef.current.state.autoTarget;
                engineRef.current.state.message = engineRef.current.state.autoTarget
                  ? "AUTO LOCK + FIRE ON"
                  : "Free Aim — hold FIRE";
                engineRef.current.state.messageT = 2;
                setTick((t) => t + 1);
              }}
            >
              <AimIcon
                className={`h-5 w-5 ${s.autoTarget ? "text-primary" : "text-muted"}`}
              />
            </IconBtn>
            <IconBtn
              label="Inv"
              onClick={() => {
                if (!engineRef.current) return;
                engineRef.current.state.inventoryOpen = !engineRef.current.state.inventoryOpen;
                engineRef.current.state.mapOpen = false;
                setTick((t) => t + 1);
              }}
            >
              <Package className="h-5 w-5" />
            </IconBtn>
            <IconBtn
              label="Map"
              onClick={() => {
                if (!engineRef.current) return;
                engineRef.current.state.mapOpen = !engineRef.current.state.mapOpen;
                engineRef.current.state.inventoryOpen = false;
                setTick((t) => t + 1);
              }}
            >
              <MapIcon className="h-5 w-5" />
            </IconBtn>
            <IconBtn
              label="Dash"
              onClick={() => {
                engineRef.current?.tryDash();
                setTick((t) => t + 1);
              }}
            >
              <Zap className="h-5 w-5" />
            </IconBtn>
          </div>

          <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-1.5 px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 sm:p-4 md:hidden">
            {/* MOVE stick */}
            <div
              className="relative h-[7.25rem] w-[7.25rem] shrink-0 touch-none select-none rounded-full border-2 border-border/90 bg-surface/70 shadow-lg backdrop-blur-sm"
              style={{ touchAction: "none" }}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                bindStick("move", e);
              }}
              onPointerMove={(e) => {
                e.preventDefault();
                moveStick("move", e);
              }}
              onPointerUp={(e) => endStick("move", e)}
              onPointerCancel={(e) => endStick("move", e)}
            >
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-xs font-semibold tracking-wide text-muted">
                MOVE
              </span>
            </div>

            <div className="mb-1 flex flex-col items-center gap-2">
              <button
                type="button"
                className="wasteland-btn rounded-full px-4 py-2.5 text-xs font-semibold"
                onClick={() => {
                  engineRef.current?.tryInteract();
                  setTick((t) => t + 1);
                }}
              >
                USE
              </button>
              <button
                type="button"
                className="wasteland-btn rounded-full px-3 py-2 text-xs"
                onClick={() => engineRef.current?.useItem("stimpack")}
              >
                HEAL
              </button>
              {s.autoTarget && (
                <span className="rounded-full border border-primary/50 bg-primary/15 px-2 py-0.5 font-mono text-[9px] text-primary">
                  AUTO FIRE
                </span>
              )}
            </div>

            {/* FIRE — hold to shoot (auto-target aims for you; auto-fires when locked) */}
            <div
              className="relative h-[7.25rem] w-[7.25rem] shrink-0 touch-none select-none rounded-full border-2 border-primary bg-primary/25 shadow-[0_0_20px_rgba(212,160,23,0.45)] active:bg-primary/40"
              style={{ touchAction: "none" }}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                engineRef.current?.setTouchFire(true);
                // also feed stick aim so free-aim still works if auto is off
                bindStick("aim", e);
              }}
              onPointerMove={(e) => {
                e.preventDefault();
                moveStick("aim", e);
              }}
              onPointerUp={(e) => {
                engineRef.current?.setTouchFire(false);
                endStick("aim", e);
              }}
              onPointerCancel={(e) => {
                engineRef.current?.setTouchFire(false);
                endStick("aim", e);
              }}
            >
              <span className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5">
                <Crosshair className="h-7 w-7 text-primary" />
                <span className="font-mono text-xs font-bold tracking-wide text-primary">
                  FIRE
                </span>
                <span className="font-mono text-[9px] text-primary/70">HOLD</span>
              </span>
            </div>
          </div>

          {s.inventoryOpen && (
            <PipPad
              title="PIP-PAD // INVENTORY"
              onClose={() => {
                if (engineRef.current) engineRef.current.state.inventoryOpen = false;
                setTick((t) => t + 1);
              }}
            >
              <div className="grid gap-4 md:grid-cols-[1fr_200px]">
                <div>
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-pip-dim">
                    Gear ({s.inventory.length} stacks)
                  </p>
                  <ul className="max-h-[50vh] space-y-1 overflow-y-auto pr-1">
                    {s.inventory.map((slot, i) => {
                      const def = ITEMS[slot.id];
                      const equipped = s.equippedWeapon === slot.id;
                      return (
                        <li key={`${slot.id}-${i}`}>
                          <button
                            type="button"
                            className={`flex w-full items-center gap-2 rounded border px-2 py-2 text-left transition ${
                              equipped
                                ? "border-pip-glow bg-pip-dim/30"
                                : "border-pip-dim/40 hover:border-pip-glow/60"
                            }`}
                            onClick={() => {
                              if (def.type === "consumable" || def.type === "weapon") {
                                engineRef.current?.useItem(slot.id);
                              }
                              setTick((t) => t + 1);
                            }}
                          >
                            <span className="text-lg" aria-hidden>
                              {def.icon}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="pip-text truncate text-sm">
                                  {def.name}
                                  {equipped ? " ★" : ""}
                                </span>
                                <span className="font-mono text-[10px] text-pip-dim">
                                  x{slot.qty}
                                </span>
                              </div>
                              <p className="truncate text-[11px] text-pip-dim">{def.desc}</p>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <div className="space-y-3">
                  <StatBlock special={s.player.special} />
                  <div>
                    <p className="mb-1 font-mono text-[10px] uppercase text-pip-dim">Quests</p>
                    {QUESTS.map((q) => (
                      <div key={q.id} className="mb-2 border-l border-pip-dim pl-2">
                        <p className="pip-text text-xs">{q.title}</p>
                        <p className="text-[10px] text-pip-dim">{q.stages[0]}</p>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="wasteland-btn w-full rounded px-3 py-2 text-xs"
                    onClick={() => engineRef.current?.save()}
                  >
                    Save Run
                  </button>
                </div>
              </div>
            </PipPad>
          )}

          {s.mapOpen && (
            <PipPad
              title="PIP-PAD // LOCAL MAP"
              onClose={() => {
                if (engineRef.current) engineRef.current.state.mapOpen = false;
                setTick((t) => t + 1);
              }}
            >
              <MiniMap engine={engineRef.current!} />
              <ul className="mt-3 grid grid-cols-2 gap-1 font-mono text-[11px] text-pip-dim">
                <li>
                  <span className="text-accent">●</span> You
                </li>
                <li>
                  <span className="text-danger">●</span> Spiders
                </li>
                <li>
                  <span className="text-primary">■</span> Loot
                </li>
                <li>
                  <span className="text-info">▲</span> NPC / Relay
                </li>
                <li>
                  <span className="text-[#3a90a0]">≈</span> Rivers / lakes
                </li>
                <li>
                  <span className="text-[#88ff44]">◈</span> Toxic pools
                </li>
              </ul>
            </PipPad>
          )}

          {s.dialogue && (
            <div className="absolute inset-x-0 bottom-0 z-30 p-3 sm:p-6">
              <button
                type="button"
                className="pip-panel w-full max-w-2xl rounded-xl p-4 text-left sm:mx-auto sm:block"
                onClick={() => {
                  engineRef.current?.advanceDialogue();
                  setTick((t) => t + 1);
                }}
              >
                <p className="font-mono text-[10px] uppercase tracking-wider text-pip-dim">
                  {s.dialogue.speaker}
                </p>
                <p className="pip-text mt-2 text-sm leading-relaxed sm:text-base">
                  {s.dialogue.lines[s.dialogue.index]}
                </p>
                <p className="mt-3 text-right font-mono text-[10px] text-pip-dim">
                  Tap to continue ({s.dialogue.index + 1}/{s.dialogue.lines.length})
                </p>
              </button>
            </div>
          )}
        </>
      )}

      {(screen === "dead" || screen === "victory") && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 pt-[var(--grok-banner-h,0px)]">
          <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-surface/90 px-8 py-6 text-center shadow-2xl">
            {screen === "victory" ? (
              <Trophy className="h-10 w-10 text-primary" />
            ) : (
              <Skull className="h-10 w-10 text-danger" />
            )}
            <h2 className="font-display text-2xl font-bold">
              {screen === "victory" ? "Canyon Secured" : "You Died"}
            </h2>
            <p className="max-w-xs text-sm text-muted">
              {screen === "victory"
                ? "Relay online. Dream wasteland stable. Germanic Fren status: legend."
                : "The spider mechs win this round. Respawn and go again."}
            </p>
            {s && (
              <p className="font-mono text-xs text-primary">
                Kills {s.kills} · Wave {s.wave} · Level {s.player.level}
              </p>
            )}
            <button
              type="button"
              className="wasteland-btn mt-2 flex items-center gap-2 rounded-lg px-6 py-3 font-semibold"
              onClick={() => {
                engineRef.current?.goSelect();
                setTick((t) => t + 1);
              }}
            >
              <RotateCcw className="h-4 w-4" />
              New Run
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Feature({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-surface/70 px-2 py-2 backdrop-blur-sm">
      {icon}
      <span>{label}</span>
    </div>
  );
}

function IconBtn({
  children,
  onClick,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-surface/90 text-fg shadow-md backdrop-blur hover:border-primary hover:text-primary"
    >
      {children}
    </button>
  );
}

function PipPad({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/55 p-2 sm:items-center sm:p-6">
      <div className="pip-panel max-h-[85dvh] w-full max-w-2xl overflow-y-auto rounded-xl p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3 border-b border-pip-dim/50 pb-2">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-pip-glow" />
            <h3 className="pip-text font-mono text-sm tracking-wide">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-pip-dim px-2 py-1 font-mono text-[10px] text-pip-glow hover:bg-pip-dim/30"
          >
            CLOSE
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function StatBlock({ special }: { special: Record<string, number> }) {
  return (
    <div>
      <p className="mb-1 font-mono text-[10px] uppercase text-pip-dim">S.P.E.C.I.A.L.</p>
      <div className="grid grid-cols-4 gap-1">
        {Object.entries(special).map(([k, v]) => (
          <div key={k} className="rounded border border-pip-dim/40 px-1 py-1 text-center">
            <div className="font-mono text-[9px] text-pip-dim">{k}</div>
            <div className="pip-text font-mono text-sm">{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MiniMap({ engine }: { engine: GameEngine }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const st = engine.state;
    const world = st.world;
    const W = c.width;
    const H = c.height;
    ctx.fillStyle = "#0a160a";
    ctx.fillRect(0, 0, W, H);
    const sx = W / WORLD_W;
    const sy = H / WORLD_H;

    if (world) {
      for (const L of world.lakes) {
        ctx.fillStyle = L.toxic ? "rgba(100,200,40,0.55)" : "rgba(40,120,150,0.55)";
        ctx.beginPath();
        ctx.ellipse(L.x * sx, L.y * sy, L.rx * sx, L.ry * sy, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const rivers = world.rivers?.length
        ? world.rivers
        : [{ points: world.river, width: 40, toxic: false }];
      for (const river of rivers) {
        if (river.points.length < 2) continue;
        ctx.strokeStyle = river.toxic ? "rgba(100,180,40,0.7)" : "rgba(50,130,160,0.75)";
        ctx.lineWidth = Math.max(2, river.width * sx * 0.35);
        ctx.beginPath();
        ctx.moveTo(river.points[0]!.x * sx, river.points[0]!.y * sy);
        for (let i = 1; i < river.points.length; i++) {
          ctx.lineTo(river.points[i]!.x * sx, river.points[i]!.y * sy);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(80,70,50,0.8)";
      ctx.lineWidth = 2;
      for (const p of world.paths) {
        ctx.beginPath();
        ctx.moveTo(p.x1 * sx, p.y1 * sy);
        ctx.lineTo(p.x2 * sx, p.y2 * sy);
        ctx.stroke();
      }
      for (const g of world.glowZones) {
        ctx.fillStyle = `hsla(${g.hue},70%,50%,0.25)`;
        ctx.beginPath();
        ctx.arc(g.x * sx, g.y * sy, Math.max(2, g.r * sx * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#3a3024";
      for (const r of world.solids) {
        if (r.kind === "rock" || r.kind === "mesa" || r.kind === "ruin") {
          ctx.fillRect(r.x * sx, r.y * sy, Math.max(1, r.w * sx), Math.max(1, r.h * sy));
        }
      }
    }

    ctx.fillStyle = "#d4a017";
    for (const cr of st.crates) {
      if (!cr.opened) ctx.fillRect(cr.x * sx - 2, cr.y * sy - 2, 4, 4);
    }
    ctx.fillStyle = "#4ecdc4";
    for (const n of st.npcs) {
      ctx.beginPath();
      ctx.moveTo(n.x * sx, n.y * sy - 4);
      ctx.lineTo(n.x * sx + 3, n.y * sy + 2);
      ctx.lineTo(n.x * sx - 3, n.y * sy + 2);
      ctx.fill();
    }
    ctx.fillStyle = "#e85d4c";
    for (const e of st.enemies) {
      ctx.fillRect(e.x * sx - 1.5, e.y * sy - 1.5, 3, 3);
    }
    ctx.fillStyle = "#33ff66";
    ctx.beginPath();
    ctx.arc(st.player.x * sx, st.player.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
  });
  return (
    <canvas
      ref={canvasRef}
      width={520}
      height={360}
      className="w-full rounded border border-pip-dim"
    />
  );
}
