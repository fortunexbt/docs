---
title: Why the wait explodes before you’re full
part: 3
lede: A team that is busy 80% of the time feels fine. At 90% everything is late, and nobody is working any slower.
figure: Queue
caption: Jobs arrive at random and one person does them in turn. The curve is the average number of jobs' worth of time each one waits. Drag the handle along it. The line above is a simulation at that load, so it wanders around the average.
claim: queue.busy
projects: queueglass
literals: 80% 90% 100% 50% 1961
---
## Being busy isn't the problem

Picture one person at a bench. Jobs arrive at random, and each takes a while. If jobs came like clockwork and took exactly the same time, the person could be busy 100% of the time and nobody would ever wait.

Real jobs bunch up. Two arrive together, or one takes three times as long as usual, and a line forms. The line shrinks only during the moments when the person would otherwise have been idle. At 50% busy there is plenty of idle time to catch up in. At 90% there is very little, and the next bunch arrives before the last is cleared.

::math
\text{wait} \approx \underbrace{\frac{\rho}{1-\rho}}_{\text{how full}} \times \underbrace{\frac{c_a^2 + c_s^2}{2}}_{\text{how uneven}} \times \underbrace{t}_{\text{one job}}
::

This is Kingman's formula, from 1961. $\rho$ is how busy you are, $c_a$ and $c_s$ measure how unevenly jobs arrive and how unevenly long they take, and $t$ is the time for one job. When arrivals are random it is exact.

::note
It explains why a team can go from fine to hopeless in a month without anyone doing anything different. Going from 80% to 90% busy is one more job in eight and more than twice the wait.
::

## Unevenness is the other half

The formula multiplies two things, and the second is the one people forget. With no unevenness there is no queue at any load.

::claim queue.uneven

So there are two ways to shorten a line. You can add capacity, which everyone thinks of, or you can make the work more even. Cutting large jobs into smaller ones and letting them in at a steady rate needs no extra people, and it lowers the other half of the formula.

## A line of steps

Most work goes through several hands. One step is slowest compared with what reaches it, and that one sets the pace for the whole line. Work piles up in front of it, and the steps after it wait with nothing to do.

::figure Line
Cutting, glazing and packing, with work arriving faster than glazing can take it. Choose a step to speed up and compare the two bars. The simulation gives each step its own dice, so changing one step leaves the luck of the others alone.
::

::claim queue.limit

Speeding up packing feels productive. The person packing finishes sooner and goes back to waiting. The only improvement that shows at the far end is one at the limit, and once that is fast enough, the limit moves to another step and the search starts again.

Finding it in real records is harder than in the picture. The step with the most work in front of it is a good first guess. It can be wrong when work is sent back or when one person covers two steps, so Queueglass replays the recorded work with one more unit of capacity at each step in turn and compares the results.

## Comparing two worlds with the same luck

To see what a change is worth you run the simulation twice, before and after. If each run rolls fresh dice, most of the difference you see is dice. Give every step its own stream of random numbers and use the same streams in both runs, and all the luck cancels. The difference that's left comes from the change.

::code engines/queue.ts#line

It's the same idea as [measuring in matched pairs](/pairs), done inside the computer, where the luck can be repeated exactly.

## What this doesn't solve

- The formula describes a long steady state. A Monday morning isn't one, and neither is a product launch.
- It gives an average. The unlucky jobs wait several times longer, and they are the ones people remember.
- Jobs here wait in order. Letting urgent ones jump the line doesn't shorten the average wait, it moves it to somebody else.
