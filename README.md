# Field Manual

[![The cover: a sentence about waiting, with one number in red, and a queue of boxes at a workbench](docs/cover.jpg)](https://fortunexbt-docs.vercel.app)

Twelve chapters on the hard ideas inside [my projects](https://fortunexbt.com), taught well enough that you could rebuild them. [Read it here](https://fortunexbt-docs.vercel.app).

Each claim in it is a small program. The page works out the numbers while you read, you can drag whatever the claim rests on, and a bar shows how far you can go before the sentence stops being true. When it does, the words are struck through and the page says what is true instead.

![The same sentence with the number dragged down to 35%. The words that are no longer true are struck out](docs/broken.jpg)

A check runs all of the claims before a page is published. It stops if one is false as printed or if nothing could make it false. It also stops when a change to the code has moved a sentence and I haven't read the new version. To find out how good that check is, I [break the code on purpose](https://fortunexbt-docs.vercel.app/checks#does-it-catch-mistakes) and count what it misses.

## Run it

You need Node 24 or newer.

```bash
git clone https://github.com/fortunexbt/docs.git
cd docs
npm ci
npm run dev
```

`npm run check` runs everything CI does except the browsers and the outside links.

## What is in it

| | |
| --- | --- |
| Control | stopping a call that is already running, interlocks, journals that show tampering |
| Evidence | totals inside tables, fair comparisons on a noisy machine, counting attempts, telling authors apart |
| Flow | queues, trading in rings |
| Time and shape | playing on the beat, replaying a game exactly, drawing with characters |

There is also [a page for each project](https://fortunexbt-docs.vercel.app/projects) with the command that checks its main claim, and its limits. Dates, licences and results on those pages are read from GitHub every night.

## Data

The Federalist Papers, frame times, tables and tool-call records used in the figures are in `data/vendor`. [SOURCES.json](data/vendor/SOURCES.json) gives the origin, licence, date and SHA-256 of each file, and `scripts/vendor.ts` fetches them again.

If the manual is useful to you, you can [support this project](https://fortunexbt.com/support).

## Licence

The text, drawings and code are under the [MIT licence](LICENSE). The fonts are under the SIL Open Font License, and the files in `data/vendor` keep their own licences.
