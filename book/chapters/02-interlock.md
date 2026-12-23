---
title: Making the accident impossible to ask for
part: 1
lede: A railway signalman can pull any lever at any time, tired or distracted, and the trains still don't meet. The safety is in the metal between the levers.
figure: LeverFrame
caption: Two tracks, one crossover and three trains. Lever 1 moves the points and levers a to f each clear a signal for one route. Pull anything. A red handle will move and a pale one is held. Take a rule out below and play the accident it was preventing.
claim: interlock.proof
projects: switchyard, mutx, ambient-relay
literals: 1 a b c d e f P Q E1 E2 W1 W2
---
## Rules people follow, and rules that can't be broken

There are two ways to keep trains apart. You can write a rule book and train people to follow it. Or you can build the lever frame so that the wrong lever doesn't move. Railways tried the first for decades and then built the second, called interlocking, because people who know the rules perfectly still pull the wrong lever at four in the morning.

Software usually starts with the rule book: a line in a prompt, a warning in a comment, a confirmation box. All of them depend on somebody being careful at the right moment.

::note
A confirmation box is a rule book too. After enough of them, people click yes without reading.
::

## Four rules are enough here

The frame in [[LeverFrame]] enforces four things.

- **Conflict.** Two routes that share any section can't be set at once. The same goes for a train offered by the next signal box when one of ours is coming the other way.
- **Occupied.** A route can't be set into a section with a train in it.
- **Points.** The points can't move while a route is set over them or a train is standing on them.
- **Approach.** A signal can't be put back to stop to free the levers once a driver has accepted it, because the train is already too close to stop.

The first three are what most people would guess. The fourth is about time. The signalman sets a route, changes his mind and sets another, and each of those is allowed. But a driver has already seen the first signal and is coming, so the frame has to remember that it was shown.

## Trying everything

How would you know that four rules are enough? Testing a few busy days would show nothing. The state of this junction is small, though: the points lie one way or the other, some levers are pulled, and each train is somewhere. So the computer can visit every arrangement that any order of moves could ever reach, and look for two trains in one section or points moving under a wheel.

::code engines/interlock.ts#search

It starts from the empty junction, tries every move, then every move from each result, and never visits an arrangement twice. If it runs out of new ones without an accident, no order of moves leads to one. That is a proof about this model, by exhaustion.

With all four rules it stops after {{interlock.states}} arrangements and finds nothing. Take out any single rule and it finds an accident, and because it works outward one move at a time, the first accident it finds is a shortest one. The shortest takes {{interlock.shortest}} moves, and none takes more than {{interlock.longest}}. So each rule is needed and the four together are enough. When I first wrote this figure the search showed me that one of my rules did nothing, because a second check elsewhere was already doing its work.

## Refuse by default

There is one more habit to take from the lever frame. When a wire breaks or a bulb fails, a signal shows stop. The safe state is the one it falls into when something is missing, and going ahead takes positive evidence.

Switchyard gives an agent's tools the same shape. Nothing is allowed until a policy grants it, and a rule that crashes counts as a refusal. Ambient Relay answers in one allowed channel and drops everything else before it looks at the words. MUTX has to turn it round. For a tool that deletes files the safe state is to keep them, so it skips what is protected, changed or busy, and what couldn't be rebuilt goes to the Trash instead of vanishing.

## What this doesn't solve

- The proof covers the model, and the model has one junction, three trains and no broken rails. A fault nobody put in the model is a fault the search can't find.
- Real interlockings have far more states than anyone can list. They are checked with solvers that reason about sets of states at once.
- A frame enforces the rules it was given. It has nothing to say about whether the train should run.
