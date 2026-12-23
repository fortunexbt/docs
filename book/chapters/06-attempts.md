---
title: The best of two hundred bad ideas
part: 2
lede: Try enough worthless strategies on the same prices and one of them will look brilliant. The question is how many you tried.
figure: Attempts
caption: Four hundred made-up strategies, each a year of random returns. Every dot is one of them and the heavy line is the best so far. On the right, the current best goes on into a second year it has never seen. None of them has any skill, by construction.
claim: trials.luck
projects: archon, hiring-radar
literals: 5% 0.001 2 1 51 52 252
---
## A ruler for luck

The Sharpe ratio divides a strategy's average return by how much the returns jump about. Over a year, 1 is respectable and 2 makes people sit up. A strategy that does nothing at all has a true Sharpe ratio of zero, and a measured one that is scattered around zero by the luck of that year.

Test one such strategy and you'll get something like {{trials.typical}} either way. Test two hundred and keep the best, and you have picked the luckiest. The expected best of $N$ worthless attempts, measured over $T$ days, is close to

::math
\mathrm{SR}_0 \approx \sqrt{\frac{252}{T-1}} \left[ (1-\gamma)\, \Phi^{-1}\!\left(1-\tfrac{1}{N}\right) + \gamma\, \Phi^{-1}\!\left(1-\tfrac{1}{N e}\right) \right]
::

where $\Phi^{-1}$ turns a chance into a number of standard deviations and $\gamma$ is Euler's constant. This is the benchmark from [Bailey and López de Prado's deflated Sharpe ratio](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=2460551), and it is the dashed line in [[Attempts]].

::note
The curve rises quickly and then slowly. Going from one attempt to twenty does most of the damage, and twenty is an afternoon.
::

## Prices it hasn't seen

The plain defence is to hold some data back. Choose the winner on one stretch of prices and judge it on another. In the figure the winner scored {{trials.seen}} on the year it was chosen on and {{trials.unseen}} on the next.

It works once. If the held-back year says no, and you change something and try again, that year is now part of the search. After fifty rounds it has been seen fifty times. Every look has to be counted, including the ones you would rather forget.

## Raising the bar

So count them, and let the count set the bar. Suppose you accept a 5% chance of being fooled. With one attempt, an idea passes if luck would do as well less than 5% of the time. With $n$ attempts, for the same overall chance, each one has to clear

::math
1 - (1 - 0.05)^{1/n}
::

::figure Cutoff
The bar against the number of attempts counted. An idea whose test gives 0.001 passes while the bar is above it. Drag the count.
::

::claim trials.cutoff

An idea with a result of 0.001 passes if it was the fifty-first attempt and fails if it was the fifty-second. Nothing about the idea has changed. That seems unfair, and it is the whole point: the evidence was always "one good result out of this many".

::code engines/trials.ts#cutoff

## Making the count honest

The arithmetic is easy and the count is where people cheat, usually without meaning to. The defence is to write each attempt down before its result exists. Archon does this for trading strategies. It registers a candidate's rules and counts the attempt before the main test runs, in [a journal of the kind chapter three describes](/chain). Its [public verifier](https://github.com/archonHL/archon) works the bar out from the count, and the engine on this page gives the same numbers as the verifier's at 51 and 52 attempts.

Hiring Radar has the same problem without prices. A rule that predicts which roles a company will hire looks better the more rules you try against the same companies.

## What this doesn't solve

- The formula assumes attempts that are independent. Two hundred small variations of one idea are fewer than two hundred attempts, so the bar comes out too strict.
- It assumes returns without memory or wild days. The engine corrects for skew and fat tails, and real markets still find other ways to surprise.
- No correction helps with attempts nobody recorded.
