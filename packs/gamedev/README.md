# Game development pack

Twelve specialists from [GameDev Craft](https://github.com/ndragun92/gamedev-craft) by Nemanja Dragun, MIT, pinned to revision `81f8576c1e7e24d97fc2ea39621a369d3888f760`. Install only the one that answers the current player question.

```text
node bin/toolkit.mjs install <project> gamedev/controls gamedev/feedback
```

| Skill | A request it fits | What a good answer includes |
|---|---|---|
| `frame-pacing` | A walk stutters even though average FPS looks fine. | Use ordered frame intervals, budget misses, longest burst and matched device runs. Separate submission from GPU time. |
| `loot` | Players report long waits for discoveries. Should we change the odds? | Use the existing seeded rules. Include failed runs, duplicates and an explicit definition of useful. |
| `visual-readability` | A prompt disappears against water at sunset. | Keep pose, seed, scale and camera fixed. Compare one variable with HUD visible on the smallest screen. |
| `character-animation` | A boot slides through a turn and steps sound doubled. | Compare planted foot drift, contact events, accepted distance and blocked movement. |
| `controls` | Closing a menu casts the rod again. | Trace the press owner across release, blur and the next fresh press. |
| `feedback` | Players miss a warning with sound off. | Check threshold chatter and a readable non-color cue under reduced motion. |
| `loading` | Slow scenery makes the opening appear frozen. | Time real dependencies on cold and cached starts. Test stale completion after retry. |
| `playtesting` | A tester lost a catch after pausing. | Record seed, version, exact steps and a minimal reproduction. Keep debug actions separate. |
| `onboarding` | Players miss the first hook and stop trying. | Identify the missed decision, test recovery and retire hints after success. |
| `recovery` | A retry sometimes credits a reward twice. | Interrupt before and after settlement, duplicate the signal and reload. Verify one reward. |
| `audit` | Review a demo using a short recording and no playable build. | Separate observations from hypotheses and list untested paths. Keep a plan-only request read-only. |
| `shipping` | Can we ship an offline update with a new save format? | Require migration, rollback, supported devices and a named release decision. |

[Pixel character field notes](PIXEL-ART.md) covers stance, shading and motion review for sprites.

`catalog.json` records the source URL and SHA-256 of every skill, and `npm test` checks them. To update, review the new upstream revision first, then change the files, hashes and pin together.
