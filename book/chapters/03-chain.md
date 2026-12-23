---
title: A journal you can’t quietly rewrite
part: 1
lede: Give every entry the fingerprint of the one before it, and changing the past means changing everything after it. That catches less than most people think.
figure: Journal
caption: Six entries of a made-up trade. Each holds the hash of the entry before. Drag the amount in entry 3 and see who notices, then choose a more careful forger.
claim: chain.forger
projects: barter, switchyard, archon
literals: 3 SHA-256 256
---
## A fingerprint for text

A hash function turns any amount of text into a short number of fixed length. SHA-256 gives 256 bits. The same text always gives the same number, nobody knows how to find two texts that share one, and changing a single character changes about half of the bits.

::figure Avalanche
Two entries that differ in one digit go through SHA-256 one round at a time. Dark squares are output bits that differ. Drag the handle to stop early.
::

::claim chain.rounds

The half matters. If a small change moved only a few bits, you could steer the result by trying small changes. When every bit flips with even odds, the output tells you nothing about how close you are.

## Linking the entries

Put the hash of each entry inside the next one before hashing that. Now the last hash depends on every entry before it. To check a journal, start at the top and work each hash out again.

::code engines/chain.ts#verify

There is a trap in the word text. You hash bytes, and one entry can be written as bytes in many ways: with the fields in another order, with a space, with `1.0` for `1`. Two honest programs then disagree about the same entry. So the first thing to fix is one spelling for everything, which is why the engine here writes each entry as a plain list in a fixed order.

::note
Switchyard writes its records from Python and from TypeScript. Both are tested against [one shared file of examples](https://github.com/fortunexbt/switchyard/blob/34e9dbc84c5c039b65b1bd76dc3ac43c1b770f23/guard/goldens.json), because the two languages print some numbers differently.
::

## Three forgers

The first forger edits a number and leaves. The entry no longer matches its own hash and the check finds it at once.

The second forger has read this chapter. They edit the number and then work out every hash from there to the end. The journal is now perfectly consistent, and the check finds nothing. Nothing in the file is secret, so anyone who can write to it can do this in a millisecond.

The third forger cuts off the last entries. A shorter chain is still a chain.

So a chain by itself catches accidents and careless people. What catches the other two is a hash kept where the forger can't reach it: printed, sent to someone, or published. One line is enough. If you hold the last hash from Tuesday, every entry up to Tuesday is fixed.

::math
h_n = H(h_{n-1},\ \text{entry}_n)
::

::note
Choose "also kept an old hash" in the claim at the top of the page. No forger gets past it.
::

## Where I use it

Barter keeps a trade as a chain of steps, so a dispute can go back to the entry where two stories part. Archon registers each trading strategy on a chain before it reaches the main test, so an attempt that failed can't be left out later. That is what makes [counting attempts](/attempts) possible. Its [public verifier](https://github.com/archonHL/archon) has a demo of the second forger, and catches him because the entries contradict each other in ways a hash can't hide.

## What this doesn't solve

- A chain proves that nothing changed since a hash was kept. It doesn't prove that the entry was true when it was written.
- Whoever keeps the outside hash has to be someone the forger can't lean on.
- A hash of something short, such as an amount or a name, can be guessed by hashing every candidate. Mixing in a secret key fixes that.
