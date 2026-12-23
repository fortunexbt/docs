---
title: The row that counts everything twice
part: 2
lede: Add up a column that already has a total at the bottom and you get double the truth. Nothing crashes and nothing warns you.
figure: Senators
caption: Senators by department in Bolivia, from a real Wikipedia table. Pull the red handle down the column to choose how many rows to add. The last row is a total that the table's author put there for people.
claim: total.double
projects: tablebeam, fieldwork-plugins
literals: 1,808 3.0 0.1 0.2 0.3 50.4 0
---
## A table is written for people

People read a table with their eyes. They see a line above the last row, or the word Total, and know it isn't one more department. A program that adds up a column sees one more row. The answer is wrong by a round factor, and it looks exactly like a right answer.

This is common. Tablebeam's test of real questions on Wikipedia tables found that about half of the extra wrong answers from the usual tools [came from tables that carry their own total](https://github.com/fortunexbt/tablebeam/tree/ea4a268fd6dd3e4e4c8d403135841bd1ee8e0a54/eval). A program needs a way to notice such a row.

## Two kinds of evidence

The first is the label. If a cell says Total, believe it. That finds the row in [[Senators]] and misses the football table below, where the same kind of row is called Career.

The second is arithmetic. A total equals the sum of all the other rows, whatever it is called.

::figure Rule
Three real tables. The career row is found only by its sum. The council's total is found only by its label, because the published figure doesn't agree with its own rows. Tables from [WikiTableQuestions](https://github.com/ppasupat/WikiTableQuestions), CC BY-SA.
::

::code engines/table.ts#suspects

The council is the interesting one. Its rows add up to {{total.council}}, and the row marked Total says {{total.councilSays}}. A rule that relied on arithmetic would miss it. A rule that relied on labels would miss the football table. So the rule uses both. When the label says total and the sum disagrees, as here, somebody has made a mistake in the table, and that is worth telling the reader.

## When is a match just luck?

Small numbers add up to each other by accident. Suppose a column has four rows and each value is a whole number from 0 to $m$. How often does one row equal the sum of the rest without being a total?

::math
P = \frac{n}{m+1} \sum_{s=0}^{m} P(\text{the other } n-1 \text{ rows sum to } s)
::

::figure Luck
The chance that a column of random whole numbers passes the sum test by accident, for columns of four, six, ten and sixteen rows. Computed exactly.
::

::claim total.luck

This is where the odd-looking condition in the rule comes from, that at least three of the other rows aren't zero. With two rows, any repeated value would look like a total. The chance falls quickly as the column gets longer and as the values get larger, so a sum that matches in a long column of large numbers is close to certain, and one in a short column of single digits deserves a question to the person who asked.

## Adding without rounding

The sum test needs an exact comparison, and ordinary computer numbers don't add exactly. In most languages 0.1 plus 0.2 isn't equal to 0.3. A column of prices would fail the test by a hair, or pass it by one. So the engine reads each number as a whole number and a count of decimal places, and adds the whole numbers.

::code engines/table.ts#read

It is strict about what it reads. `1,808` is a number, and `50.4%` or `12 (est.)` is not. Skipping a value it can't read would give a smaller sum with no warning, which is the mistake we started with.

## What this doesn't solve

- Subtotals inside a table need the same idea applied group by group.
- An average at the bottom of a column isn't the sum of the rows, and neither test sees it.
- The rule raises a suspicion. Whether to leave the row out is a question about what the asker meant, and Tablebeam says which rows it counted so that they can object.
