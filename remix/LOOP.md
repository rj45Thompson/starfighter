# Remix loop (RJ 12-14: "cross Master of Orion 2 and [Starblast] into one game ... it should not stop")

An ORIGINAL game: own name, ships, art, levels, text and music. Genre mechanics only; never another game's names, art or text.
The old Star Fighter is kept on branch archive/starfighter-v1: do not change it. Work only in remix/ on branch remix.
Reference notes: ../STARBLAST_REQ.md, ../STARBLAST_USE_CASES.md (mechanics only). Meshy models: free CC0 only, no credits without RJ's OK.

One tick = one requirement:
1. `python driver.py next`. Write its check in checks/<id>.mjs: it drives sim.js (pure, seeded, no DOM) and measures the rule in numbers.
2. `python driver.py red <id>` must fail. Build it in sim.js (rules) and index.html (drawing and controls). `python driver.py green <id>`.
3. Play it in headless Chromium at 844x390 (touch) and 1280x640; look at the screenshot; fix what looks broken.
4. Commit on branch remix. One line in LOG.md.
Every fifth tick: a fresh reviewer subagent plays it and adds what is broken or sloppy as new items (`driver.py add`).
When the list is empty, the reviewer refills it (balance, feel, sound, menus, PC and phone detail levels): the loop does not stop on its own.
Never without RJ: push, publish, deploy, post, spend credits, touch keys. Needs RJ? `driver.py block <id> "why"` and take the next.
