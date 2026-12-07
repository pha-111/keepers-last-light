# keepers-last-light

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/pha-111/keepers-last-light/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/pha-111/keepers-last-light/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

**The Keeper's Last Light （守塔人的最后一盏灯）** — a 3D point-and-click adventure in a lighthouse lamp room at dusk. The fog is coming, the great lamp is dark, and old keeper Bram is handing the lighthouse to his apprentice Wren tonight. Oil the lamp, feed the thieving gull Pip a fish to win back the brass key, unlock the sea-chest for the spare lens, light the three prisms in the order the logbook gives, and pull the lever to bring the light home. Bram remembers everything you do, and his advice changes with your progress.

Built with vendored three.js 0.160.0, original art and story, procedural WebAudio sound, and a full puzzle chain with an ending. No network requests: the game is plain static files under `game/`.

## Run it

```sh
node dev/serve.mjs 8901
# open http://127.0.0.1:8901/ — click a glowing hotspot to walk there and use it,
# click an inventory item to select it, then click the scene to use it.
```

## Play it

Click a glowing marker to walk Wren there. Click an inventory slot (or press 1–5) to select an item, then click a hotspot to use it. Talk to Bram — he remembers what you have done and his lines change as you progress. The three prisms light in the logbook's order: north red, east amber, south green.

---

<sub>Entered on [make.fun](https://make.fun/?ref=pha&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
