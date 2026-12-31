# Broke Astro Miner: rules check (12-23)

One row for every building, upgrade, ship, tech, world and enemy: what it says, what `sim.js` really does, what the player sees, the test.
A row with "NOTHING SEEN" is a fault: fix it or the thing leaves the game. Line numbers are `sim.js` unless stated.

## Buildings (shop = BUILD; towers and shipyards on every planet you own, the bay and the growth at home)
| Thing | Says | The sim does | The player sees | Test |
|---|---|---|---|---|
| Engineering Bay (12) | unlocks ship upgrades | `buy` sets `levels.bay`; `shop()` locks every `up:` tile without it (≈ l.133) | the Upgrades tiles unlock; **the building on the planet is still a flat drawing (`hq.draw`, 2D): FAULT, replaced by `base-station.glb` in push 2** | rts.mjs, shop-taps.py |
| Gun Tower (18/35/60) | shoots repo men and raiders | `colony()` fires an auto shot at foes within 260 (≈ l.395) at `1.4 - .25*guns` s, dmg `4+2*guns` | auto bolts leave the planet; **tower is a drawn red ball: replaced by `defence-turret.glb`** | rts.mjs |
| Shipyard (28/45/70) | a guard ship, bigger ships to buy | `launch()` a guard drone per level; opens the `ship:` tiles | guard ships circle the planet (guard.glb); **yard is a drawn shape: replaced by `colony-station-v2.glb`** | rts.mjs, guard-drone.py |
| Upgrade planet (40/90) | opens the next tier | `levels.stage + 1`, `p.r += 7` | the planet is bigger, the card says Town/City; 3D planet grows | rts.mjs |

## Ship upgrades (6, Engineering Bay)
Each tile now says `was > now` (hq.render, `upLine`). Steps measured in `checks/upgrade-steps.mjs` (every step at least 5.5%, turn 3.5%): shield and energy 17-25% per step, damage 12-15%, fire 9-12%, speed 18% (tier 1) and 7-12% (tier 2/3; a bigger rise made the third ship maxed in under 10 minutes, checks/pace.mjs); turn stays inside the refit rules (4-18%).
| Upgrade | The sim does (`stats()` l.55) | The player sees | Test |
|---|---|---|---|
| Shield | `shieldMax` +25% of base per step | tile `40 > 50`; **permanent bubble round the ship in 3D, thicker per step (view3d `bubble`)** | upgrade-steps |
| Energy | `energyMax`, `energyRegen` +25% per step | tile `100 > 125`; the ENERGY bar is longer, the laser runs longer | upgrade-steps |
| Speed | `accel` by mark `AGILE` | tile `100% > 118%`; **flame is 35% longer per step** | upgrade-steps |
| Turn | `turnRate` by mark `AGILE` | tile in %; NOTHING PERMANENTLY SEEN yet (side thrusters planned) | upgrade-steps |
| Damage | `damage` +15% per step | tile in %; bolts hit harder (rocks break faster); bigger bolts planned | upgrade-steps |
| Fire | `cooldown = .28/(1+.15*v)` | tile in %; shots come faster | upgrade-steps |

## Ships (shop `ship:`; Shipyard needed, stage Town/City)
| Ship | The sim does | The player sees | Test |
|---|---|---|---|
| Rustbucket (start) | hull 60, one bolt | block ship in 3D | - |
| Skimmer | hull 95, twin bolts, faster | **the block ship of that class has fins/other palette (ship3d.js)**; moment of change planned | cam-ab |
| Bruiser | hull 135, heavy slug, tough | block ship, wider hull | cam-ab |
| Gunfan | three-way fan | barrels on the wings | cam-ab |
| Tin Fortress | hull + hold 44 | wide ship with armour blocks | cam-ab |

## Worlds
| Thing | Says | The sim does | The player sees | Test |
|---|---|---|---|---|
| Captured world | "yours: +6 a minute, gun world" | `colony()`: `INCOME` 0.1 gems/s into your bank (×2 rich mine), event `income` | "+3" rises over the world, the CARGO line shows "+N A MIN" | world-pay.mjs |
| Rich mine | pays double | income ×2 | +12 a minute on the card | world-pay.mjs |
| Gun world | a tower from the start | `levels.battery = 1` when you take it | tower bolts leave that world | world-pay.mjs |
| Dock world | one guard ship more | `levels.yard = 1` + `launch()` | a guard ship circles it | world-pay.mjs |
| School world | ship upgrades 25% cheaper | `school()` in `shop()` | tile prices drop (6 to 5) | world-pay.mjs |
| Taking a world (solo) | "18 MORE GEMS TO TAKE IT FROM VESK", cargo and bank shown apart | stay over it 1 s (`DWELL`), then cargo pays, then after 1 s with an empty hold (`BANK_WAIT`) the bank; the price stands still from your first gem and is never over 40 (`TAKE_MAX`); what you paid is kept for the whole match; letting go near it stops any ship on it (`brake`) | big counter, ring in your colour, "OVERDRAFT IS YOURS" with a burst; leaving half paid: "Not yours yet: 18 more gems. Your 12 are kept." | take-world.mjs |
| Countdown against you (solo) | "VESK HOLDS 5 WORLDS. TAKE 2 BACK" | every world you take from the leader puts 45 s back on his countdown (`BACK`, never above 4 min); under 4 worlds it stops | banner with the true number, his worlds ringed red on the radar, the nearest with its price, "COUNTDOWN STOPPED" | take-world.mjs |
| Building on a captured world (solo) | BUILD works on every planet you own | `siteOf()`: the shop is that of the world you are parked at: towers and shipyard guards stand there, ship upgrades, ships and bots as at home; locks (bay, Town, City, shipyard for ships) are read from home; the bay and the planet's growth are sold at home only | the panel is headed with that world's name; the tower stands on it and shoots | take-world.mjs |
| Home | gems you fly here are banked | `stepWorlds` unload to `bank` | BANK count, BUILD | rts.mjs |

## Tech (labs, multiplayer rules; solo `w.rts` does not use them)
Magnet gloves, Duct-tape shields, Bunk beds, Questionable fuel, Thrift batteries, Unpaid overtime, Fine print (`TECH`, l.25): research is paid by `pop` of owned worlds with a lab, and a lab can only be built in the older automatic mode. **In solo (`w.rts`) there is no lab: NOTHING SEEN / NOT REACHABLE. Decision needed: leave them to the online mode, or put them in the shop as a "Tech" group.**

## Enemies
| Enemy | Says | The sim does | The player sees | Test |
|---|---|---|---|---|
| Repo men (rent day) | "Shoot them before they land" | `stepRent`: waves from `RENT.first` (not before the first delivery); landing takes the world | red markers, banner, arrow home | rent-day.mjs |
| Rival captains (bots) | hold 4 worlds to win | `stepMatch`: hold 4 min, last 3 min, from minute 10 | banner "VESK HOLDS 4 WORLDS", arrow to the nearest | match-length.mjs |
| Guard drones | defend a world | follow `launch()` | small ships around the planet | guard-drone.py |
| Asteroids | shoot for gems | `stepRocks`/`carve`; rocks break into gems | gem-bearing rocks | gem-collect.mjs |

## Open faults found while writing this table
1. Turn: no permanent sign (side thrusters planned).
2. Tech: unreachable in solo.
3. New-ship moment (hull flies into the dock, name and guns on screen for 2 s): not built.
4. The building art on the planet (`hq.draw`) is 2D canvas shapes: replace with the models.
