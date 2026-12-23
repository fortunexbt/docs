---
title: Finding an author in the word “upon”
part: 2
lede: Two men claimed the same twelve essays. The words that give the author away are the ones he never thought about.
figure: Papers
caption: The Federalist Papers of Hamilton and Madison, each placed by which man's habits it is closer to. The numbered slips are the twelve both men claimed. Drag the handle to judge by more or fewer of the commonest words. Every paper is left out of the profiles it is compared with.
claim: style.words
projects: ghostwriter
literals: 1787 1788 1963 49 58 62 63 55 80
---
## Twelve orphans

In 1787 and 1788 Alexander Hamilton, James Madison and John Jay wrote a series of essays in New York newspapers, all signed Publius. Years later Hamilton and Madison each left a list of the ones he had written, and twelve were on both lists: numbers 49 to 58, 62 and 63.

Content can't settle it. Both men were arguing for the same constitution, to the same readers, in the same polite style. Vocabulary doesn't help much either, since a man writing about taxes uses tax words whoever he is.

The filler does help: *the*, *of*, *to*, *by*, *upon*. Nobody chooses these. They come out at a steady rate that differs from one writer to the next and hardly changes with the subject.

## One word

Hamilton wrote *upon*. Madison wrote *on*.

::figure Word
How often each paper uses one word, per thousand words. Every line is a paper and the triangles are averages. Choose a word.
::

::claim style.word

[Mosteller and Wallace](https://doi.org/10.1080/01621459.1963.10500849) built a careful statistical case on words like this in 1963, by hand and with an early computer, and gave all twelve to Madison.

One word is fragile, though. An editor could change it, and a forger certainly would. It also had to be found, by looking at papers whose author was known, and [the last chapter](/attempts) says what happens when you try many and keep the best.

## Many words, each saying a little

John Burrows's method, called Delta, uses all the common words at once. For each word, measure how far a paper's rate is from the average, in units of how much that word usually varies:

::math
z_w = \frac{r_w - \mu_w}{\sigma_w}
\qquad
\Delta = \frac{1}{n} \sum_{w} \left| z_w^{\text{paper}} - z_w^{\text{author}} \right|
::

Dividing by $\sigma_w$ is what lets small words speak. *The* is {{style.common}} times as common as *upon*, and without the division it would drown everything else. Then the paper goes to the author with the smaller $\Delta$.

::code engines/style.ts#judge

## Checking the checker

The papers with a known author are the test. Take one out, build both profiles from the rest, and see where it lands. At {{style.words}} words the method places {{style.right}} of {{style.of}} correctly. The one it gets wrong is No. {{style.wrong}}.

At that setting it gives {{style.madison}} of the disputed papers to Madison and No. 55 to Hamilton. Historians are confident that No. 55 is Madison's. Turn the number of words up to {{style.allFrom}} and it moves across. I could have opened the chapter at that setting and shown a perfect result. The tolerance under the claim is there so that you can see what the choice was worth.

::note
No. 55 is the closest call at almost every setting. In the figure it is the slip nearest the line.
::

Ghostwriter measures the same kind of habit in posts instead of essays: sentence length, punctuation, how a line opens. The purpose is different and the lesson carries over. Most of what it measures is something the writer never noticed doing.

## What this doesn't solve

- The method picks the closer of the candidates it's given. If somebody else wrote the paper, it still names one of the two.
- Habits change with age, with genre and with a co-author. Short texts don't show them clearly.
- It isn't evidence about a living person. A few hundred words of someone's posts are far too few, and the method can't say when it's out of its depth.
