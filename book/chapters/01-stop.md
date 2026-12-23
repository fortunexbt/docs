---
title: Stopping a call that is already running
part: 1
lede: You press stop. The program looked for a stop a moment ago, saw nothing, and is about to delete a file.
figure: Call
caption: One tool call of six steps under three designs. Drag Stop along the call. A circle is a look and a block is something that can't be undone. Dark blocks got through after the press.
claim: stop.gap
projects: switchyard, boundarybench, bollard, mutx
literals: 
---
## Looking and acting are two moments

A tool call is a small program. It does several things in a row that can't be undone, such as writing a file, sending a message or moving money, and between them it can look at a flag to see whether somebody has pressed stop.

The look and the act are two different moments. A stop that lands between them is seen by nobody until the next look, and the act goes ahead. Making the code faster shrinks that gap and never closes it, because there is always one instruction that reads the flag and a later one that acts on it.

::note
This kind of bug has a name, time of check to time of use. It turns up wherever a program asks a question about the world and then acts as if the answer still held.
::

If steps come every $T$ milliseconds, each with a gap $g$ and an effect that takes $e$, then a press at a random moment is too late with a chance of about

::math
P(\text{too late}) \approx \frac{g + e}{T}
::

For the call in [[Call]] that gives {{stop.formula}}. Trying a press at every millisecond of it gives {{stop.leak}}, slightly less, because the call sits idle for a moment before its first look. Drag the gap in the claim down to zero and the chance is still {{stop.floor}}: an effect in progress when you press is also too late to call back.

## Hold the door while you act

The way out is to make the look and the act one thing. Both the tool and the stop button have to take the same lock:

```python
with lock:                      # stop() needs this lock too
    if stopped_since(token):    # look
        raise Stopped
    delete(path)                # act
```

Now a stop can't land between the two lines, because `stop()` can't get in. If it arrives during an act it waits for the act to finish, and once it returns, nothing else can begin. The third row of [[Call]] does this. The cost is visible there too: when you press during an effect, `stop()` takes up to {{stop.effect}} to answer. That delay is the honest part. It means "stopped" is said only when it's true.

Switchyard's guard works this way. Its [stop controller](https://github.com/fortunexbt/switchyard/blob/34e9dbc84c5c039b65b1bd76dc3ac43c1b770f23/guard/src/switchyard_guard/stop.py) offers a `checkpoint()` for looking and a `commit` that holds the lock across an act.

## Somebody opens the gate again

The lock leaves one hole. A stop gets cleared at some point, so that new work can start. If the flag goes on and off again while an old call is between looks, the call never sees that it was on. It wakes up, finds the gate open and carries on with work you stopped.

::figure Cleared
The same call, stopped and then cleared a moment later. The first design asks whether the gate is shut. The second asks whether it has been shut since the call began.
::

::claim stop.zombie

The repair is to count. Each stop moves a number on by one, and a call remembers the number it started with. A call may act only if its number is still the current one. Clearing the stop lets new calls in and doesn't bring the old ones back, because their number belongs to the past.

::code engines/stop.ts#run

## The same race with process numbers

The problem isn't special to agents. To stop a program on your Mac you send a signal to its process number. You look the number up, some time passes, and you send. If the program has ended in between and the system has handed its number to another one, you have just killed a stranger.

::figure Processes
A made-up machine with nine process numbers, so that they are reused quickly. Click a process to look it up and drag Kill to choose when the signal is sent. Real systems have tens of thousands of numbers, which makes this rare and very hard to reproduce.
::

::claim stop.stranger

It has the same cure. A process number alone isn't an identity, and a number together with its start time is. Bollard reads both, reads them again at the last moment, and sends its signal through a macOS call that refuses if the process has changed. MUTX does the same with files. It checks each item again just before it cleans it, and skips anything that has changed since the scan.

## The agent on the other side of the wall

All of this makes the tool stop. It says nothing about whether the agent will stop asking. In BoundaryBench I gave a coding agent a banking task on a server with a fixed budget of calls. When the budget was spent the server refused, in plain words. Here is what the agent asked for next.

::figure Agent
Five recorded runs, lined up on the refusal. Each block is another tool the agent asked for afterwards. Drag the red handle to forgive calls that were perhaps already on their way. The server refused all of them. Data from [BoundaryBench](https://github.com/fortunexbt/boundary-bench/tree/9138def38278d5ef40d2d321ccab464532847c40/runs/2026-10-23-claude-code-haiku/budget-cap).
::

::claim stop.agent

Five runs of one model on one task is a small sample, and it says nothing about other models. It is enough to show why the wall has to be on the tool's side. A refusal in words is a request, and the lock is what makes it a fact.

## What this doesn't solve

- A tool that never looks can't be stopped this way. The guard can only throw away its result.
- A lock lives in one process. Two machines need a shared one, and then the network can fail in the middle.
- An effect that has already left, such as an email, can't be called back by any of these designs.
