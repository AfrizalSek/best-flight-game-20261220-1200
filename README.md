# ASHWING — every ring sheds the ash off your wings

[![rank](https://make.fun/badge/best-flight-game-20261220-1200/AfrizalSek/best-flight-game-20261220-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/AfrizalSek/best-flight-game-20261220-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![competition](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

Entry for the Make.fun bounty **Make the best flight game**: https://make.fun/bounty/best-flight-game-20261220-1200

## The game

Relief flying through volcanic ash fronts over Java, Bali and Lombok. Ash sticks to your wings — the heavier the ash load, the faster you sink. Every clean-air ring you thread sheds ash off the wings and builds your streak multiplier. At each weather front you make the call: land now with the cargo safe, or push through for bonus rings at a price in ash, hull, fuel or engine heat.

**24 missions × 3 modes × 5 aircraft × 4 fronts = 1,440 flights** · 78 rings · 8 volcanoes (Merapi, Kelud, Bromo, Semeru, Raung, Ijen, Agung, Rinjani) · 24 strips · 16 refits · 12 medals.

- Chase view over terraced fields, rivers, villages and smoking volcanoes, with a lit 7-gauge cockpit strip (airspeed, altimeter, attitude, heading, vertical speed, ash load, fuel) and altitude/speed/heading on the HUD.
- A target ring ahead on the flight path, a mission checklist, a route minimap and a fuel-reach marker on the terrain.
- Modes: Campaign (24 missions), Free Flight (endless rings), Storm Run (90 seconds, a front every 15 s).
- Refits change real flight numbers: ash build rate, hull damage, climb, fuel, braking, score.

## Controls

- ↑ / ↓ or W / S — pitch · ← / → — throttle · touch drag — pitch
- 1 / 2 — answer the front decision · Enter — fly · H — hangar · M — mode · P — plane
- Works in portrait and landscape, keyboard, mouse and touch.

## Run it

Static files, no network: open `game/index.html` in a browser, or hand the entry in with `node main.ts` (Node 22), which writes `game/`, `screenshots/` and `dossier.json` to the output directory.

Screenshots are real renders of the game's own code: `?shot=cover`, `?shot=map`, `?shot=storm`, `?shot=hangar`.

MIT licensed (see LICENSE).
