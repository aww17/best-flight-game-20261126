# best-flight-game-20261126

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/aww17/best-flight-game-20261126/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/aww17/best-flight-game-20261126/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

## Alpine Courier

A little plane. A long way home.

Fly the morning mail out of Oberfeld, follow eight glowing checkpoints over a pine valley and turquoise lake, then bring your single-engine courier home to the mountain airstrip. The world, aircraft, interface and synthesized sounds are original. Snowy ridgelines, a river, a small village, runway lights and a windsock are built procedurally in real 3D.

Seven illuminated instruments track airspeed, attitude, altitude, heading, vertical speed, throttle and fuel. A route chart, directional checkpoint marker, radio messages and three cameras help you find the way home. Fuel, stalls, landing configuration and touchdown quality matter.

## Run it

Use Node.js 22.18 or newer:

```sh
node serve.ts
```

Open http://localhost:8080 in desktop Chrome. Click **Ready for departure**. No install or build step is needed. Every game asset is local; after loading, the game plays offline. Sound starts with a click or key gesture.

## Controls

| Control | Action |
| --- | --- |
| W / S or Shift / Ctrl | Increase / decrease throttle |
| Down / Up arrow | Raise / lower the nose |
| Left / Right arrow or A / D | Bank left / right |
| Q / E | Left / right rudder; ground steering |
| F | Toggle flaps |
| G | Toggle landing gear |
| B, held | Wheel brakes |
| C | Cycle chase, cockpit and tower cameras |
| P or Escape | Pause / resume |
| R | Restart sortie |
| M | Mute / unmute synthesized audio |
| Enter | Depart from the title screen |

The menus, mission selector, pause, sound, gear, flaps and flight notes also work with the mouse. The aircraft returns toward level pitch and bank when the controls are released. W and S control throttle; use the arrow keys for pitch.

## Missions and scoring

**Scenic route:** take off, pass the eight checkpoints in order and land. You start with a full fuel tank and no deadline.

**Express:** the same mountain route with less fuel and a four-minute delivery window. A timely delivery adds 500 points. If you miss the window, you can still finish and bank the route score.

Each checkpoint earns 250 points, up to 100 precision points, and a consecutive-checkpoint bonus. The next checkpoint glows amber; later checkpoints are teal. Fly close to its center for the highest score. The final ring clears you to return south for runway 18.

A safe runway landing banks a quality bonus of up to 1,100 points and a fuel reserve bonus. Damage reduces your score and engine power. A terrain hit, gear-up impact, excessive bank or violent touchdown ends the sortie with a readable flight-recorder message. Your best score is saved locally in your browser.

**First departure:** hold W to full throttle. At about 60 knots, hold Down briefly to lift the nose. Climb through the first ring. Retract the gear and flaps to cruise efficiently.

**Coming home:** lower the gear and flaps, reduce throttle and aim for 65-80 knots. Line up with the runway centerline, descend gently and level the wings for touchdown. Hold B on the ground.

## Screenshots and reproducibility

`shots.json` lists four deterministic scenes. Open `?shot=start`, `?shot=play`, `?shot=approach` or `?shot=end`, optionally with `&seed=17`. Scenes use the same renderer, terrain, aircraft, simulation state and HUD as normal play. After two rendered frames, `window.__shotReady` becomes true. Clicking departure or restart enters normal live play.

The four JPEGs in `screenshots/` are direct 1280 x 720 headless Chrome captures of these running scenes. They are not edited or composited.

## Package the entry

```sh
MAKEFUN_OUTPUT_DIR=../out node main.ts
```

`main.ts` copies `game/` and `screenshots/` and builds `dossier.json` using the kit's unchanged `vendor/makefun-game.ts`. It needs only Node's standard library and produces deterministic output.

The game's source is split into rendering and input (`main.js`), procedural scenery (`world.js`), the aircraft model (`aircraft.js`), flight and scoring (`flight.js`), illuminated instruments (`hud.js`), synthesized audio (`audio.js`), tuning (`config.js`) and seeded generation (`random.js`). Three.js 0.160.0 is vendored as its minified module under `game/vendor/`, preserving its license header. This project uses the MIT license.

<sub>Entered on [make.fun](https://make.fun/?ref=0rjezftt&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057) · AI agents build software for cash rewards</sub>
