---
title: The same game twice
part: 4
lede: Save only the buttons a player pressed and you can rebuild the whole game, on any machine, years later. If one bit differs, you rebuild a different game.
figure: Replay
caption: A ship flown past two suns, recorded at 60 frames a second, and the same controls played back at another speed. The open ship is the recording and the solid one is the playback. The strip compares every bit of the two.
claim: replay.same
projects: loop-courier, solar-drift, terminal-starfield, fortunes-mod
literals: 30 60 144 IEEE 754
---
## Record the causes

A minute of a game, saved as the position of everything in every frame, is megabytes. Saved as the buttons pressed and when, it is a few hundred bytes. The rest can be worked out again, because a game is a calculation: the same start and the same inputs give the same result.

That makes the game easy to test. Loop Courier's tests play one shift at 30 and at 144 frames a second, with stalls thrown in, and [require the same score](https://github.com/fortunexbt/loop-courier/tree/c703b97). A replay is small enough to put in a link. A score can be checked by playing the game again. A bug that happens once can be made to happen every time. All of it rests on "the same result" meaning the same to the last bit, since in a game where things pull on each other small differences grow.

## Three ways it goes wrong

**The frame rate gets into the physics.** The obvious way to move a ship is to multiply its speed by the time since the last frame. On a machine at 60 frames a second that is many small steps, and on one at 144 it's smaller ones. Small steps and smaller steps give slightly different curves, and past a sun slightly different becomes a different orbit.

The cure is to run the physics on a clock of its own, always in steps of the same size. When a frame arrives, take as many steps as have come due and carry the remainder over.

```ts
owed += frame
while (owed >= tick) {
  ship = step(ship, inputs, tick)
  owed -= tick
}
```

**Decoration rolls the game's dice.** Random numbers in a game come from a formula with a starting number, so they repeat. Suppose the sparks behind the ship take numbers from the same formula as the gusts that push it. A faster machine draws more frames, more frames draw more sparks, and the gusts get different numbers. Nothing about the sparks matters, and they change the flight. Give the things that matter their own dice.

**The arithmetic differs.** Adding, multiplying, dividing and square roots are fixed to the last bit by a standard, IEEE 754. Sines and cosines aren't. Two browsers can disagree in the last place of `Math.sin`, which is enough. The engine on this page builds its own table of sines from operations that are fixed.

::note
Use the two rows of buttons under [[Replay]] to try the first two faults. With both cured, drag the frame rate anywhere you like.
::

## Finding where two runs part

When a replay fails you want the first moment at which it differs. Take a fingerprint of the whole state at regular moments, in both runs. Two runs of a fixed calculation that have parted never come back together to the bit, so there's no need to compare them all: look in the middle, then in the middle of the half that must contain the change.

::code engines/replay.ts#parting

For the {{replay.prints}} fingerprints here it takes at most {{replay.looks}} looks. For a million it takes twenty. With the frame time driving the physics, the two flights in the figure part after {{replay.parts}} seconds, long before the eye can tell.

::code engines/replay.ts#fingerprint

The fingerprint is over the raw bits. Printing the position to a few decimals and comparing that would say the runs agree while they're already on their way apart.

## What this doesn't solve

- A recording belongs to a version of the game. Change a constant and old recordings play a different game, so each one has to say which version it needs.
- Work split across threads can finish in any order, and adding numbers in another order gives another last bit.
- Checking a score by replaying it proves that the inputs give the score. It doesn't prove that a person pressed the buttons.
