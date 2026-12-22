---
name: gamedev-craft-recovery
description: "Build or design checkpoints, retries, respawns, fail-forward outcomes and cutscene skips. Use when players lose too much progress or a scripted sequence can leave them stuck."
---

# Recover from failure without losing the point

**New sequence.** Decide what failure should teach or cost. Choose among a local retry, a deliberate run reset, an alternate story outcome or a rescue. In a game about permanent loss, preserve that promise. In a scene about trust, a companion catching the player can be the payoff.

**Existing sequence.** Reproduce the failure from a clean checkpoint. Time the path from losing control to the next meaningful decision. Separate loading, repeated dialogue, safe travel and actual challenge. Identify the last known valid state and who owns restoration.

## Build it

The starting points below come from released games. Treat each number as a default to tune against your own measurements, not a target.

- **Two checkpoint kinds.** In a checkpoint-based action game, an explicit checkpoint saves and refills. Invisible markers count only while the player stands on stable ground, never behind the current checkpoint and never past an unfinished gate. Save gains on the character at once and story state at the last checkpoint.
- **Short return.** About one second from death to control: fade to black, reset the world and snap the camera at the midpoint, fade back in, then hand back control. In a fall zone, remember a ledge once the player has stood on it for about 0.25 seconds, and return them there after a long fall.
- **Party wipe.** Wake everyone at the checkpoint with a minimum of health, consumables and resources, and clear cooldowns. Keep killed enemies dead, return survivors of an unfinished fight to their posts and let a boss skip its entrance. In shared play give a fallen player a revive window, about 20 seconds, while a teammate stands.
- **Scripted waits.** Hold to skip, about 0.9 seconds, and ignore presses in the first second or so, since the press that started the scene may still be held. Sync a film clock to its music. Refund a costly action that was interrupted before it took effect. Give each area a reset routine for puzzles after a fall or load.

When asked to implement, make the smallest change that works and add these deterministic cases as automated tests if the project has a test runner: a fall, a quit or a save at every step of a sequence still returns the player to a playable state. Then run the checks in the last section and return the change with its evidence.

## Model the exits

1. List persistent facts, temporary state and resources that must reset together. Capture a safe pose or board state with the correct keys, collision, camera and objective. Avoid saving during forced movement or unavoidable damage.
2. For each scripted wait, identify its completion signal, cancellation and fallback. Apply a bounded wait to dependencies that can fail. Respect deliberate pauses, player choices and accessibility timing. Use the appropriate clock.
3. Route normal completion, skip, timeout and disconnect through an explicit outcome. Guard grants by durable event identity. Stop stale callbacks, release camera and input ownership and restore the correct music and HUD. A fallback may retry or return to safety rather than awarding success.
4. In shared play, have the authority resolve the outcome once and let late clients consume that result.

## Try to break it

Skip before, during and after a state change. Drop the signal, deliver it twice and reload at the nearest save. Try repeated failure and a second participant where supported. Verify valid control, progress, reward count and a playable next action. Return an exit table, measured retry cost if available and any unverified paths.
