# Star Fighter and Broke Astro Miner polish list

## DOING

## NEXT
- [ ] bam-fire-laser - FIRE and LASER on a phone are radial-gradient circles - UI standard - done when they are drawn hull buttons with a pressed state
- [ ] sf-first-flight - Star Fighter (the big one) has not been played cold by this loop - done when it has been flown from the title to a first reward on PC and its blockers are rows here
- [ ] sf-phone - Star Fighter is out of order on phones in the arcade - done when a phone player can take off, steer and shoot
- [ ] bam-start-wall - the start screen is three cards plus three more lines of rules before PLAY - a player reads a manual first - done when PLAY is reachable with only the three cards
- [ ] bam-credit-over-ships - on a phone the music credit box lies over the ship art - done when it sits clear of it
- [ ] bam-back-over-hud - on desktop the arcade's BACK chip sits on the gems-to-take line at the top left of a match - done when nothing in the match's HUD is under it
- [ ] bam-hint-plate - the how-to-fly message in a match is a soft rounded box - UI standard - done when it is a cut-corner plate
- [ ] bam-label-clipped - the home world's caption is crossed by a rock and the upgrade row - done when the caption stays readable

## DONE
- [x] bam-hud-cards - colony cards, the research card and the upgrade buttons have cut corners and a bolted bevel, with a pressed state
- [x] bam-ui-plates - Broke Astro Miner's PLAY buttons were gradient pills and its cards soft rounded boxes - now bolted hull plates and cut-corner frames (remix/ui/), with hover, pressed and focus states

## WAITING ON RJ

## FOR OTHER LANES
- remix/fit.js: its BACK chip is a rounded preset.

## TICK LOG
- 2026-12-16 first tick: bam-ui-plates. Checked: remix/sim.test.mjs; checks start-buttons, tap-sizes, card-text, pause-menu, phone-readable, menus start/hud/cards/overlays; frames at 1280x720, 915x412, 412x915. Not checked: the rest of remix/checks, online play, a real phone, Star Fighter itself.
- 2026-12-16 bam-hud-cards. Checked: sim.test.mjs, checks menus hud, menus cards, tap-sizes, phone-hud; a match started at 1280x720 and 915x412, frames read. Not checked: upright, online, a real phone.
