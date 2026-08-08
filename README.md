# Germanic Fren Wasteland

Fallout-style top-down RPG starring **Germanic Fren** and the squad — chihuahua hot-dog lasers, hedgehog scout, spider mechs, and a dense dream-wasteland of rivers, lakes, ruins, and craters.

Playable in the browser. Twin-stick movement, sticky auto-target combat, Pip-Pad inventory, companions, and mobile touch controls with hold-to-fire.

## Play

- **Desktop:** WASD move · mouse aim · click / hold to fire · `E` or inventory button for Pip-Pad
- **Mobile:** left stick move · FIRE button (auto-targets) · auto-lock when enemies are in range

## Stack

- React 19 · TypeScript · Vite · TanStack Start / Router
- Tailwind CSS v4 · Canvas 2D game engine
- Optional Better Auth (off by default for open clones)

## Quick start

```bash
npm install
npm run dev
```

Open the local URL Vite prints (default host `0.0.0.0:8080`).

```bash
npm run build      # production build
npm run typecheck  # TypeScript
```

## Auth (optional)

The game does **not** require sign-in. Federated auth only activates when you set:

```env
VITE_AUTH_ENABLED=true
BETTER_AUTH_URL=https://your-host
BETTER_AUTH_SECRET=...
GROK_AUTH_CLIENT_ID=...
GROK_AUTH_CLIENT_SECRET=...
DATABASE_URL=postgres://...
```

See [`.env.example`](./.env.example).

## Project layout

```
src/game/          # engine, world gen, sprites, character data
src/components/    # GameApp UI (title, select, HUD, Pip-Pad)
public/game/       # art + sprite sheets
```

## Credits

- Character & lore inspiration: [@GermanicFren](https://x.com/GermanicFren)
- Built with Grok

## License

MIT — see [LICENSE](./LICENSE).  
Game art includes fan-style assets and character likenesses used with community meme context; do not reuse for commercial trademarks without permission.
