# Broke Astro Miner: polish list

RJ, 2026-12-16: "in the Star Blast, the asteroids have smiley faces on them. I don't think that's funny. We just remove that, and maybe make the camera angles like way cooler, because we have some high res models on the ships, but you never see them ... we'll try to kind of A or B it until we get it locked down. But it's looking very basic as a top-down shooter ... maybe you can just start off like a little intro, or there's going to be another mode where you go to gunner mode, where you switch to gunner. We tried doing this before and it was terrible, but let's maybe try it again."

## DOING

## NEXT
- [ ] gunner - done when a button puts you on a gun on the ship, you aim and fire, and the ship flies itself

## DONE
- [x] intro-close - PLAY opens close on the 3D ship, circles it and pulls out into whichever camera is on (about 4 s, a tap or key skips, the solo match waits; checks/intro-close.py)
- [x] cam-ab - CAMERA switch (TOP / 3D, key C, ?cam=a / ?cam=b, remembered): B is a low camera behind the ship, drawn with the same CC0 Meshy models as the sprites (checks/cam-ab.py)
- [x] no-faces - the rocks' painted faces are gone (checks/no-faces.py)
