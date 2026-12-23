---
title: Drawing a cat with letters
part: 4
lede: A terminal can show about two thousand characters. That is enough for a cat that turns to look at you, if each character works hard enough.
figure: Cat
caption: A cat in 56 by 26 characters. Drag her round, choose what she's drawn with, and watch how much has to be sent to the terminal for each new picture.
claim: cells.bytes
projects: ckitty, terminal-starfield
literals: 56 26 80 24 256 1 2 4 8 16 32 64 128
---
## A shape you can ask

There is no model of the cat, in the sense of a list of triangles. There's a function. Give it a point in space and it answers how far that point is from the cat: positive outside, zero on her fur, negative inside.

Such functions are easy to combine. The distance to a sphere is one line. The distance to two spheres is the smaller of the two distances, and if you blend the two instead of taking the smaller one, they melt together like clay. The cat is seventeen ellipsoids and tubes melted this way.

::math
\operatorname{melt}(a, b) = \min(a, b) - \tfrac{k}{4} \left( \frac{\max(k - |a - b|,\ 0)}{k} \right)^{\!2}
::

::note
Here $a$ and $b$ are the two distances and $k$ is how soft the joint is. When the surfaces are further apart than $k$ the second term is zero and you get the plain minimum back.
::

To draw her, scatter eight thousand points over the fur once. For each picture turn the points, drop them on a grid, keep the front ones in each square, and light them by how squarely they face the lamp. That's a few hundred thousand multiplications, which a computer from the nineties could manage.

## More dots per character

A terminal gives you a grid of characters, perhaps 80 by 24. Treat each as one dot of light, with `@` for bright and `.` for dim, and the cat is a blur.

Two characters do better. The half block `▀` fills the upper half of its cell with one colour and leaves the lower half in another, which makes two dots out of one cell. And Unicode has all 256 patterns of eight Braille dots, which gives a grid two across and four down.

::figure Cell
One character cell. Click the dots. Each is worth a power of two and their sum, added to a starting point, is the number of the character.
::

The order is odd: 1, 2 and 4 run down the left and 8, 16 and 32 down the right, and then the last row is 64 and 128. Braille had six dots when it was numbered, and computing added two more at the bottom.

A Braille dot is only on or off, so shading has to come from how many are on. Compare each dot's brightness with a threshold from a small repeating table, and a patch at half brightness lights half of its dots in an even pattern. This is called ordered dithering. It holds still as the cat turns, where random thresholds would make her fur boil.

## Send only what changed

A picture of 56 by 26 cells in Braille is about {{cells.all}} bytes, because each Braille character takes three. At twenty pictures a second over a slow connection that is too much, and the terminal has to draw it all as well.

Most of the cat hasn't changed since the last picture. So keep the last one, compare, and send only the cells that differ, with an instruction in front of each run saying where to put it:

::code engines/cells.ts#send

The saving depends on how far she turns, and there's a floor under it. An instruction to move the cursor costs {{cells.jump}} bytes here, which is two or three Braille characters. When changes are scattered, sending the unchanged cells between them would sometimes be cheaper than jumping over them.

The colour matters as well. Setting a colour takes up to {{cells.colour}} bytes, so the engine says it only when it changes. With half blocks, where every cell can have two colours, that decides whether the picture fits through the connection. Switch the figure to half blocks and look at the numbers.

ckitty does this in C, and the cat in it has her own skeleton, coat and moods. Terminal Starfield does it in Python for a whole battle.

## What this doesn't solve

- Fonts disagree about Braille. In some the dots are round and evenly spaced, and in others they cluster, and the picture shows seams. This page draws the dots itself to avoid that.
- A terminal can tear, showing half of one picture and half of the next. Newer ones have an instruction to hold the display until a picture is complete.
- A distance function is easy to write and slow to ask. Points scattered once are cheap to turn, and a cat that bends has to scatter them again or move them with her bones.
