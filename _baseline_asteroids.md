# Starfighter - ASTEROIDS & MINING: baseline use-case / requirements document

**Derived from source only.** Every statement below was read out of `index.html` and the sibling
`.js` modules in `D:/code/starfighter`. No requirement here was copied from `USE_CASES.md`,
`STARBLAST_USE_CASES.md`, `STARBLAST_REQ.md` or `REQUIREMENTS_SR.md`; those four files were not
opened. Where a number appears it is the literal value in `CFG` at the cited line, not an estimate.
Where behaviour is **absent**, it is recorded in section 7 with the search that proved it absent,
rather than being softened into a requirement that does not exist.

Read against: `index.html`, `guide.js`, `sbhud.js`, `sound.js`, `passenger.js`,
`brain/brain.js`, `sim_harness.js`, `scratchpad/f07_mining_replay.js`,
`scratchpad/f52_loot_replay.js`, `scratchpad/f61_radar_replay.js`, `scratchpad/perf_profile.js`.

Citations are `file:line`. All paths are relative to `D:/code/starfighter`.

### Snapshot the line numbers are anchored to

| | |
|---|---|
| `index.html` sha256 (first 16) | `af018c7530e5993e` |
| `index.html` lines | 8,051 |
| Captured | 2026-09-08 19:47 local |

**`index.html` is being rewritten while you read this.** A background watcher
(`tools/watch_upgrades.cmd` -> `tools/upgrade_pass.py`, log in `.upgrade_pass.log`) edits the file
continuously; it moved every line in this document by about +11 during the single session in which
the document was written, and the shift is **not uniform** (regions after line ~6500 moved by +66 to
+85). Line numbers below were re-resolved against the snapshot above, but they will drift again.

One belt-related feature (the `PEACEFUL SYSTEM` badge, FIELD-18 and FIELD-19) landed in
`index.html` *while* this document was being written and is captured here; anything committed after
the snapshot above is not.

**To re-anchor:** every requirement names the function or `CFG` key it came from, so
`grep -n "function spawnAsteroid" index.html` (or the key name) finds it regardless of drift.
Section 9 is an index of the load-bearing symbols and where they sit in this snapshot; re-running
those greps is the cheapest way to re-date the whole document.

---

## 1. What the subsystem is

The asteroid/mining loop is the game's declared **primary loop**. The first-flight card states it in
one sentence: *"Shoot a rock. It splits and spills gems - collect them and the bar fills, and a full
bar buys an upgrade. That loop is the whole game; everything else is optional."*
(`index.html:3472-3473`). The onboarding checklist in `guide.js:22-24` enumerates the same three
steps (`collect` -> `bank` -> `upgrade`), and `sbhud.js:22` repeats it as the HUD hint.

The subsystem spans nine cooperating parts:

| Part | Primary code |
|---|---|
| Rock entity + spawn | `index.html:1315-1331` |
| The Ceres Belt (peaceful field) | `index.html:1680-1687`, `6806`, `6812-6814` |
| Spatial hash (broad phase) | `index.html:1332-1355` |
| GPU instancing + distance LOD | `index.html:1356-1384`, `2853-2869` |
| Damage, destruction, splitting | `index.html:2871-2873`, `3006-3014` |
| Gems (drop, drift, magnet, pickup) | `index.html:1385-1392`, `2878-2899` |
| Gem bar / stat / tier-up progression | `index.html:2267-2356` |
| Mining drones ("bots") + seams | `index.html:905-1015` |
| AI / NPC mining behaviour | `index.html:2450-2456`, `2519`, `2581`, `2637-2654` |

---

## 2. Entity model (as actually stored)

### 2.1 Asteroid (a "rock")
A plain object pushed onto the module-global `asteroids` array (`index.html:1265`). Constructed only
by `spawnAsteroid(pos, scale, vel)` (`index.html:1315-1321`). Fields:

| Field | Type | Meaning | Set at |
|---|---|---|---|
| `pos` | `Vector3` | world position (clone of the argument) | spawn |
| `vel` | `Vector3` | drift velocity | spawn (or supplied) |
| `scale` | number | world radius, and the single driver of hp / value / score | spawn |
| `hp` | number | `scale * CFG.AST_HP_PER_SCALE` | spawn |
| `level` | number | `max(1, round(scale/2))` - the score paid to the killer | spawn |
| `spin` | `Vector3` | per-axis Euler rate, magnitude `U(0.2, 0.9)` | spawn |
| `rx, ry, rz` | number | current Euler tumble, seeded `U(0, 2pi)` | spawn |
| `light` | bool | 50/50 shade flag, chooses the instance pool | spawn |
| `pool`, `slot` | int | GPU instance address, or `null` when unallocated | spawn / free |
| `gone` | bool | set the instant it is destroyed; stale hash refs skip it | `destroyAsteroid` |
| `seam` | 0..1 | drone-cut seam fraction; multiplies gun damage | `miningBotsTick` |
| `seamLine` | `THREE.Line` | the drawn crack, or absent | `seamMark` |

A rock has **no** id, no owner, no team, no name, no hp-max, and no age.

### 2.2 Gem
Pushed onto the global `gems` array by `spawnGem(pos, scale)` (`index.html:1385-1392`). Carries
`{pos, vel, credits, mesh, age, phase}` plus optional `perm`, `taken`, `artifact`, `micromodule`,
`cores`, `mass`, `itemRoll`. Rock-dropped gems are always the plain credit kind. The same array also
carries artifact pods, micro-module pods, core salvage and death stashes, so every consumer must
discriminate.

### 2.3 Mining drone ("bot")
`{m, pos, vel, state, target, laser, glow, blip, k}` in `miningBots` (`index.html:939-946`). `state`
is one of `idle` / `fetch` / `mine`.

---

## 3. Use cases

### UC-1 - Player mines a rock by shooting it
**Actor:** player. **Trigger:** player holds fire with a rock ahead.
1. Player aims by nose; the forward gun fires down the boresight because rocks never produce a
   fire-control lead box (`index.html:7075-7087`, `3049-3054`).
2. Each bolt is tested against the rock field through the spatial hash (`index.html:2871-2873`).
3. On hit, the rock loses `BULLET_DMG x weapon-level x damage-stat x (1 + 3.0 x seam)` hull, the bolt
   is consumed and a spark burst plays.
4. At `hp <= 0` the rock is destroyed: score to the shooter, one gem, an explosion, and 3 to 5
   children if it was big enough.
5. The player flies through the gems; each adds credits, heals, and fills the gem bar.

**Alternate:** a drone finishes the rock first (UC-4). **Alternate:** a drone had already seamed it,
so step 3 does up to 4x damage.

### UC-2 - Field keeps itself stocked
**Actor:** simulation. Every frame, while `asteroids.length < AST_KEEP`, a new rock is spawned at a
shell position (`index.html:2874`). 75% of those land in the Ceres Belt disc.

### UC-3 - Player starts inside the belt
**Actor:** boot / generation reset. `CFG.START_IN_BELT` places the player at `beltStartPos()` inside
the Ceres Belt disc at first boot (`index.html:6814`) and again after a galaxy reset
(`index.html:6989`), so the mining loop is available at t=0 with no travel.

### UC-4 - Drones mine alongside the player
**Actor:** the two mining bots. Idle drones sit on the wing. When a plain gem is within `BOT_GEM_R`
they launch and fetch it; otherwise they pick the nearest rock inside `BOT_MINE_R` that the chase
camera actually frames, hold off at `BOT_STANDOFF`, and cut. Cutting both fills a `seam` (which
multiplies the player's gun damage) and eats `BOT_DPS` hull per second, so a drone can finish a rock
by itself (`index.html:955-1008`).

### UC-5 - Gems convert into permanent power
**Actor:** player. Collected credits fill the gem bar at `GEM_BAR_RATE`. Each full bar banks one
upgrade point. Keys 1-8 (or `spendStat`) put a point into one of eight stats. All eight maxed plus
one point banked arms a hull tier-up, taken anywhere in space (`index.html:2323-2356`).

### UC-6 - AI pilot chooses to mine
**Actor:** any non-player ship. `MINE` is one of three scored hypothesis rays (`HUNT`, `COLLECT`,
`MINE`). The chosen ray decides the ship's mode; in `MINE` the ship steers to the rock and fires when
aligned inside `ALIGN_FIRE` (`index.html:2450-2456`, `2637-2654`).

### UC-7 - Player orders the squadron to mine
**Actor:** player, via the terminal or plain English. `mine` / `mining` / `rock(s)` / `asteroid(s)`
map to the `mine` command (`index.html:3188`), which puts commanded ships in `MINE` mode with a
widened search radius (`SENSE_R x CMD_MINE_MUL`) (`index.html:2519`). `mine` typed bare sets the
player's own autopilot objective (`index.html:5181`).

### UC-8 - Player rams a rock
**Actor:** player or any ship. A ship whose centre comes within `SHIP_R + scale` of a rock takes
`AST_DMG`, is kicked away along the contact normal, and gets `IFRAME` seconds of collision immunity
(`index.html:2875-2876`).

### UC-9 - The field is drawn cheaply
**Actor:** renderer. Thousands of rocks render from a single `InstancedMesh` pool; a rock's instance
matrix is rewritten on a distance-derived stride so far rocks cost less, while physics stays
per-frame for every rock (`index.html:2853-2869`).

### UC-10 - The narrator explains the mining
**Actor:** the Passenger / the brain. `miningStats.snapshot` is published to `HOST.mining` each frame
and read back as English by `passenger.js:344-358` and `brain/brain.js:143-152`.

---

## 4. Requirements

Legend: **[M]** mandatory behaviour asserted by code, **[C]** configurable (a `CFG` key exists),
**[P]** performance/quality constraint the code explicitly encodes.

### 4.1 Field composition and spawning - `FIELD`

| ID | Requirement | Source |
|---|---|---|
| FIELD-01 | **[M]** A single flat global array `asteroids` holds every rock in the galaxy. There is no per-system rock list. | `index.html:1265` |
| FIELD-02 | **[M]** Rocks may only be created through `spawnAsteroid(pos, scale, vel)`. | `index.html:1315` |
| FIELD-03 | **[C]** The field is seeded at boot with `AST_KEEP` (3200) rocks, spawned **after** `buildRockPools()` so every rock receives an instance slot. | `index.html:7034-7035` |
| FIELD-04 | **[M]** The spatial hash is primed immediately after the seed spawn, so frame 1 AI sensing and collision already see the whole field. | `index.html:7036` |
| FIELD-05 | **[M]** `makeMiningBelt()` must run **before** the seed spawn loop so the belt gets its share of rocks. | `index.html:6806` (comment states the ordering constraint) |
| FIELD-06 | **[C]** `spawnAtShell()` places `MINE_BELT_FRAC` (0.75) of new rocks inside the Ceres Belt. | `index.html:1324` |
| FIELD-07 | **[C]** Belt rocks are placed on a **disc**, not a sphere: angle `U(0,2pi)`, radius `SYSTEM_R x U(MINE_BELT_RIN, MINE_BELT_ROUT)` = 34.8..377 units, `y = U(-1,1) x MINE_BELT_THICK` (+/-46). | `index.html:1325-1326` |
| FIELD-08 | **[M]** Non-belt rocks spawn only in **non-peaceful** systems, at radius `SYSTEM_R x U(0.35, 0.98)`, elevation `U(-0.5, 0.5)` rad with `y` compressed by 0.6. | `index.html:1328-1331` |
| FIELD-09 | **[M]** If no non-peaceful system exists the spawner falls back to any system, and to the origin if there are no systems at all. It never throws. | `index.html:1328` |
| FIELD-10 | **[C]** Every spawned rock's scale is `U(AST_SCALE_MIN, AST_SCALE_MAX)` = `U(2.4, 7.0)`. | `index.html:1327`, `1331` |
| FIELD-11 | **[C]** Belt rocks drift at speed `U(1, AST_DRIFT)`; non-belt rocks at `U(2, AST_DRIFT)`. Direction is uniform on the sphere. | `index.html:1327`, `1331` |
| FIELD-12 | **[M]** The Ceres Belt is chosen deterministically: the first system that is not index 0 (home), not the science hub (`floor(len/2)`), and not `lawless`. It is renamed `Ceres Belt` and flagged `peaceful` + `mining`. | `index.html:1680-1684` |
| FIELD-13 | **[M]** The belt is labelled in world space with a sprite reading `CERES BELT - mining haven (no combat)` above the system centre, plus a top-down beacon blip. | `index.html:1685-1686` |
| FIELD-14 | **[M]** Pirates never spawn in a peaceful system, and a pirate breaks off pursuit the moment its prey enters one (`inPeaceful` guard). The belt is therefore a combat-free mining haven. | `index.html:1348`, `2042`, `2591`, `6610` |
| FIELD-15 | **[C]** `START_IN_BELT` places the player inside the belt disc at first boot, at radius `SYSTEM_R x U(0.30, 0.65)` and `y = U(-0.25,0.25) x MINE_BELT_THICK`, with zero velocity. | `index.html:6812-6814` |
| FIELD-16 | **[M]** A galaxy/generation reset re-places the player at `beltStartPos()`, falling back to Ranger Command only if there is no belt. | `index.html:6989` |
| FIELD-17 | **[M]** Galaxy generation runs under a seeded `Math.random` (`withSeed`), so the belt's identity and position are stable across reloads; the seeding is restored in a `finally`. | `index.html:6799-6807` |
| FIELD-18 | **[M]** A screen badge reads `PEACEFUL SYSTEM - nothing will attack you here - leave the belt for a fight` whenever the player is inside a peaceful system. It is driven from the frame loop by a **live** `inPeaceful(player.pos)` test, deliberately not by trying to catch a boundary-crossing event. | `index.html:7273-7293` |
| FIELD-19 | **[M]** Dismissing that badge is per-visit, not permanent: the flag re-arms the moment the player re-enters a peaceful system, so a player who closed it once still learns why nothing is shooting at them the next time it is true. It is deliberately **not** persisted to `localStorage`. | `index.html:7280-7292` |

### 4.2 Rock entity and derived quantities - `ROCK`

| ID | Requirement | Source |
|---|---|---|
| ROCK-01 | **[C]** `hp = scale x AST_HP_PER_SCALE` (6.5). A scale-4 rock has 26 hull; scale 7.0 has 45.5; scale 2.4 has 15.6. | `index.html:1317` |
| ROCK-02 | **[C]** `level = max(1, round(scale / 2))`. This is the **score** credited to whoever destroys it. | `index.html:1317`, `3006` |
| ROCK-03 | **[M]** Tumble is initialised to a random Euler `U(0, 2pi)` per axis and advanced every frame by `spin`, whose magnitude is `U(0.2, 0.9)` rad/s. | `index.html:1318-1319`, `2861` |
| ROCK-04 | **[M]** Shade (`light`) is chosen 50/50 at spawn and selects the instance pool. | `index.html:1315`, `1377` |
| ROCK-05 | **[M]** A rock spawned before the pools exist gets `pool = null` and is simply not drawn; nothing crashes. | `index.html:1320`, `1382` |
| ROCK-06 | **[M]** A new rock is inserted into the spatial hash immediately, but only once the hash is live (`_astGridLive`). | `index.html:1321` |
| ROCK-07 | **[M]** Rocks carry no id and no `alive` field. Consumers test `a.gone` and array membership. | `index.html:1315-1321`, `1354` |
| ROCK-08 | **[M]** A rock's `seam` field is absent until a drone cuts it, and every reader must treat it as `(a.seam || 0)`. | `index.html:1001`, `2872` |

### 4.3 Motion, arena bounds, field maintenance - `MOTION`

| ID | Requirement | Source |
|---|---|---|
| MOTION-01 | **[M]** Every rock integrates `pos += vel * dt` **every frame**. Motion is never strided or culled. | `index.html:2858` |
| MOTION-02 | **[M]** A rock that reaches the arena boundary (`ARENA_R - scale`, i.e. 2100 minus its radius) is clamped to the boundary and its velocity is **reflected** about the outward normal (`v -= 2(v.n)n`). Rocks are never destroyed at the edge. | `index.html:2859-2860` |
| MOTION-03 | **[P]** The edge test is done on squared lengths, deliberately avoiding a `sqrt` per rock per frame. | `index.html:2859` (comment records the prior cost) |
| MOTION-04 | **[M]** A bounced rock has its instance matrix rewritten immediately, regardless of its LOD stride, so the visible pose never lags a bounce. | `index.html:2860` |
| MOTION-05 | **[M]** Tumble advances every frame for every rock: `rx += spin.x*dt` etc. | `index.html:2861` |
| MOTION-06 | **[C]** After the per-rock loop, the field is topped back up: `while (asteroids.length < AST_KEEP) spawnAtShell()`. This runs every frame. | `index.html:2874` |
| MOTION-07 | **[M]** Rocks are never aged out, never despawned for distance, and are **not** cleared on a galaxy/generation reset. The field persists for the whole session. | proved by absence: the only `asteroids.splice` is in `destroyAsteroid` (`index.html:3014`); see section 7 |

### 4.4 Broad phase / spatial hash - `HASH`

| ID | Requirement | Source |
|---|---|---|
| HASH-01 | **[C]** A uniform grid of cell edge `AST_CELL` (60) indexes the field, so per-frame collision costs `O(bullets + ships) x 27` cells rather than `O(n)` over the field. | `index.html:1332-1336` |
| HASH-02 | **[M]** `AST_CELL` must remain much larger than `SHIP_R + max rock scale + one frame of bullet travel`, so that a 3x3x3 neighbourhood query is **exact** and nothing tunnels unseen. | `index.html:1334-1335`, `458` |
| HASH-03 | **[P]** Cell keys are packed integers (`(cx+512) + (cy+512)*1024 + (cz+512)*1024^2`), not string concatenation, because string keys dominated the rebuild cost of a several-thousand-rock field. | `index.html:1338-1340` |
| HASH-04 | **[C]** The grid is rebuilt every `AST_GRID_EVERY` (2) frames. The grid stores live rock references, so queries read current `a.pos` and skip `a.gone`; at `AST_DRIFT = 3` u/s the positional drift over 2 frames is < 0.1 u against a 60 u cell, so the 2-frame cadence stays exact. | `index.html:2870` |
| HASH-05 | **[M]** `_astNear(x,y,z,fn)` scans the 27 neighbouring cells and returns the **first** rock satisfying `fn`, skipping any rock flagged `gone`. | `index.html:1342-1344` |
| HASH-06 | **[M]** `astHitBullet(b)` uses a **swept segment** test (`segDistSq(b.prev, b.pos, a.pos) < (scale + BULLET_R)^2`), so a fast bolt cannot tunnel through a rock. | `index.html:1345` |
| HASH-07 | **[M]** `astHitShip(s)` uses a point-sphere test at `SHIP_R + scale`. | `index.html:1346` |
| HASH-08 | **[M]** `_astCollect(pos, radius, out)` returns every rock centre within `radius`, using a ring of `ceil(radius/AST_CELL)+1` cells (a deliberate superset), and reuses the caller's array. | `index.html:1350-1355` |
| HASH-09 | **[M]** `_astCollect` degrades correctly before the hash is live: it falls back to a linear scan of the whole field rather than returning nothing. | `index.html:1352` |
| HASH-10 | **[M]** `destroyAsteroidObj(a, owner)` resolves an object to its index and is a no-op if the rock is already gone from the array. | `index.html:1347` |

### 4.5 Rendering: instancing, geometry, materials, LOD - `DRAW`

| ID | Requirement | Source |
|---|---|---|
| DRAW-01 | **[M]** Rocks have **no per-rock `Mesh`**. The whole field renders from `InstancedMesh` pools. The old `rockMesh()` was retired. | `index.html:1314`, `1356-1359` |
| DRAW-02 | **[C]** Pool count is `ROCK_GEO_VARIANTS x ROCK_SHADES` (currently 1 x 1 = one pool, one draw call for the entire field). Both are config, so the field can be tuned back up. | `index.html:454`, `1361`, `1373-1375` |
| DRAW-03 | **[M]** Per-pool instance capacity is `ceil(AST_MAX / ROCK_GEO_VARIANTS) + 80`, chosen so a lopsided shade/shape split or a burst of splits always has room. | `index.html:1368` |
| DRAW-04 | **[M]** Instance matrices use `DynamicDrawUsage` and the pools are `frustumCulled = false` (the pool's bounding volume spans the arena, so per-pool culling would be wrong). | `index.html:1374` |
| DRAW-05 | **[M]** `allocRockInstance` reuses a free-list slot when one exists, else grows `count`; a newly grown slot is marked dirty immediately so an unwritten slot never shows the previous occupant's pose. | `index.html:1377-1381` |
| DRAW-06 | **[M]** `freeRockInstance` writes a **zero-scale** matrix into the freed slot and marks the pool dirty, because a freed-but-not-uploaded slot would keep drawing the destroyed rock. | `index.html:1383` |
| DRAW-07 | **[P]** `flushRockPools()` sets `instanceMatrix.needsUpdate` **only on pools actually written this frame**; a whole pool's buffer is re-uploaded on that flag, so flagging every pool unconditionally shipped hundreds of KB per frame for nothing. | `index.html:1384`, `2869` |
| DRAW-08 | **[C]** A rock's drawn pose is refreshed on a **distance-derived stride**: stride 1 within `2 x ROCK_LOD_UNIT` (154 u), 2 within 308 u, 4 within 616 u, `ROCK_LOD_MAX` (8) beyond. Tier edges are compared squared, no `sqrt` per rock. | `index.html:2854-2857`, `2862-2868` |
| DRAW-09 | **[M]** Stride membership is `((i + FRAME_N) & (stride-1)) === 0`, i.e. powers of two so the test is a bitmask, **staggered by array index** so no single frame carries a spike. | `index.html:2866-2868` |
| DRAW-10 | **[M]** `ROCK_LOD_MAX <= 1` disables **every** tier, not just the farthest. This is the documented off-switch and the A/B control for measuring the LOD against the old every-rock-every-frame behaviour. | `index.html:2864-2867`, `456` |
| DRAW-11 | **[P]** Physics is explicitly **not** strided: position, spin, the arena bounce and the collision grid run every frame for every rock, so mining, hits and AI rock scans are bit-for-bit unchanged by the LOD. Only the drawn pose refresh rate changes. | `index.html:456`, `2853-2854` |
| DRAW-12 | **[P]** The `ROCK_LOD_UNIT` value of 77 is derived, not tuned by eye: at `AST_DRIFT = 3` u/s a rock strided at N frames is at most `3N/60 = N/20` units stale, which subtends under half a pixel once distance exceeds `N x 77`. Each tier is sub-pixel by construction and the error shrinks with distance. | `index.html:456` |
| DRAW-13 | **[M]** The LOD distance origin is the **player ship** (`ships[0].pos`), falling back to the chase camera position when there is no player ship. | `index.html:2856` |
| DRAW-14 | **[M]** The fallback rock geometry is a procedurally displaced `IcosahedronGeometry(1, 1)`: each vertex is scaled by `0.78 + 0.30 * |sin/cos/sin mix| / 2.2`, then normals are recomputed, seeded per variant. | `index.html:1363-1366` |
| DRAW-15 | **[M]** Rock material is `MeshStandardMaterial` with `roughness 0.95`, `metalness 0.04`, an emissive of `0x22201c`, and `flatShading` **only** when `ROCK_GEN` is off (generated skins carry their own detail so they use smooth normals plus a normal map; the original low-poly textures keep the faceted read). | `index.html:1369-1371` |
| DRAW-16 | **[C]** Rock albedo tint is `0x9e9a93` when generated, `0xa8a196` otherwise; emissive intensity 0.22 generated, 0.6 otherwise. | `index.html:1369-1370` |
| DRAW-17 | **[C]** A headlamp point light rides with the chase camera (`HEADLAMP_INT` 1.3, `HEADLAMP_RANGE` 420, linear decay) so rocks the player looks at are lit from the player's side whatever the sun's direction. The sun alone is one fixed direction and left the near side of every rock unlit. | `index.html:719-724`, `435`, `8040` |
| DRAW-18 | **[M]** The seam crack is a separate `THREE.Line` in world space, `frustumCulled = false`, repositioned and rescaled to its rock every frame by `seamTick()`. | `index.html:948-954` |

### 4.6 Damage sources and destruction - `DMG`

| ID | Requirement | Source |
|---|---|---|
| DMG-01 | **[M]** Rock damage from gunfire is `CFG.BULLET_DMG x (1 + WEAPON_DMG x (weaponLvl-1)) x statMult(owner,'damage') x (1 + SEAM_DMG_MULT x seam)`. | `index.html:2872` |
| DMG-02 | **[M]** Rock damage uses the flat `CFG.BULLET_DMG` (12), **not** the firing weapon's own `dmg`, and is **not** scaled by power routing, hull series, gunnery skill, item-instance rolls or damage type. Rocks are deliberately weapon-agnostic. | `index.html:2872` vs the ship-damage path at `index.html:2828-2832` |
| DMG-03 | **[M]** An ownerless bullet (owner despawned) still damages rocks, treated as weapon level 1 with no damage-stat bonus. | `index.html:2872` (`owner ? ... : 1`) |
| DMG-04 | **[M]** A bolt that hits a rock is consumed: it bursts in its own weapon colour, is removed from the scene and spliced out of `bullets`. It cannot pierce to a second rock. | `index.html:2872` |
| DMG-05 | **[M]** A full seam (`seam = 1`) multiplies gun damage by 4, so a seamed rock splits in roughly a quarter of the shots. | `index.html:2872`, `419` |
| DMG-06 | **[C]** A mining drone's beam removes `BOT_DPS` (3.5) hull per second from the rock it is cutting and destroys it at zero hull, crediting the player. | `index.html:1008` |
| DMG-07 | **[M]** The rear beam, when enabled, removes `REAR_BEAM_DPS` per second from the nearest rock along the beam, and destroys it at zero hull. Rock hits reset the beam's per-target damage ramp (the ramp builds only on ships). | `index.html:6581-6589` |
| DMG-08 | **[M]** `CFG.REAR_GUN` is currently `false`, so the rear-beam mining path is dormant: `updateRearBeam` is not called. The mechanic is switched off, not removed. | `index.html:430`, `8040` |
| DMG-09 | **[M]** Ship-to-rock collision does **not** damage the rock. Only the ship takes damage. | `index.html:2875-2876` (no `a.hp` write) |
| DMG-10 | **[M]** Missile splash does not damage rocks; the splash loop iterates `ships` only. | `index.html:2836` |
| DMG-11 | **[M]** `destroyAsteroid(i, owner)` is the single destruction site. It sets `gone = true` **before** anything else so any stale hash reference is skipped. | `index.html:3006` |
| DMG-12 | **[M]** Destruction credits `owner.score += a.level` when there is an owner. There is no credit or kill-feed entry for a rock. | `index.html:3006` |
| DMG-13 | **[M]** Destruction removes the seam line from the scene and from `seamRocks`, and if the seam was non-zero plays an extra orange burst sized `scale x 0.3` (the seam "splits with the rock"). | `index.html:3007` |
| DMG-14 | **[M]** The instance slot is freed and the rock is spliced from `asteroids` as the last two actions, in that order. | `index.html:3014` |

### 4.7 Splitting - `SPLIT`

| ID | Requirement | Source |
|---|---|---|
| SPLIT-01 | **[C]** A destroyed rock splits only if `scale >= AST_NOSPLIT` (2.0) **and** `asteroids.length < AST_MAX` (4200). The population cap is a hard gate on splitting. | `index.html:3011` |
| SPLIT-02 | **[C]** Child count is `randi(AST_SPLIT_MIN, AST_SPLIT_MAX)` = 3 to 5 inclusive (`randi` is `THREE.MathUtils.randInt`). | `index.html:3011`, `667` |
| SPLIT-03 | **[C]** Child scale is `parent.scale x AST_CHILD_FRAC` (0.52). All children of one parent are the same size. | `index.html:3011` |
| SPLIT-04 | **[M]** Child velocity is a uniform random direction of length `AST_SPLIT_KICK x U(0.6, 1.2)` **added to the parent's velocity**, so debris inherits the parent's drift. | `index.html:3012` |
| SPLIT-05 | **[M]** Children are placed at `parent.pos + dir * 0.05`, i.e. essentially at the parent's centre; they separate by their own kick. | `index.html:3013` |
| SPLIT-06 | **[M]** Children go through `spawnAsteroid`, so they receive fresh hp, level, spin, tumble, shade and an instance slot by the normal rules. | `index.html:3013`, `1315` |
| SPLIT-07 | **[M]** Derived: with the shipped constants the split chain is at most two generations. 7.0 -> 3.64 (still splits) -> 1.893 (terminal). A rock at the spawn minimum 2.4 yields terminal 1.248 children. Only parents of scale >= 3.846 produce children that can split again. | arithmetic over `index.html:454-455` |
| SPLIT-08 | **[M]** Derived: one maximum rock (scale 7.0) yields between 13 and 31 gems worth 71c to 149c in total, at `GEM_CREDIT_PER_SCALE = 2`. | arithmetic over `index.html:488`, `1385`, `3011` |
| SPLIT-09 | **[M]** Splitting **increases** the field population by `n-1` per split, so `AST_KEEP` top-up (MOTION-06) fires only when terminal chunks are cleared faster than big rocks are broken. | `index.html:2874`, `3011` |

### 4.8 Gems - `GEM`

| ID | Requirement | Source |
|---|---|---|
| GEM-01 | **[M]** Every rock destruction spawns exactly one gem at the rock's position, sized by the rock's scale. The parent's gem is spawned in addition to any children. | `index.html:3009` |
| GEM-02 | **[C]** Gem value is `max(1, round(scale x GEM_CREDIT_PER_SCALE))` with `GEM_CREDIT_PER_SCALE = 2`. The floor of 1 means even a dust chunk pays. | `index.html:1385`, `488` |
| GEM-03 | **[M]** Gem colour is hue 0.42 (green) above 8 credits, hue 0.13 (amber) at or below, so value is readable at a glance. | `index.html:1386` |
| GEM-04 | **[M]** Gem geometry is a random shape from the loaded Starfighter2 gem pack when available, else an `OctahedronGeometry(1.5, 0)`. | `index.html:1387` |
| GEM-05 | **[M]** Each gem carries an additive glow sprite child, using the generated `gem_glow` texture when `GEN_FX` is on. | `index.html:1389-1390` |
| GEM-06 | **[M]** Gem initial velocity is a uniform random direction of length `U(0, 2)`. | `index.html:1391` |
| GEM-07 | **[M]** Gems decelerate exponentially (`vel *= exp(-1.2 dt)`) and are clamped inside `ARENA_R - 1.5`. | `index.html:2895` |
| GEM-08 | **[M]** Gems spin visually (`y += 1.6 dt`, `x += 0.8 dt`) and pulse their emissive intensity as `0.6 + 0.5 sin(age x 5)`. | `index.html:2896` |
| GEM-09 | **[C]** A gem expires at `age > GEM_LIFE` (26 s) and fades its halo over the last 3 seconds. | `index.html:2897-2899` |
| GEM-10 | **[M]** A gem flagged `perm` (a death stash) never fades and never expires; it persists until some ship collects it. | `index.html:2897-2899` |
| GEM-11 | **[C]** Any ship within `magnetFor(s)` pulls a gem toward itself with force proportional to `(magnet - d)`; base `GEM_MAGNET` is 26 and a fitted Cargo Hook adds `pull` (8 / 16 / 22 by tier) scaled by the instance roll plus any gripper micro-module bonus. | `index.html:2881`, `3741`, `3724-3729` |
| GEM-12 | **[C]** Pickup radius is `pickRFor(s) = GEM_PICK_R (8.5) + hook.range` (0 / 6 / 14). | `index.html:2882`, `3740` |
| GEM-13 | **[M]** Artifact pods and micro-module pods are **player-only** for both magnet and pickup; a micro-module additionally requires the fitted hook's `maxMass` to cover the pod's `mass`, otherwise it is left in place for a better hook. | `index.html:2881-2886` |
| GEM-14 | **[M]** A plain credit gem picked up by **any** ship adds `credits`, calls `gemBarAdd`, and heals `GEM_FOOD` (9) hull capped at max. The player additionally gets a `pickup` sound. | `index.html:2892` |
| GEM-15 | **[M]** Pickup bursts in the gem's own colour and removes the mesh from the scene before splicing. | `index.html:2893` |
| GEM-16 | **[M]** Defensive: a gem whose `mesh` or `material` is missing is dropped from the array rather than crashing the frame loop; likewise a childless gem must not crash the fade path. | `index.html:2879`, `2898` |
| GEM-17 | **[M]** A wounded ship below `GEM_HULL_THRESH` (0.5) hull that still holds at least `GEM_HULL_MIN_CREDITS` (6) spills gems as a hull buffer: `GEM_HULL_FRAC` (0.4) of each incoming hull hit is absorbed, and `eaten x GEM_HULL_CREDIT_MULT` (1.3) credits are ejected as 1 to 3 gems thrown **away from the shooter**. | `index.html:2931-2938`, `2945-2952`, `641-644` |
| GEM-18 | **[M]** Gems are the shared currency object for rock drops, hull spill, death stashes (`dropCredits`, up to 8 pods, `perm`), artifact pods and micro-module pods. Every consumer must discriminate by field. | `index.html:1393-1411`, `2882-2892` |
| GEM-19 | **[M]** The top-down inset renders at most 48 gem blips (`gemBlips` pool); beyond that gems are visible only as their real meshes. | `index.html:5445-5454` |

### 4.9 Progression: the gem bar, stats and tier-up - `PROG`

| ID | Requirement | Source |
|---|---|---|
| PROG-01 | **[M]** `gemBarAdd` fires **only** for the player (`role === 'player'`) and only for positive credits. AI gem pickups do not fill any bar. | `index.html:2323` |
| PROG-02 | **[C]** The bar accrues `credits x GEM_BAR_RATE` (1.0) and banks one upgrade point per `GEM_BAR_MAX` (8) credits, looping so a large gem can bank several points at once. | `index.html:2323-2324` |
| PROG-03 | **[C]** Banked points cap at `GEM_PTS_CAP` (65). At the cap the bar is clamped full rather than accruing into an invisible counter. | `index.html:2325` |
| PROG-04 | **[M]** `GEM_PTS_CAP` is 65 because the tier gate needs 64 points to max the eight stats plus one more banked; a cap of 64 would make arming the tier-up require mining a whole further bar after maxing. | `index.html:463-473` (the reasoning is recorded in the CFG comment) |
| PROG-05 | **[C]** Eight stats (`shieldCap, shieldRegen, energyCap, energyRegen, speed, agility, damage, fireRate`) each cap at `STAT_MAX` (8), with declared per-level multipliers in `STAT_GAIN` (0.05 to 0.12). | `index.html:481-482`, `2267` |
| PROG-06 | **[M]** `statMult(s,k) = 1 + STAT_GAIN[k] * level`, read at the one site that already consumes that quantity. The `damage` stat is the one that feeds back into rock damage (DMG-01). | `index.html:2267`, `2872` |
| PROG-07 | **[M]** Keys 1-8 spend a point via `spendStat`, which refuses with a message when no point is banked (reporting the bar percentage) or the stat is already maxed. | `index.html:2328-2332` |
| PROG-08 | **[M]** `spendAllStats` spends every banked point round-robin across the still-open stats, reporting once rather than eight-times-eight. | `index.html:2302-2319` |
| PROG-09 | **[M]** `tierUpReady` requires `TIER_UP` on, a living player, all eight stats maxed, at least one banked point, and a next hull tier to exist. | `index.html:2322` |
| PROG-10 | **[M]** Taking the tier-up spends one point, zeroes the bar, applies the new hull, resets all eight stats to 0, and refills hull and both shield arcs. It can be taken anywhere in space. | `index.html:2336-2343` |
| PROG-11 | **[M]** Derived: the tier costs 65 points = **520 collected credits** at `GEM_BAR_MAX = 8`. | arithmetic over `index.html:480` |
| PROG-12 | **[M]** Banking a point emits a terminal line naming keys 1-8 and the UPGRADES window, plays a UI sound, flashes the Starblast strip, and notifies the guided-loop tracker. | `index.html:2326` |
| PROG-13 | **[M]** The guided first-run loop is driven from the real functions, not a script: `GUIDE.hit('collect')` from `gemBarAdd`, `GUIDE.hit('bank')` on a banked point, `GUIDE.hit('upgrade')` from `spendStat`. | `index.html:2323`, `2326`, `2332`; `guide.js:6` |

### 4.10 Ship-rock collision - `COLL`

| ID | Requirement | Source |
|---|---|---|
| COLL-01 | **[M]** Every living, non-warping ship with `iframe <= 0` is tested against the field each frame via the hash. | `index.html:2875` |
| COLL-02 | **[C]** A contact costs the ship `AST_DMG` (20) through `hurt()`, which routes through shields, the shield-generator percentage, and the gems-as-hull buffer. | `index.html:2876`, `2940-2942` |
| COLL-03 | **[M]** A contact sets `iframe = CFG.IFRAME` (1.1 s), so a single rock cannot be charged repeatedly frame after frame. | `index.html:2876`, `400` |
| COLL-04 | **[M]** A contact applies an impulse of 16 u/s along the ship-minus-rock normal, pushing the ship out of the rock. | `index.html:2876` |
| COLL-05 | **[M]** A contact plays an orange spark burst at the ship. | `index.html:2876` |
| COLL-06 | **[M]** `iframe` decays at 1/s in the per-ship tick, alongside `safe`. | `index.html:2737` |
| COLL-07 | **[M]** **Gunfire must not respect `iframe`.** Bullet-vs-ship gates on `safe` (the spawn window) only. Gating gunfire on `iframe` made one asteroid graze grant 1.1 s of immunity to every bullet in the game, and flying through a rock field refreshed it faster than it expired. | `index.html:2815-2821`, `2822` |
| COLL-08 | **[M]** A docked or spawn-protected ship takes no rock damage (`hurt` returns early on `safe > 0` or `docked`). | `index.html:2940` |

### 4.11 Mining drones - `BOT`

| ID | Requirement | Source |
|---|---|---|
| BOT-01 | **[C]** `MINING_BOTS` (2) drones ride with the player. `miningBotsTick(dt)` runs once per frame from the main loop and is a no-op when there is no player or the count is zero. | `index.html:955`, `8040` |
| BOT-02 | **[M]** Drones are lazily created by `ensureMiningBots()` and announced once in the terminal, naming the seam mechanic. | `index.html:939-947` |
| BOT-03 | **[C]** A drone body is `BOT_SIZE` (2.2) units: a 7-sided cone with an emissive hull tinted from the player's hue, a bright core sphere in `BOT_LASER_COL`, an additive halo at 2.4x body size, and a scaled engine plume. Cited reason: a 1-unit cone with no glow was a couple of pixels from the chase camera. | `index.html:915-922` |
| BOT-04 | **[M]** Each drone also gets a top-down radar blip. | `index.html:944-945` |
| BOT-05 | **[C]** Launching puts the drone **at the hull** (offset `1.1` along the alternating wing side and `-0.6` forward), kicks it out along wing + nose at `BOT_LAUNCH_KICK` (34) fractions, holds `launchT = BOT_LAUNCH_T` (0.55 s) during which the plume runs hot, bursts a puff at the bay, and plays a UI sound. Re-launch while already launching is ignored. | `index.html:925-934` |
| BOT-06 | **[C]** An idle drone stations itself on the wing at `BOT_DOCK_R` (2.0) with a slow vertical bob, deliberately close enough to read as docked rather than loitering. | `index.html:986-989` |
| BOT-07 | **[M]** An idle drone matches the player's velocity (station-keeping lerp at `dt x 3`). | `index.html:991` |
| BOT-08 | **[M]** A drone left further than `BOT_MINE_R x 1.5` behind while idle (a warp, a respawn) teleports back to the ship rather than crossing the galaxy. | `index.html:958` |
| BOT-09 | **[M]** Drone targets are validated every tick: a fetch target that is taken or gone from `gems` drops to idle; a mine target flagged `gone` drops to idle. A drone stays on its rock until the rock is gone. | `index.html:959-960` |
| BOT-10 | **[C]** Priority is gems first: an idle drone takes the nearest plain credit gem within `BOT_GEM_R` (70) that no other drone has claimed. Artifacts, cores and micro-modules are explicitly left for the pilot. | `index.html:962-964` |
| BOT-11 | **[C]** With no gem available, an idle drone searches rocks within `BOT_MINE_R` (52) via `_astCollect`. | `index.html:965` |
| BOT-12 | **[M]** Rock choice is a **cone filter, not a weighting**: only rocks whose direction from the player has `dot(nose) >= BOT_CONE` (0.62, about 52 degrees, inside the chase camera's frame) are eligible, and the nearest of those wins. A weighted distance preference was measured insufficient - a close rock 60 degrees off the nose still beat a slightly further one ahead, and both drones worked just outside the frame. | `index.html:967-980` |
| BOT-13 | **[M]** If the cone is empty the drone falls back to the nearest rock anywhere rather than idling, accepting off-camera mining that once. | `index.html:980-981` |
| BOT-14 | **[M]** Two drones never claim the same gem or the same rock. | `index.html:963`, `973` |
| BOT-15 | **[C]** Mining approach goal is a hold-off point at `target.scale + BOT_STANDOFF` (3.5) along the drone-to-rock axis, with a degenerate-direction guard. | `index.html:984` |
| BOT-16 | **[C]** Drone flight is accelerate-toward-goal capped at `BOT_ACCEL` (90) and `min(BOT_ACCEL, d x 8)`, speed clamped to `BOT_SPEED` (46), with drag `exp(-0.6 dt)`. The drone faces its velocity when moving faster than 0.5 u/s. | `index.html:990-992` |
| BOT-17 | **[C]** Fetch completes within `BOT_GRAB_R` (2.6): the gem is flagged `taken`, credits go to the **player**, `gemBarAdd` runs, the player heals `GEM_FOOD x 0.5`, the tallies increment, a pickup sound and burst play, and the gem is removed. | `index.html:997-999` |
| BOT-18 | **[C]** Cutting engages within `scale + BOT_STANDOFF x 2.2` of the rock. | `index.html:1000` |
| BOT-19 | **[C]** Seam fills at `BOT_SEAM_RATE (0.55) x dt / max(1, scale x 0.35)`, clamped to 1 - explicitly slower on bigger rocks. Derived: 1.8 s to full on a scale-2.4 rock, 2.5 s on scale 4, 4.5 s on scale 7. | `index.html:1001` |
| BOT-20 | **[M]** The beam is drawn as a real additive cylinder from drone to hit point (a `Line` would be one pixel at any distance), with the hit point computed on the rock's **surface**. | `index.html:935-937`, `1002-1003` |
| BOT-21 | **[M]** A pulsing glow sits at the cut point and chips burst off every 0.22 s. | `index.html:1004-1005` |
| BOT-22 | **[C]** The beam eats `BOT_DPS` (3.5) hull per second; at zero hull the drone destroys the rock, credits the player as owner, increments `rocksMined`, and returns to idle. A rock therefore splits from either the pilot's seam-boosted shot **or** a drone finishing it. | `index.html:1008`, `912` |
| BOT-23 | **[M]** Beam, glow and laser are hidden every tick before the state handlers run, so a drone that stopped cutting cannot leave a beam on screen. | `index.html:996` |
| BOT-24 | **[M]** While the player is dead, all drones hide, snap to the player position and reset to idle. | `index.html:957` |
| BOT-25 | **[M]** `miningStats` tracks `rocksMined`, `creditsMined`, `gemsFetched` and a rolling 60-second credit window that is trimmed each tick. | `index.html:938`, `998`, `1009` |
| BOT-26 | **[M]** A per-frame `miningStats.snapshot` publishes drone count, drones cutting, drones fetching, the cut rock's distance / scale / seam / remaining hull, the tallies, gem-bar percent, banked points, `statsMaxed`, `tierReady` and last-minute credits, and is mirrored onto `HOST.mining`. | `index.html:1011-1015` |

### 4.12 Seams - `SEAM`

| ID | Requirement | Source |
|---|---|---|
| SEAM-01 | **[M]** `seam` is a 0..1 scalar owned by the rock, written only by a cutting drone. | `index.html:1001` |
| SEAM-02 | **[C]** A seamed rock takes `1 + SEAM_DMG_MULT (3.0) x seam` times normal gun damage. | `index.html:2872`, `419` |
| SEAM-03 | **[M]** The visible crack is generated once per rock: 11 points on a 1.35pi arc at radius `1.02 +/- 0.06` with jitter, rotated onto a random axis, so no two seams look alike. | `index.html:948-950` |
| SEAM-04 | **[M]** Crack opacity ramps `0.25 -> 1.0` and its hue shifts toward white-hot as the seam fills, so seam progress is readable without a HUD element. | `index.html:951` |
| SEAM-05 | **[M]** Seamed rocks are tracked in a `Set` (`seamRocks`) and `seamTick()` keeps each crack pinned to its rock's position and scale each frame. | `index.html:913`, `952-954` |
| SEAM-06 | **[M]** `seamTick` self-heals: a rock flagged `gone` or missing its line is removed from the set and its line removed from the scene. | `index.html:952-953` |
| SEAM-07 | **[M]** Destroying a seamed rock removes the line, drops it from the set, and plays an extra orange burst scaled to the rock. | `index.html:3007` |
| SEAM-08 | **[M]** Children of a seamed rock start with **no** seam (they go through `spawnAsteroid`, which does not set the field). | `index.html:1315-1321`, `3013` |

### 4.13 AI / NPC mining behaviour - `AI`

| ID | Requirement | Source |
|---|---|---|
| AI-01 | **[M]** Every AI ship is created with `mode: 'MINE'` as its initial mode. | `index.html:1304` |
| AI-02 | **[C]** `MINE` is one of three scored hypothesis rays. Its value is `wM x (1 - d/senseR)` for the nearest rock inside the ship's **own** sensor radius, with `wM` defaulting to `RAY_MINE` (0.7) versus `RAY_ENGAGE` 1.0 and `RAY_COLLECT` 1.55. | `index.html:2450-2454`, `573` |
| AI-03 | **[M]** Ray targeting is capped by the ship's own sensors (`s.senseR`), never a global read. This is stated as an iron-law constraint in the code. | `index.html:2451` |
| AI-04 | **[M]** A ship below `EVADE_HP x RAY_FLEE_MUL` hull has its HUNT ray pruned to -1, leaving MINE and COLLECT as the surviving options. | `index.html:2455` |
| AI-05 | **[M]** `decideByRays` applies a verify-veto, dropping rays with non-positive value or an invalid/dead target, and returns null when the pool is empty. | `index.html:2457-2459` |
| AI-06 | **[C]** With `RAY_LEARN` on, per-pilot MINE/COLLECT/HUNT weights are adapted toward each mode's reward rate (reward = credits + `SCORE_W` x score), clamped to `[0.1, 4]`, on a decaying window. Only even-id squad ships adapt; the rest stay uniform as the control group. | `index.html:2480-2486`, `2632`, `574` |
| AI-07 | **[C]** With `DISCOVER` on (currently true), the authored ray menu is **superseded**: the pilot buckets every object within sensor range by raw `(scale, speed)` with no type label, learns `Q[bucket]`, and picks its own target. Rocks enter this pool alongside ships and gems. | `index.html:2462-2473`, `2607-2610`, `575` |
| AI-08 | **[M]** Rock bucketing uses `o.scale` directly; the size bands are `<2 / <6 / else` and the speed bands `<3 / <12 / else`, so shipped rocks (2.4 to 7.0, drifting at 1 to 3) occupy the mid-size, low-speed buckets. | `index.html:2465` |
| AI-09 | **[M]** In `MINE` mode a ship fires when `aim.dot > ALIGN_FIRE` (0.9) and the target is within `SENSE_R x weapon.range`. The mining fire cone is deliberately looser than the dogfight cone `HUNT_FIRE` (0.98). | `index.html:2637-2639`, `401`, `499` |
| AI-10 | **[M]** Mining fire consumes the same laser capacitor and weapon cooldown as combat fire, and missile-armed ships are gated on ammo. | `index.html:2640-2644` |
| AI-11 | **[M]** `MINE` targets are selected by `pickTarget`, which is sticky: it keeps the existing `s.lock` while that rock is still in the candidate list and inside `SENSE_R`, else takes the nearest. | `index.html:2373-2374` |
| AI-12 | **[M]** Throttle in `MINE` is situation-aware: `clamp(aim.dot,0,1) x clamp((d - STANDOFF_R)/BRAKE_R, 0, 1)`, so a ship brakes as it reaches a rock instead of ramming it at full throttle. | `index.html:2623-2626` |
| AI-13 | **[M]** Navigation-gain learning explicitly **excludes** mining: alignment samples are only accumulated in `HUNT` because slow rocks make the signal flat and noisy. | `index.html:2635` |
| AI-14 | **[M]** Player-issued `mine` orders widen the AI's rock search to `SENSE_R x CMD_MINE_MUL` (1.6); the player's own `mine` autopilot uses plain `SENSE_R`. A ship with no rock in range falls back to `SEEK` rather than idling. | `index.html:2519`, `2581`, `579` |
| AI-15 | **[M]** The player's extra weapon hardpoints fire in `MINE` mode as well as `HUNT`, each along its own mount facing, sharing the missile magazine. | `index.html:2655-2671` |
| AI-16 | **[M]** Grounded perception (noisy sensing, belief fusion) and intercept-lead aiming apply **only** to `HUNT` and `EVADE`. A mining ship aims at the rock's true position. | `index.html:2615-2620` |

### 4.14 Player controls and orders - `PLAY`

| ID | Requirement | Source |
|---|---|---|
| PLAY-01 | **[M]** Manual fire at a rock goes straight down the boresight: the fire-control lead box only ever locks a **hostile ship**, so with no hostile ahead the gun fires along the nose. Rocks never generate a lead box. | `index.html:7083-7084`, `3049-3054` |
| PLAY-02 | **[C]** Manual fire is gated on the weapon cooldown and a non-empty laser capacitor (`LASER_CAP_PER_SHOT` 8 of `LASER_CAP_MAX` 100, regen `LASER_CAP_REGEN` 10/s scaled by weapons power and the `energyRegen` stat). Sustained mining is capacitor-limited. | `index.html:7075-7077`, `536`, `1752` |
| PLAY-03 | **[M]** Manual fire uses the hull's shot pattern, dividing per-bolt damage by the pattern count. Against rocks the pattern is irrelevant because rock damage is the flat `BULLET_DMG` (DMG-02); more bolts simply mean more independent chances to hit. | `index.html:7087-7090`, `2872` |
| PLAY-04 | **[M]** Typing `mine` sets the player's autopilot objective to mining and prints `Mining nearby rocks.` | `index.html:5181` |
| PLAY-05 | **[M]** Any of `mine`, `mining`, `rock`, `rocks`, `asteroid`, `asteroids` in plain English maps to the `mine` squadron order. | `index.html:3188` |
| PLAY-06 | **[M]** Issuing `mine` (or any autopilot order) clears `MAN.active`, handing the ship back to the AI. | `index.html:4395` |
| PLAY-07 | **[M]** Pressing a flight key or firing re-enters manual mode (`manOn()`), which also refocuses the roster on the player ship. | `index.html:7112`, `7046` |
| PLAY-08 | **[M]** The `MINE` mode label and the current rock target are surfaced in the pilot's 3D speech line: `Locking rock - Nu - pitch/yaw/thr`. | `index.html:2698` |
| PLAY-09 | **[M]** Rocks cannot be clicked or targeted from the top-down view. `topClick` only tests planets, the base and ships. | `index.html:7381-7385` |
| PLAY-10 | **[M]** The `scan` terminal command reports planets only; it does not enumerate rocks. | `index.html:4945` |

### 4.15 HUD, radar and perception surfaces - `HUD`

| ID | Requirement | Source |
|---|---|---|
| HUD-01 | **[C]** The brain radar plots rocks as `#8aa0b8` blips, capped at `RADAR_ROCK_CAP` (24), because a dense belt otherwise consumes the whole blip pool and hides ships and gems. | `index.html:6059`, `458` |
| HUD-02 | **[M]** Radar rock blips are range-limited to the focused ship's `SENSE_R`, not omniscient. | `index.html:6059` |
| HUD-03 | **[M]** The currently targeted rock is drawn selected (larger blip, ring, target line) and labelled `rock`. | `index.html:6059`, `6069-6072` |
| HUD-04 | **[M]** The target readout names an untargeted-name object with `credits != null` as `<n>c gem` and everything else as `rock`. | `index.html:6071` |
| HUD-05 | **[M]** The top-down inset camera also renders scene layer 0, so real rock meshes appear in it in addition to the blip layer. There is no dedicated asteroid blip pool. | `index.html:728-729`, `5445-5448` |
| HUD-06 | **[M]** The fog-of-war retina exports asteroids under opaque code `1` (`VIS_CODE.asteroid`), by `(x, z)` only; agents never see the type names. | `index.html:7018-7023` |
| HUD-07 | **[M]** The reasoning chain counts rocks in sensor range in link 1, lists `MINE rock` as a hypothesis in link 4 when any rock is in range, and reports the nearest rock's range as evidence in link 5. | `index.html:5542`, `5547-5550` |
| HUD-08 | **[M]** The knowledge graph view adds `an ore rock` as a `resource` node with its range whenever a rock is in sensor range, and gives `MINE` the grounded reason *"ore pays and the sector is calm enough to work"*. | `index.html:5594`, `5599`, `5609` |
| HUD-09 | **[M]** Question routing treats `gem/gems/loot/crystal/rock/rocks/ore/mine/mining/asteroid/asteroids/resource` as the `resource` pillar. | `index.html:5620` |
| HUD-10 | **[M]** `MINE` and `COLLECT` targets fall back to the labels `ore rock` and `gem` when the target has no `name`. | `index.html:5560`, `5589` |

### 4.16 Onboarding and narration - `NARR`

| ID | Requirement | Source |
|---|---|---|
| NARR-01 | **[M]** The pre-flight card states the mining loop as the game's goal in one sentence and declares everything else optional. | `index.html:3472-3473` |
| NARR-02 | **[M]** The guided first-run checklist has exactly three ordered steps - shoot a rock and scoop the gems, fill the gem bar, spend the point - and each advances only on its own real event. | `guide.js:19-24` |
| NARR-03 | **[M]** The Starblast HUD strip shows the gem-bar percentage and repeats the loop as a hint line. | `sbhud.js:21-22` |
| NARR-04 | **[M]** The Passenger reports live mining: drone count, rock size, rock distance, seam percent, remaining hull and the running take, all from the drones' own snapshot rather than authored text. | `passenger.js:355-358` |
| NARR-05 | **[M]** The Passenger nags when upgrade points sit unspent and when a tier-up is ready. | `passenger.js:348-353` |
| NARR-06 | **[M]** The knowledge brain models `the mining drones` as an entity with an instance description, a live status, and a `mined so far` tally, plus a `mine` predicate so *"what have the drones mined"* resolves. | `brain/brain.js:143-152` |
| NARR-07 | **[M]** The brain also models `the gem bar` as an entity with its fill percent, banked points, `every stat maxed` and `tier-up ready` states. | `brain/brain.js:153-156` |
| NARR-08 | **[M]** The drone launch announcement is printed exactly once per session and names the seam mechanic. | `index.html:947` |

### 4.17 Audio and VFX - `FX`

| ID | Requirement | Source |
|---|---|---|
| FX-01 | **[M]** Rock destruction plays `explode` with `variant: 'asteroid'`, which selects the dedicated `explosion_asteroid.wav` sample, and ducks the music bed by 0.22 for 0.3 s. | `index.html:3008`; `sound.js:146`, `365-368` |
| FX-02 | **[M]** Rock destruction plays two spark bursts sized by the rock: `12 + round(scale x 1.4)` orange particles at size `scale x 0.55`, plus 4 fast gold particles at `scale x 0.38`. | `index.html:3009` |
| FX-03 | **[C]** With `GEN_FX` on, a generated fireball sprite is layered over the spark burst at `scale x 4.5`, life 0.55 s, growing 1.9x. | `index.html:3010` |
| FX-04 | **[M]** A bolt hitting a rock bursts in the **weapon's own colour** (falling back to `0xfff0c0`), not the rock's. | `index.html:2872` |
| FX-05 | **[M]** A ship-rock contact bursts 10 orange particles at the ship. | `index.html:2876` |
| FX-06 | **[M]** Drone cutting emits a 2-particle chip burst every 0.22 s at the cut point, plus a sinusoidally pulsing glow. | `index.html:1004-1005` |
| FX-07 | **[M]** Gem pickup bursts 9 particles in the gem's own colour; drone fetch bursts 7. | `index.html:2893`, `999` |
| FX-08 | **[M]** Drone launch bursts 10 particles in `BOT_LASER_COL` at the bay and plays the `ui` sound. | `index.html:932-933` |

### 4.18 Assets and textures - `ASSET`

| ID | Requirement | Source |
|---|---|---|
| ASSET-01 | **[M]** Six original Starfighter2 asteroid FBX files are loaded (`prop_asteroid_01/02/03.FBX`, `astre_0/5/10.FBX`), each normalised to `ASSET_CFG.AST_UNIT x 2`. | `index.html:1224-1225`, `1125` |
| ASSET-02 | **[M]** When all six have settled (success **or** failure) and at least one geometry arrived, every existing instanced pool has its geometry hot-swapped to a real FBX rock, instances keeping their matrices, and the procedural geometries are disposed. This retrofit exists because rocks and gems previously never hot-swapped, so anything already in the scene kept its procedural fallback forever. | `index.html:1206-1216` |
| ASSET-03 | **[M]** The swap is reported in the notification log with the pool count. | `index.html:1216` |
| ASSET-04 | **[M]** Three gem FBX shapes (`Diamondo`, `HardStar`, `SphereGemSmall`) load the same way, normalised to `GEM_SIZE` (3.0), and existing gems are re-skinned - explicitly skipping artifact and micro-module pods, which build their own geometry. | `index.html:1217-1219`, `1226-1227` |
| ASSET-05 | **[C]** With `ROCK_GEN` on, rock albedo and normal maps come from `assets/gen/rock_dark.jpg`, `rock_light.jpg` and their `_n` variants. | `index.html:867-871`, `415` |
| ASSET-06 | **[M]** A missing generated texture is **reported to the console** naming the file and the generator to run; that shade shows its flat material colour. Nothing is quietly substituted. | `index.html:866` |
| ASSET-07 | **[C]** With `ROCK_GEN` off, the original `assets/asteroid_dark.png` / `asteroid_light.png` are loaded through a canvas and each pixel is multiplied by `ROCK_TEX_GAIN` (3.0 / 2.4) before becoming a texture, because the originals average 30/255 and 51/255 and left rocks reflecting about 8% of any light. | `index.html:858-864`, `434` |
| ASSET-08 | **[M]** A failed rock texture load is reported to the console and the rock falls back to its flat material colour. | `index.html:863` |
| ASSET-09 | **[M]** Normal-map influence is `ROCK_NORMAL_SCALE` (0.8) on both axes. | `index.html:1371`, `415` |

### 4.19 Adjacent: mineral probes and the ore market - `PROBE`

Included because it is the game's **second** mining path and shares the "mined material is sellable"
requirement, but it is not part of the asteroid field.

| ID | Requirement | Source |
|---|---|---|
| PROBE-01 | **[C]** Mineral probes are bought at the Athenaeum science station for `PROBE_COST_CORES` (3) cores, up to `PROBE_MAX` (4). | `index.html:591-592` |
| PROBE-02 | **[C]** A deployed probe accrues `PROBE_RATE_ORE_PER_MIN` (2) ore per minute on the **wall clock** (`Date.now`), so it genuinely pays out across reloads. | `index.html:590-592` |
| PROBE-03 | **[C]** Accrual is capped at `PROBE_STASH_CAP` (40) so absence is not infinite money. | `index.html:592` |
| PROBE-04 | **[M]** `collectprobe` deposits the stash into the capacity-limited cargo hold. | `scratchpad/f07_mining_replay.js:69` citing `index.html:5112` |
| PROBE-05 | **[M]** Ore is a market good with a base price and a supply/demand price curve, so mined ore is genuinely sellable for credits. | `scratchpad/f07_mining_replay.js:29-49` |
| PROBE-06 | **[M]** Asteroid mining pays in **gems/credits directly**; probe mining pays in **ore that must be carried and sold**. The two paths never share a currency. | `index.html:1385`, `2892` vs `index.html:5112` |

---

## 5. Configuration reference

Every asteroid/mining knob, its shipped value, and where it lives.

### Field
| Key | Value | Line |
|---|---|---|
| `AST_KEEP` | 3200 | 454 |
| `AST_MAX` | 4200 | 454 |
| `AST_SCALE_MIN` | 2.4 | 454 |
| `AST_SCALE_MAX` | 7.0 | 454 |
| `AST_HP_PER_SCALE` | 6.5 | 454 |
| `AST_DRIFT` | 3 | 455 |
| `AST_DMG` | 20 | 455 |
| `MINE_BELT_FRAC` | 0.75 | 458 |
| `MINE_BELT_RIN` | 0.12 | 458 |
| `MINE_BELT_ROUT` | 1.3 | 458 |
| `MINE_BELT_THICK` | 46 | 458 |
| `START_IN_BELT` | true | 416 |

### Splitting
| Key | Value | Line |
|---|---|---|
| `AST_NOSPLIT` | 2.0 | 455 |
| `AST_SPLIT_MIN` | 3 | 455 |
| `AST_SPLIT_MAX` | 5 | 455 |
| `AST_CHILD_FRAC` | 0.52 | 455 |
| `AST_SPLIT_KICK` | 12 | 455 |

### Broad phase and draw budget
| Key | Value | Line |
|---|---|---|
| `AST_CELL` | 60 | 458 |
| `AST_GRID_EVERY` | 2 | 458 |
| `ROCK_GEO_VARIANTS` | 1 | 454 |
| `ROCK_SHADES` | 1 | 454 |
| `ROCK_LOD_UNIT` | 77 | 456 |
| `ROCK_LOD_MAX` | 8 | 456 |
| `RADAR_ROCK_CAP` | 24 | 458 |

### Appearance
| Key | Value | Line |
|---|---|---|
| `ROCK_GEN` | true | 415 |
| `ROCK_NORMAL_SCALE` | 0.8 | 415 |
| `ROCK_TEX_GAIN` | [3.0, 2.4] | 434 |
| `HEADLAMP_INT` | 1.3 | 435 |
| `HEADLAMP_RANGE` | 420 | 435 |
| `ASSET_CFG.AST_UNIT` | 1.0 | 1125 |

### Gems
| Key | Value | Line |
|---|---|---|
| `GEM_CREDIT_PER_SCALE` | 2 | 488 |
| `GEM_FOOD` | 9 | 488 |
| `GEM_PICK_R` | 8.5 | 488 |
| `GEM_LIFE` | 26 | 488 |
| `GEM_MAGNET` | 26 | 488 |
| `GEM_GRAB_R` | 55 (AI COLLECT ray radius) | 488 |
| `GEM_EASE_R` | 16 | 401 |
| `GEM_HULL_THRESH` | 0.5 | 641 |
| `GEM_HULL_FRAC` | 0.4 | 642 |
| `GEM_HULL_CREDIT_MULT` | 1.3 | 643 |
| `GEM_HULL_MIN_CREDITS` | 6 | 644 |

### Progression
| Key | Value | Line |
|---|---|---|
| `GEM_BAR` | true | 480 |
| `GEM_BAR_MAX` | 8 | 480 |
| `GEM_BAR_RATE` | 1.0 | 480 |
| `GEM_PTS_CAP` | 65 | 480 |
| `STAT_MAX` | 8 | 480 |
| `TIER_UP` | true | 480 |
| `STAT_ORDER` | 8 stats | 482 |
| `STAT_GAIN` | 0.05..0.12 per stat | 481 |

### Drones
| Key | Value | Line |
|---|---|---|
| `MINING_BOTS` | 2 | 417 |
| `BOT_SPEED` | 46 | 417 |
| `BOT_ACCEL` | 90 | 417 |
| `BOT_GEM_R` | 70 | 417 |
| `BOT_MINE_R` | 52 | 417 |
| `BOT_STANDOFF` | 3.5 | 417 |
| `BOT_GRAB_R` | 2.6 | 417 |
| `BOT_IDLE_R` | 3.2 (superseded by `BOT_DOCK_R`) | 417 |
| `BOT_LASER_COL` | 0x7fe8ff | 417 |
| `BOT_LAUNCH_T` | 0.55 | 418 |
| `BOT_LAUNCH_KICK` | 34 | 418 |
| `BOT_DOCK_R` | 2.0 | 418 |
| `BOT_CONE` | 0.62 | 418 |
| `BOT_SEAM_RATE` | 0.55 | 419 |
| `SEAM_DMG_MULT` | 3.0 | 419 |
| `BOT_DPS` | 3.5 | 419 |
| `BOT_SIZE` | 2.2 | 419 |
| `BOT_LASER_R` | 0.14 | 419 |

### Shared constants the loop depends on
| Key | Value | Line |
|---|---|---|
| `ARENA_R` | 2100 | 392 |
| `SYSTEM_R` | 290 | 393 |
| `SHIP_R` | 2.6 | 400 |
| `IFRAME` | 1.1 | 400 |
| `BULLET_DMG` | 12 | 403 |
| `BULLET_R` | 0.9 | 403 |
| `WEAPON_DMG` | 0.24 | 489 |
| `SENSE_R` | 95 | 492 |
| `ALIGN_FIRE` | 0.9 | 401 |
| `HUNT_FIRE` | 0.98 | 499 |
| `CMD_MINE_MUL` | 1.6 | 578 |
| `RAY_MINE` | 0.7 | 573 |
| `RAY_COLLECT` | 1.55 | 573 |
| `LASER_CAP_MAX / PER_SHOT / REGEN` | 100 / 8 / 10 | 525 |

---

## 6. Derived arithmetic (worked from the shipped constants)

1. **Shots to break a rock.** `hp = 6.5 x scale`; base bolt damage to a rock is 12. A maximum rock
   (7.0, 45.5 hp) takes 4 bolts at weapon level 1 with no damage stat and no seam. A fully seamed
   rock takes 48 per bolt, i.e. **one bolt**.
2. **Drone solo time.** `hp / BOT_DPS`: scale 2.4 = 4.5 s, scale 4 = 7.4 s, scale 7 = 13.0 s.
3. **Seam fill time.** `max(1, 0.35 x scale) / 0.55`: scale 2.4 = 1.8 s, scale 4 = 2.5 s,
   scale 7 = 4.5 s.
4. **Split depth.** Two generations maximum with the shipped `AST_CHILD_FRAC` and `AST_NOSPLIT`
   (7.0 -> 3.64 -> 1.893 terminal).
5. **Yield per maximum rock.** 13 to 31 gems, 71c to 149c.
6. **Cost of a hull tier.** 65 points x 8 credits = **520 collected credits**, i.e. roughly 4 to 7
   fully mined maximum rocks.
7. **Belt geometry.** Inner radius 34.8 u, outer 377 u, half-thickness 46 u about the belt system's
   centre, with 2,400 of the 3,200 seed rocks inside it.
8. **Draw cost.** One instanced pool with capacity 4,280 covers the entire 3,200 to 4,200 rock field
   in a single draw call.

---

## 7. Absences proved by search (not requirements)

These were looked for and are **not present**. Each is recorded with the search that settles it, so
none of them gets reasoned about later as if it existed.

| Claim | Verdict | Evidence |
|---|---|---|
| Rocks are cleared or regenerated on a galaxy/generation reset | **ABSENT** | The only `asteroids.splice` in the file is `destroyAsteroid` (`index.html:3014`); the reset block at `index.html:6977-6992` touches the player only. |
| Rocks are culled for distance or aged out | **ABSENT** | `grep "asteroids"` returns 29 sites; none removes a rock for distance or age. Out-of-bounds rocks bounce (`index.html:2859`). |
| Rock type / ore grade / rarity | **ABSENT** | `spawnAsteroid` stores no type field (`index.html:1315-1319`); value is a pure function of `scale`. |
| Rocks appear on the top-down blip layer | **ABSENT** | `buildBlips` allocates planet, ship and 48 gem blips only (`index.html:5445-5448`). Rocks show in the inset only as their real meshes (layer 0). |
| Rocks can be clicked or targeted from the map | **ABSENT** | `topClick` tests planets, base and ships only (`index.html:7381-7385`). |
| The player gets an auto-aim lead box on a rock | **ABSENT** | `computePlayerSolution` skips anything that is not a living hostile ship (`index.html:3051-3054`). |
| Missile splash breaks rocks | **ABSENT** | The splash loop iterates `ships` only (`index.html:2836`). |
| Ramming a rock damages the rock | **ABSENT** | The collision block writes only to the ship (`index.html:2875-2876`). |
| AI ships fill a gem bar from mining | **ABSENT** | `gemBarAdd` returns immediately unless `role === 'player'` (`index.html:2323`). |
| Rear-beam mining is reachable in the shipped build | **ABSENT (switched off)** | `CFG.REAR_GUN` is `false` (`index.html:430`); `updateRearBeam` is only called inside `if(CFG.REAR_GUN)` (`index.html:8040`). The code path is intact. |
| Two rock shades are visually distinguishable in the shipped build | **ABSENT (config-suppressed)** | `ROCK_SHADES` is 1 (`index.html:454`), so `buildRockPools` only ever instantiates `mats[0]` (`index.html:1372-1375`). The 50/50 `light` flag at `index.html:1315` is still rolled but currently selects nothing. |
| A dedicated mining mission / contract type | **ABSENT** | `missions.js` has no rock, asteroid or ore mission type; `grep -i "mine\|asteroid\|rock\|ore" missions.js` returns only unrelated hits. |
| Asteroid collision with planets, stations or other rocks | **ABSENT** | Rocks are tested only against bullets (`index.html:1345`) and ships (`index.html:1346`). Rock-vs-rock never happens. |
| A per-rock "scanned" / survey state | **ABSENT** | `scan` reports planets only (`index.html:4945`); scan badges attach to ships (`index.html:901`). |

---

## 8. Requirement count

| Group | Count |
|---|---|
| FIELD | 19 |
| ROCK | 8 |
| MOTION | 7 |
| HASH | 10 |
| DRAW | 18 |
| DMG | 14 |
| SPLIT | 9 |
| GEM | 19 |
| PROG | 13 |
| COLL | 8 |
| BOT | 26 |
| SEAM | 8 |
| AI | 16 |
| PLAY | 10 |
| HUD | 10 |
| NARR | 8 |
| FX | 8 |
| ASSET | 9 |
| PROBE | 6 |
| **Total** | **226** |

Plus 10 use cases (section 3), 14 proved absences (section 7) and a 60-key configuration reference
(section 5).

---

## 9. Anchor index

Where each load-bearing symbol sits in the snapshot named at the top of this document. If the line
numbers in sections 4 to 7 have drifted, re-run the grep in the right column and apply the delta.

### `CFG` keys (all inside the one `CFG` object literal)

| Keys | Line | Re-find with |
|---|---|---|
| `ARENA_R`, `EDGE_STEER` | 392 | `ARENA_R:2100` |
| `N_SYSTEMS`, `SYSTEM_R`, `SUN_R` | 393 | `N_SYSTEMS:9` |
| `SHIP_R`, `IFRAME`, `THRUST`, `VMAX` | 400 | `SHIP_R:2.6` |
| `ALIGN_FIRE`, `GEM_EASE_R` | 401 | `ALIGN_FIRE:0.9` |
| `BULLET_DMG`, `BULLET_R`, `BULLET_SPEED` | 403 | `BULLET_SPEED:118` |
| `ROCK_GEN`, `ROCK_NORMAL_SCALE` | 415 | `ROCK_GEN:true` |
| `START_IN_BELT` | 416 | `START_IN_BELT:true` |
| `MINING_BOTS`, `BOT_SPEED`, `BOT_ACCEL`, `BOT_GEM_R`, `BOT_MINE_R`, `BOT_STANDOFF`, `BOT_GRAB_R`, `BOT_IDLE_R`, `BOT_LASER_COL` | 417 | `MINING_BOTS:2` |
| `BOT_LAUNCH_T`, `BOT_LAUNCH_KICK`, `BOT_DOCK_R`, `BOT_CONE` | 418 | `BOT_LAUNCH_T` |
| `BOT_SEAM_RATE`, `SEAM_DMG_MULT`, `BOT_DPS`, `BOT_SIZE`, `BOT_LASER_R` | 419 | `BOT_SEAM_RATE` |
| `REAR_GUN` | 430 | `REAR_GUN:false` |
| `ROCK_TEX_GAIN` | 434 | `ROCK_TEX_GAIN:` |
| `HEADLAMP_INT`, `HEADLAMP_RANGE` | 435 | `HEADLAMP_INT` |
| `AST_KEEP`, `AST_MAX`, `ROCK_GEO_VARIANTS`, `ROCK_SHADES`, `AST_SCALE_MIN`, `AST_SCALE_MAX`, `AST_HP_PER_SCALE` | 454 | `AST_KEEP:3200` |
| `AST_SPLIT_MIN`, `AST_SPLIT_MAX`, `AST_CHILD_FRAC`, `AST_NOSPLIT`, `AST_DRIFT`, `AST_SPLIT_KICK`, `AST_DMG` | 455 | `AST_SPLIT_MIN:3` |
| `ROCK_LOD_UNIT`, `ROCK_LOD_MAX` | 456 | `ROCK_LOD_UNIT:77` |
| `AST_CELL`, `AST_GRID_EVERY`, `MINE_BELT_FRAC`, `MINE_BELT_RIN`, `MINE_BELT_ROUT`, `MINE_BELT_THICK`, `RADAR_ROCK_CAP` | 458 | `AST_CELL:60` |
| `GEM_BAR`, `GEM_BAR_MAX`, `GEM_BAR_RATE`, `GEM_PTS_CAP`, `STAT_MAX`, `TIER_UP` | 480 | `GEM_BAR:true` |
| `STAT_GAIN` | 481 | `STAT_GAIN:` |
| `STAT_ORDER` | 482 | `STAT_ORDER:` |
| `GEM_CREDIT_PER_SCALE`, `GEM_FOOD`, `GEM_PICK_R`, `GEM_LIFE`, `GEM_MAGNET`, `GEM_GRAB_R` | 488 | `GEM_CREDIT_PER_SCALE` |
| `WEAPON_DMG`, `WEAPON_FIRE`, `HP_BASE`, `REGEN` | 489 | `HP_BASE:100` |
| `SENSE_R`, `EVADE_HP`, `THREAT_R` | 492 | `SENSE_R:95` |
| `HUNT_FIRE` | 499 | `HUNT_FIRE:0.98` |
| `LASER_CAP_MAX`, `LASER_CAP_PER_SHOT`, `LASER_CAP_REGEN` | 536 | `LASER_CAP_MAX` |
| `CHAIN_DRIVE`, `RAY_ENGAGE`, `RAY_COLLECT`, `RAY_MINE` | 573 | `CHAIN_DRIVE:true` |
| `DISCOVER`, `DISCO_LR`, `DISCO_CURIOSITY` | 575 | `DISCOVER:true` |
| `CMD_MINE_MUL` | 579 | `CMD_MINE_MUL` |
| `PROBE_COST_CORES`, `ANALYZE_COST_CORES` | 591 | `PROBE_COST_CORES` |
| `PROBE_RATE_ORE_PER_MIN`, `PROBE_STASH_CAP`, `PROBE_MAX` | 592 | `PROBE_RATE_ORE_PER_MIN` |
| `GEM_HULL_THRESH` / `_FRAC` / `_CREDIT_MULT` / `_MIN_CREDITS` | 641-644 | `GEM_HULL_THRESH` |

### Functions and blocks in `index.html`

| Symbol / block | Line | Re-find with (grep -n) |
|---|---|---|
| `clamp` / `rand` / `randi` aliases | 667 | `randi=T.MathUtils.randInt` |
| sun / rim / ambient / `headlamp` | 719-724 | `const headlamp=new T.PointLight` |
| `topCam` (top-down inset) | 728 | `const topCam=` |
| `loadRockTex` | 858 | `function loadRockTex` |
| `genTex`, `rockTex`, `rockNrm` | 866-871 | `const rockTex=CFG.ROCK_GEN` |
| `scanBadgeTick` | 902 | `function scanBadgeTick` |
| MINING BOTS doc block | 906-912 | `===== MINING BOTS` |
| `miningBots`, `seamRocks` | 913 | `const miningBots=` |
| `botMesh` | 914 | `function botMesh` |
| `launchBot` | 925 | `function launchBot` |
| `botBeam`, `aimBeam` | 934-937 | `function botBeam` |
| `miningStats` | 938 | `const miningStats=` |
| `ensureMiningBots` | 939 | `function ensureMiningBots` |
| `seamMark` | 948 | `function seamMark` |
| `seamTick` | 952 | `function seamTick` |
| `miningBotsTick` | 955-1015 | `function miningBotsTick` |
| `ASSET_CFG` (`AST_UNIT`, `GEM_SIZE`) | 1125 | `GEM_SIZE:3.0, AST_UNIT` |
| `astDone` (FBX rock retrofit) | 1213 | `const astDone=` |
| `gemDone` (FBX gem retrofit) | 1217 | `const gemDone=` |
| asteroid FBX load loop | 1224 | `prop_asteroid_01.FBX` |
| `ships` / `asteroids` / `gems` / `bullets` / `parts` | 1265 | `const ships=` |
| `makeShip` initial `mode:'MINE'` | 1304 | `mode:'MINE', target:null, lock:null` |
| `spawnAsteroid` | 1315 | `function spawnAsteroid` |
| `miningBelt` | 1322 | `let miningBelt=null` |
| `spawnAtShell` | 1323-1331 | `function spawnAtShell` |
| spatial-hash doc block | 1332-1336 | `===== ASTEROID SPATIAL HASH` |
| `_astKeyI`, `_astKey`, `_astInsert` | 1338-1340 | `function _astKeyI` |
| `rebuildAstGrid` | 1341 | `function rebuildAstGrid` |
| `_astNear` | 1342 | `function _astNear` |
| `astHitBullet` | 1345 | `function astHitBullet` |
| `astHitShip` | 1346 | `function astHitShip` |
| `destroyAsteroidObj` | 1347 | `function destroyAsteroidObj` |
| `inPeaceful` | 1348 | `function inPeaceful` |
| `_tmpRocks`, `_astCollect` | 1350-1355 | `function _astCollect` |
| instancing doc block | 1356-1359 | `===== ASTEROID INSTANCING` |
| `_procRockGeo` | 1363 | `function _procRockGeo` |
| `buildRockPools` | 1367-1376 | `function buildRockPools` |
| `allocRockInstance` | 1377 | `function allocRockInstance` |
| `writeRockInstance` | 1382 | `function writeRockInstance` |
| `freeRockInstance` | 1383 | `function freeRockInstance` |
| `flushRockPools` | 1384 | `function flushRockPools` |
| `spawnGem` | 1385-1392 | `function spawnGem` |
| `dropCredits` | 1394 | `function dropCredits` |
| `burst` | 1457 | `function burst(pos,col` |
| `makeMiningBelt` | 1680-1687 | `function makeMiningBelt` |
| capacitor regen | 1752 | `CFG.LASER_CAP_REGEN` |
| pirate spawn pool (skips peaceful) | 2042 | `_ppool=systems.filter` |
| `statMult` | 2267 | `function statMult` |
| `spendAllStats` | 2302 | `function spendAllStats` |
| `statsMaxed` | 2321 | `function statsMaxed` |
| `tierUpReady` | 2322 | `function tierUpReady` |
| `gemBarAdd` | 2323-2327 | `function gemBarAdd` |
| `spendStat` | 2328 | `function spendStat` |
| `takeTierUp` | 2336 | `function takeTierUp` |
| `pickTarget` | 2373 | `function pickTarget` |
| `rayScore` (MINE ray at 2454) | 2450-2456 | `function rayScore` |
| `decideByRays` | 2457 | `function decideByRays` |
| `discoBucket` / `discoObjects` | 2465-2470 | `function discoBucket` |
| `adaptRayWeights` | 2480 | `function adaptRayWeights` |
| `applyCommand` mine branch | 2519 | `c.type==='mine'` |
| player `obj.type==='mine'` branch | 2581 | `o.type==='mine'` |
| MINE/HUNT fire gate | 2637-2643 | `mode==='MINE'` |
| bullet-vs-ship `safe` gate | 2822 | `s.safe>0` |
| ROCK FIELD block (motion, bounce, LOD) | 2853-2870 | `// ROCK FIELD` |
| bullets vs rocks | 2871-2873 | `astHitBullet(b)` |
| `AST_KEEP` top-up | 2874 | `while(asteroids.length<CFG.AST_KEEP)` |
| ships vs rocks | 2875-2876 | `astHitShip(s)` |
| gem loop (magnet, pickup, drift, expiry) | 2878-2899 | `for(let i=gems.length-1` |
| `applyHullDamage` (gems-as-hull) | 2931-2939 | `function applyHullDamage` |
| `hurt` | 2940 | `function hurt(s,d,fromPos)` |
| `spillGems` | 2945 | `function spillGems` |
| `destroyAsteroid` (split gate at 3011) | 3006-3014 | `function destroyAsteroid` |
| `computePlayerSolution` | 3049 | `function computePlayerSolution` |
| `VERBS` mine mapping | 3188 | `mine|mining|rocks` |
| `controlCardHtml` (goal text at 3472) | 3454-3475 | `function controlCardHtml` |
| `CARGO_HOOKS` | 3724 | `const CARGO_HOOKS=` |
| `hookOf` / `pickRFor` / `magnetFor` | 3739-3741 | `function magnetFor` |
| `scan` command | 4945 | `c==='scan'` |
| `deployprobe` / `collectprobe` | 5101-5112 | `P.cargo.ore=` |
| terminal `mine` command | 5181 | `c==='mine'` |
| `buildBlips` (48 gem blips at 5448) | 5445-5448 | `function buildBlips` |
| `reasonChain` rock perception | 5542-5550 | `const rocks=asteroids.filter` |
| knowledge-graph rock node | 5594-5609 | `an ore rock` |
| brain radar rock blips | 6059 | `CFG.RADAR_ROCK_CAP` |
| rear beam vs rocks | 6581-6589 | `hitAst` |
| AI rear beam peaceful guard | 6610 | `no combat inside the peaceful belt` |
| `withSeed` galaxy generation | 6799 | `withSeed(galaxySeed()` |
| `makeMiningBelt()` call | 6806 | `makeMiningBelt();` |
| `beltStartPos` + `START_IN_BELT` apply | 6812-6814 | `function beltStartPos` |
| generation reset to belt | 6989 | `CFG.START_IN_BELT?beltStartPos()` |
| `VIS_CODE` / `visEntities` | 7018-7021 | `const VIS_CODE=` |
| `buildRockPools()` + seed spawn + prime grid | 7034-7036 | `for(let i=0;i<CFG.AST_KEEP;i++)` |
| `MAN` / `manOn` | 7045-7046 | `function manOn` |
| manual forward-gun fire | 7075-7090 | `if(MAN.fire` |
| `topClick` | 7381 | `function topClick` |
| main loop `miningBotsTick(dt)` | 8040 | `miningBotsTick(dt);` |

### Sibling modules (stable, not touched by the watcher)

| Symbol | Location |
|---|---|
| guided loop steps | `guide.js:19-24` |
| gem-bar HUD strip + hint | `sbhud.js:21-22` |
| asteroid explosion sample | `sound.js:146`, `365-368` |
| Passenger mining advice | `passenger.js:344-358` |
| brain mining / gem-bar model | `brain/brain.js:143-156` |
| `SIM.rockReport` field-cost probe | `sim_harness.js:125-137` |
| mining-path replay test | `scratchpad/f07_mining_replay.js` |
| radar rock-cap replay test | `scratchpad/f61_radar_replay.js:41` |
| loot / salvage replay test | `scratchpad/f52_loot_replay.js:52-55` |
