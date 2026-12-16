# Broke Astro Miner: polish list

RJ, 2026-12-16: "in the Star Blast, the asteroids have smiley faces on them. I don't think that's funny. We just remove that, and maybe make the camera angles like way cooler, because we have some high res models on the ships, but you never see them ... we'll try to kind of A or B it until we get it locked down. But it's looking very basic as a top-down shooter ... maybe you can just start off like a little intro, or there's going to be another mode where you go to gunner mode, where you switch to gunner. We tried doing this before and it was terrible, but let's maybe try it again."

## DOING

## NEXT
- [ ] cam-b-phone - RJ tries camera B and the gun on his own phone and says which camera wins - done when he has picked, or said what is wrong with B
- [ ] gunner-online - the gun is solo only: the shared arena's server drops the gun angle - done when server/arena.js passes `gun` through, the worker is redeployed and the button shows online
- [ ] 3d-planets - in camera B the planets are the old sprites facing the camera and do not turn - done when they are their Meshy models

## DONE
- [x] gunner - GUNNER button (key V), PILOT to get out: over-the-gun view with the pulse cannon model on the ship's back, drag or mouse to aim, the ship flies itself; solo only (checks/gunner.py)
- [x] intro-close - PLAY opens close on the 3D ship, circles it and pulls out into whichever camera is on (about 4 s, a tap or key skips, the solo match waits; checks/intro-close.py)
- [x] cam-ab - CAMERA switch (TOP / 3D, key C, ?cam=a / ?cam=b, remembered): B is a low camera behind the ship, drawn with the same CC0 Meshy models as the sprites (checks/cam-ab.py)
- [x] no-faces - the rocks' painted faces are gone (checks/no-faces.py)

## The gunner that was tried before, and why it was bad
Read from git history (the old Star Fighter, 13 July to 5 September 2026: 4028455, f18b935, 9f3a57b, 61e0c0c, ad8b60d, 5ed60e2, 9cd1bdb) before building the new one.
1. It was a window laid over the game, half the screen (800x540 of 1600x900), so you watched two games at once. It was switched off with RJ's words "deprecate rear gunner window ... I can't see what's going on". New: the gun is the whole screen.
2. Nobody flew the ship while you shot. Your mouse was locked into the turret and the ship drifted on. New: an autopilot flies.
3. It was mouse-only: click to man it, pointer lock, right-click to get out, resize grips, and a warning for when the aim ran off the panel. New: drag anywhere or drag FIRE, one GUNNER / PILOT button.
4. It only made sense backwards, and firing it switched the front gun off. New: one gun, it turns all the way round, it is your real gun.
5. There was nothing to look at: the ships were a 6-vertex dart and boxes, and the turret was a shape built in code that loomed in the view. New: the Meshy ship with the Meshy pulse cannon on its back.
6. Its damage was never settled: the beam version killed a player in 0.32 s once the AI had it. New: same bolts, same damage, same energy as flying; only the direction is yours, with a light aim assist.
