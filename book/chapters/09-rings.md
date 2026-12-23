---
title: Trading in rings
part: 3
lede: You have wheat and want copper. Whoever has copper wants coffee. Nobody can trade, and all three of you can.
figure: Rings
caption: Nine traders, each with one lot. A thin arrow shows a lot its receiver would accept, and heavy arrows are the trades chosen. Drag the handle to allow longer rings. Click a trader to make them fail to deliver.
claim: rings.pairs
projects: barter
literals: 1974 512
---
## The coincidence

A swap needs two people who each hold what the other wants. That is a strong condition. If any lot suits any trader with chance $p$, a given pair can swap with chance only $p^2$. For most goods $p$ is small and $p^2$ is hopeless.

Money solves this by letting everyone sell to anyone. Where money can't be used, for lack of dollars, by law, or because the thing being traded is a kidney, there is another way. Look for a ring: you give to me, I give to her, she gives to you. Each trader needs only one person who wants their lot and one lot that they want, and those can be different people.

## Choosing the best set

Each trader has one lot, so the rings that are chosen can't share anyone. The question is which rings to choose so that most traders get something. With pairs only, this has been solved efficiently since the sixties. With no limit on length, it is a matching problem and easy as well. In between, with rings of at most three or four, it is hard: no quick method is known that always finds the best.

For nine traders there's no need to be clever. There are 512 possible groups, and the best answer for a group either leaves its first member out or puts them in one of their rings.

::code engines/rings.ts#clear

It works through the groups from smallest to largest and looks up smaller answers instead of working them out again. Real kidney exchanges have hundreds of pairs, and they use integer programming to do the same thing.

## Why not one enormous ring?

Because people fail. A ship is late, a buyer goes bankrupt, a patient falls ill. If one trader in a ring drops out, the one behind them gets nothing and has no reason to deliver, and so on all the way round. A ring of $k$ traders who each fail with chance $q$ completes with chance

::math
(1 - q)^k
::

so a ring of $k$ is worth $k(1-q)^k$ expected deliveries. A longer ring serves more people if it works, and it works less often.

::figure Failure
The share of traders served when rings are limited to each length, choosing rings by what they are expected to deliver. Averaged over forty made-up markets of nine. Drag the failure rate.
::

::claim rings.fail

This is much of the reason why kidney exchanges mostly run short cycles. The other part is that everyone in a ring has to go into surgery at the same time, so that nobody can take a kidney and leave.

::note
A pledge that can be taken and sold, called collateral, is the trading answer. Barter's journal follows a trade through pledge, inspection and delivery so that each step has something behind it.
::

## If everyone ranks the lots

The model above has traders say yes or no to each lot. If instead each ranks all the lots, there is a beautiful answer from [Shapley and Scarf in 1974](<https://doi.org/10.1016/0304-4068(74)90033-0>), who credit it to David Gale. Everyone points at the owner of their favourite lot. Follow the pointing and you must come round in a ring, because there are only so many people. That ring trades and leaves. The rest point again.

::code engines/rings.ts#topTradingCycles

Nobody can do better by lying about what they want, and no group can walk off and do better among themselves.

## What this doesn't solve

- One lot each, all worth the same. Real lots differ in size and price, and rings then need cash on the side to balance.
- A trader's failure is independent here. In a real crisis they fail together, and that is when it matters.
- The best set for the group can leave you out. Being efficient and being fair are different questions.
