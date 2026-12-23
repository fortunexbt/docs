---
title: Measuring on a machine that won’t sit still
part: 2
lede: Run the old version, then the new one, and the new one is slower. The machine had warmed up in between.
figure: Drift
caption: Sixteen runs on a made-up machine that slows down as you test. B is truly 0.4 ms faster than A. Drag the right handle for the slowdown and the middle one to bend it, and pick an order below to see its runs. There is no noise here, so every error you see comes from the order.
claim: pairs.order
projects: minecraft-on-apple-silicon
literals: 0.4 M4 95% 1 3 5
---
## The order is part of the experiment

A laptop slows as it heats up. Another program wakes. The battery drops below a line and the clock with it. If you run all of A first and all of B second, whatever changed in between is charged to B.

The first repair people try is to alternate: A, B, A, B. It helps and leaves something behind, because every B still comes slightly later than its A.

## Turn every second pair around

Run A, B, B, A. The two A runs sit at the outside and the two B runs in the middle, so on average both happen at the same moment. If the machine slows in a straight line, the slowdown cancels completely. Say that each run costs $d$ more than the last:

::math
\frac{d + 2d}{2} - \frac{0 + 3d}{2} = 0
::

Real drift bends. A cold machine heats quickly and then settles, and against a bend A-B-B-A leaves a remainder. The same trick can be played again: follow each A-B-B-A with its mirror image, B-A-A-B. That order of eight cancels a straight line and a simple curve.

::claim pairs.bend

::note
Keep doing it and you get the Thue-Morse sequence, in which each doubling cancels one more power of the drift. Eight is as far as I have needed to go.
::

## A small difference and a real one

Cancelling the drift gives a fair estimate. It doesn't say whether the estimate is more than noise. For that you ask how much the answer would move if you had drawn slightly different measurements, and the simplest way is the bootstrap: draw from your own measurements again, with repeats, hundreds of times, and see how far the answer wanders.

There is a trap. The bootstrap assumes that each measurement is separate evidence, and the frames of a game aren't. If one frame is slow because the view is full of trees, the next one is slow as well.

::figure Flights
Two recorded flights through the same scene in Minecraft on an M4 with different shader settings. Above, the time of every frame. Below, the 95% interval for the difference in frame rate, resampling the frames in blocks of growing length. Data from [Minecraft on Apple silicon](https://github.com/fortunexbt/minecraft-apple-silicon-framework/tree/2d93a2c0121fdb031262427d67cfdab714bca24c).
::

::claim pairs.frames

Taken one frame at a time, the difference of {{pairs.gap}} FPS looks settled. Neighbouring frames are {{pairs.alike}} alike, though, so thousands of frames are worth perhaps a few dozen separate looks at the scene. Resample whole stretches and the interval swallows zero. The project's own rule comes from flying the same route again and again: runs of one setting differ by 1 to 3 FPS, so a gap under 5 is called a tie.

::code engines/pairs.ts#difference

## Say tie out loud

The table on the project's page would look better with a winner in every row, and some of those winners would change on the next run. So decide how large a difference has to be before you'd act on it, and write that down before you measure anything.

## What this doesn't solve

- An order can cancel slow drift. It can't cancel a jump, such as another program starting halfway through. Many short blocks spread that risk.
- If running A changes the machine for the B that follows, by filling a cache for example, no order fixes it. Leave a gap, or start fresh each time.
- All of this describes the machine that was measured. The interval says nothing about yours.
