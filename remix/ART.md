# Broke Astro Miner Simulator art

The pictures in `art/` are top-down sprites rendered (three.js, orthographic camera, supersampled) from free community
models on Meshy. Every model below is marked **CC0 1.0** on its page (checked 2026-12-14). No model was generated, no credits
were spent, and no raw model is in the repo. CC0 asks for no credit; it is given anyway.

| Sprite | Model | Page | Author | Licence |
|---|---|---|---|---|
| `cinder` | Rustbucket hull (`3d/cinder.glb`, and the sprite rendered from it) | Tripo Studio, asset ship-rustbucket | generated on the owner's account, 2026-12-22 | owner's Tripo output |
| `kite` | Skimmer hull (`3d/kite.glb`) | Tripo Studio, asset ship-skimmer | generated on the owner's account, 2026-12-22 | owner's Tripo output |
| `maul` | Bruiser hull (`3d/maul.glb`) | Tripo Studio, asset ship-bruiser | generated on the owner's account, 2026-12-22 | owner's Tripo output |
| `heron` | Gunfan hull (`3d/heron.glb`) | Tripo Studio, asset ship-gunfan | generated on the owner's account, 2026-12-22 | owner's Tripo output |
| `bastion` | Tin fortress hull (`3d/bastion.glb`) | Tripo Studio, asset ship-tinfortress | generated on the owner's account, 2026-12-22 | owner's Tripo output |
| `mole` | Digger hull (our own blocks, `ship3d.js`) | made here, no outside model | drawn from the block model, 2026-12-30 | ours |
| `needle` | Long Shot hull (our own blocks, `ship3d.js`) | made here, no outside model | drawn from the block model, 2026-12-30 | ours |
| `blunder` | Blunderbus hull (our own blocks, `ship3d.js`) | made here, no outside model | drawn from the block model, 2026-12-30 | ours |
| `hornet` | Hornet hull (our own blocks, `ship3d.js`) | made here, no outside model | drawn from the block model, 2026-12-30 | ours |
| `disco` | Disco Ball hull (our own blocks, `ship3d.js`) | made here, no outside model | drawn from the block model, 2026-12-30 | ours |
| `rail` | Gold Toothpick hull (our own blocks, `ship3d.js`) | made here, no outside model | drawn from the block model, 2026-12-30 | ours |
| `crab` | Money Grabber hull (our own blocks, `ship3d.js`) | made here, no outside model | drawn from the block model, 2026-12-30 | ours |
| `drone` | Guard drone v2 (`3d/guard.glb`, and the sprite rendered from it) | Tripo Studio, asset guard-drone-v2 | generated on the owner's account, 2026-12-22 | owner's Tripo output |
| `3d/drone.glb`, the gunner's cannon | Sci-Fi White Pulse Cannon | https://www.meshy.ai/posts/sci-fi-white-pulse-cannon-01a1fb92-433c-771a-a2d9-150327e75a86 | holominnow823 | CC0 1.0 |
| `station` | Colony station v2 (`3d/station.glb`, and the sprite rendered from it) | Tripo Studio, asset colony-station-v2 | generated on the owner's account, 2026-12-22 | owner's Tripo output |
| `rock0` | Grooved Riven Asteroid | https://www.meshy.ai/posts/grooved-riven-asteroid-01a2598f-3ba3-7351-a1de-a30945f012f2 | SonicGlade | CC0 1.0 |
| `rock1` | Cratered Rocky Asteroid | https://www.meshy.ai/posts/cratered-rocky-asteroid-01a24f95-6ef0-74b7-908a-e6081889e8c8 | WiredInlet | CC0 1.0 |
| `rock2` | Rugged Grey Cratered Asteroid | https://www.meshy.ai/posts/rugged-grey-cratered-asteroid-01a1fc2a-cc99-77a8-a9e7-69ac1abda951 | foggycobble | CC0 1.0 |
| `gem` | crystal cluster | https://www.meshy.ai/posts/crystal-cluster-01a128f5-7c3b-748c-be55-382df231d47b | Wraith100 | CC0 1.0 |
| `world0` `world6` | Alternative planet (`world6` hue-turned) | https://www.meshy.ai/posts/alternative-planet-01a1f07a-862a-7299-b895-88be8c0403d5 | fsdgsdfgs23 | CC0 1.0 |
| `world1` | a planet for my game | https://www.meshy.ai/posts/a-planet-for-my-game-01a172b1-270d-770f-b337-e710e3429f04 | driftycrewmedia | CC0 1.0 |
| `world2` `world5` | planet venus stylised (`world5` hue-turned) | https://www.meshy.ai/posts/019e3d31-39d7-7a32-acba-b6deef589ba2 | slipperyfish223 | CC0 1.0 |
| `world3` | planet venus stylised | https://www.meshy.ai/posts/019e3d30-d408-766e-b919-e60e20fc2099 | slipperyfish223 | CC0 1.0 |
| `world4` | Rocky Desert Planet | https://www.meshy.ai/posts/rocky-desert-planet-01a275e6-1693-7502-afcb-806f89291489 | jessedfh | CC0 1.0 |

Bolts, the ships' colour rims, engine flare, hazes and the backdrop are painted by `art.js` itself.
Two sets: `art/pc/` (2.4 sprite pixels per world unit) and `art/phone/` (1.3).

## How index.html calls art.js

```js
import * as art from './art.js';
art.load().catch(console.error);   // picks phone (coarse pointer) or pc; art.load('pc') forces one
```

Every call takes screen place `{x, y}` in the current canvas units (what `at(o)` returns) and returns `false` until the
pictures are there, so the old shape stays as the fallback. `t` is `w.t` (seconds).

| Where in `draw()` | Call |
|---|---|
| right after the background `fillRect`, before the stars or after them | `art.drawBackdrop(g, cam, vw, vh)` |
| each rock | `if (!art.drawRock(g, o, w.t, {x, y})) poly(...)` (also shows that it was struck) |
| each gem | `if (!art.drawGem(g, q, w.t, {x, y})) ...` (also blinks a fading gem) |
| each shot | `art.drawShot(g, b, w.t, {x, y, colour})` (always draws; `colour` is any CSS colour) |
| each guard ship | `if (!art.drawDrone(g, d, w.t, {x, y, colour: colour(d.by)})) poly(...)` |
| each captain's ship | `if (!art.drawShip(g, s, w.t, {x, y, colour: colour(s.id)})) poly(...)` |
| in `drawWorld(p)` | `if (!art.drawWorld(g, p, w.t, {x, y})) { ...old gradient circle... }`; rings, name and notes stay, drawn after |

Three numbers should grow with the new hulls, which are longer than the old outlines:

- off-screen test for ships: `seen(x, y, 60)` (was 40); guard ships 30 (was 20); gems 12 (was 8)
- name and hull bar above another ship: `y - m.radius * 1.7 - 10` and `y - m.radius * 1.7 - 7`
- shield ring: `m.radius * 1.75 + 4` (was `m.radius + 9`)

For `?online=1`, `server.mjs` serves only the files it lists: it needs `/art.js` (`text/javascript`) and
`/art/{pc,phone}/<name>.webp` (`image/webp`); `art.FILES` lists the names.

## Checks

`node checks/art-files.mjs` (both sets complete, under 4 MB, every sprite traced to a CC0 page)
`node checks/art-draw.mjs` (sizes by class, rock frames, steady looks, fallback)

## Camera B (the 3D view)

`view3d.js` draws the same match through a low camera behind the ship, with three.js r182 (MIT, `3d/lib/`, its LICENSE beside it).
`3d/*.glb` are web-sized copies of the same CC0 Meshy models the sprites above were rendered from (ships `cinder` `kite` `maul`
`heron` `bastion`, `drone`, `rock0` `rock1` `rock2`): decimated and re-baked in Blender, WebP textures, about 7 MB in all, and
fetched only when camera B, the intro or the gun needs them. `3d/sky-*.webp` are the nebula and galaxy pictures already in this
repo (`../assets/gen/`, made by `../assets/gen_art.py`), at 768 px.


## Dark restyle (12-22)
The five hulls, the guard drone and the station are Tripo models (dark painterly, original designs). `tools/render-sprites.mjs` + `tools/shrink-sprites.py` re-render the top-down sprites (nose up) from `3d/*.glb`. Title and menu backdrops (`art/plates/`), the tiling sky (`art/backdrop.webp`) and the 3D sky billboards (`3d/sky-*.webp`) were painted locally with SDXL base 1.0 + SDXL-Lightning (see `art/SOURCES.txt`). Fonts: Cinzel and Chakra Petch (OFL, `fonts/`). Rocks, gem and planets are still the CC0 models above until new ones arrive.

## 3D view, 12-23 (look floor)
In the 3D camera nothing is a Tripo picture any more except the guard drone and the rocks: the five hulls are built from cubes (`ship3d.js`, on `voxel.js`, copied from the kit session's `kit/voxel.js`, commit 4d6a4577), the planets are built in code (`planet3d.js`: smooth ball, soft colours, craters, clouds or lava rivers, trees, huts, crystals, rocks, mushrooms), the sky is the repo's nebula pictures turned to blue-violet plus soft colour clouds, and each rock carries glowing gems (view3d.js). Nothing here is a downloaded asset.
