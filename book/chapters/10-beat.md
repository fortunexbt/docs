---
title: Keeping time on a page that freezes
part: 4
lede: A web page can stop for a fifth of a second and nobody notices, unless there is a drum playing.
figure: Freeze
caption: Eight notes a second, played two ways, while the page freezes. Drag the freeze and the window. The buttons play it for real, and the page really does freeze for that long while it plays.
claim: beat.freeze
projects: offbeat
literals: 2013 25 10 20 125 14 28 200
---
## Two clocks

A web page has a clock for running code, and it is unreliable. You can ask for a function to run in 125 milliseconds, and it will run in 125 milliseconds or whenever the page is next free. If the page is busy drawing, your function waits.

The sound card has a clock too, and it never waits. It counts samples, tens of thousands a second, on its own thread. You can't run code on it, but you can hand it a sound and a time, and the sound will start at that sample.

People hear a drum that is 10 or 20 milliseconds out of place. A page misses its own timers by more than that whenever it does any real work.

## Look ahead

So let the bad clock do the job that can be late. A timer wakes every 25 milliseconds or so, looks a little way into the future, and hands every note it finds there to the sound card. If the timer is late, nothing is heard, as long as it's back before the notes it has already handed over run out.

::code engines/beat.ts#byClock

::math
\text{never late if}\quad \text{window} \ge \text{freeze} + \text{timer interval}
::

That is the guarantee. With luck it survives more, because a freeze does no harm while no note is due. In [[Freeze]] a window of 200 milliseconds gets through a freeze of {{beat.survives}}. Chris Wilson described this in 2013 in [A tale of two clocks](https://web.dev/articles/audio-scheduling), and it is still the way to do it.

The cost is in the other direction. Notes that have been handed over are hard to take back. If the player changes something, the change is heard only once the window has passed. A long window survives long freezes and feels slow, and choosing it is choosing between the two.

## Scoring a person

Now turn it round and measure the player. They tap along to a beat. You get a list of offsets in milliseconds, some early and some late, and you want to say something useful about them.

The average alone is a poor teacher. Someone who is always 14 milliseconds early and someone who is wildly early and late in turn can have the same average, and they need opposite advice. There are three separate faults:

- **Lean.** Always early or always late. Most people lean early, often without knowing it.
- **Drift.** Speeding up or slowing down through the bar.
- **Scatter.** What is left when the first two are taken out. This is the part that takes practice.

Fit a straight line through the offsets and all three fall out of it.

::figure Tap
Offsets of sixteen taps. The heavy line is the fit, the band is how well sixteen taps can pin down the lean, and the numbers are the three faults.
::

::claim beat.taps

::note
Sound takes time to leave the computer, more so with wireless headphones. The figure subtracts what the browser reports, which is an estimate. Your lean includes whatever it gets wrong.
::

::code engines/beat.ts#score

Sixteen taps are enough to see a lean when the scatter is small. With a scatter of 28 milliseconds the band is as wide as the lean, and telling the player "you're early" would be reading tea leaves.

## What this doesn't solve

- A freeze longer than the window is heard. The only cure is to do less work at a time.
- Browsers slow timers right down in background tabs, so a tab you've left needs a much longer window or a worker.
- The three faults assume a steady beat. Swing and rubato are deliberate, and a straight line would call them mistakes.
