---
title: How this book checks itself
lede: Each claim is a small program. Before the manual is published, every one is run, and pushed until it breaks.
literals: 
---
## What a claim is

A claim has three parts: a sentence with gaps in it, the engine that fills the gaps, and a test of the words. When you drag a red number the engine runs again, so the numbers in the sentence are always right. The words are the part that can turn out wrong. They stay as I wrote them, and when the test fails they are struck through and the page says what is true instead.

The bar under a claim comes from running the test at every step of the red number's range. Solid is where the words hold.

## What has to pass before publishing

- Every claim is true as printed.
- Every claim can be made false by something the reader can move. If nothing could break it, it isn't saying anything, and the build stops.
- Every claim's wording and its breaking points match the copy that was last read by a person. If a change to an engine moves either, the build stops and shows both versions.
- No figure is typed into the running text. A number has to come from an engine, or be on a short list of fixed facts for that chapter, such as a year.
- Every project on fortunexbt.com has a page here, and no page names a project that is gone.
- Every link answers.

## Does it catch mistakes?

A check that has never failed proves little, so I broke the engines on purpose. A script makes one small change to an engine at a time, such as turning a plus into a minus or a less-than into a less-or-equal, and asks whether the claims notice. The ordinary tests get the same changes, for comparison.

::mutants
::

Some of the changes that nobody caught make no difference to any result, and no test could catch those. Others are real gaps. They are all listed in [the results file](https://github.com/fortunexbt/docs/blob/main/data/mutants.json), with the line that was changed.

## What this can't do

- It checks that a sentence follows from its engine. An engine that is a poor picture of the world gives true sentences about the wrong thing. Each chapter ends with a list of what its engine leaves out.
- The range of each red number is my choice. A claim can hold everywhere on its bar and fail just past the end.
- With several red numbers, each is moved on its own while the others stay put.
- Words outside the claims are ordinary prose. I checked them the ordinary way.
