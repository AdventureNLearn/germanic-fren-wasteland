const cache = new Map<string, HTMLImageElement>();
const loading = new Map<string, Promise<HTMLImageElement>>();

export function loadImage(src: string): Promise<HTMLImageElement> {
  const hit = cache.get(src);
  if (hit?.complete && hit.naturalWidth > 0) return Promise.resolve(hit);

  const pending = loading.get(src);
  if (pending) return pending;

  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      cache.set(src, img);
      loading.delete(src);
      resolve(img);
    };
    img.onerror = () => {
      loading.delete(src);
      reject(new Error(`Failed to load ${src}`));
    };
    img.src = src;
  });
  loading.set(src, p);
  return p;
}

export function getImage(src: string): HTMLImageElement | null {
  const img = cache.get(src);
  return img?.complete && img.naturalWidth > 0 ? img : null;
}

export async function preloadAll(): Promise<void> {
  const paths = [
    "/game/art/hero-power-armor.jpg",
    "/game/sprites/germanic/sheet-transparent.png",
    "/game/sprites/germanic/portrait.png",
    "/game/art/germanic-fren-pfp.jpg",
    "/game/sprites/frog/sheet-transparent.png",
    "/game/sprites/spider/sheet-transparent.png",
    "/game/sprites/chihuahua/sheet-transparent.png",
    "/game/sprites/hotdog/sheet-transparent.png",
    "/game/sprites/pirate/sheet-transparent.png",
    "/game/sprites/hedgehog/sheet-transparent.png",
    "/game/art/battle-scene.jpg",
    "/game/art/gamer-frog.jpg",
    "/game/art/character-card.png",
    ...Array.from({ length: 16 }, (_, i) => `/game/sprites/germanic/player_sheet-${i + 1}.png`),
    ...Array.from({ length: 16 }, (_, i) => `/game/sprites/frog/player_sheet-${i + 1}.png`),
    ...Array.from({ length: 4 }, (_, i) => `/game/sprites/spider/sheet-${i + 1}.png`),
    ...Array.from({ length: 4 }, (_, i) => `/game/sprites/chihuahua/sheet-${i + 1}.png`),
    ...Array.from({ length: 4 }, (_, i) => `/game/sprites/hotdog/projectile-${i + 1}.png`),
  ];
  await Promise.all(
    paths.map((p) =>
      loadImage(p).catch(() => {
        /* optional frames may fail — ignore */
      }),
    ),
  );
}
