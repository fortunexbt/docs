---
what: A commodity trade without cash, followed step by step on a balance scale and written into a hash-chained journal.
literals:
---
## Check it

You can work out the first hash of the journal without the project, using a tool your computer already has:

```bash
printf '%s' 'PL-0174-A|listed|offered=copper:18|requested=coffee-arabica:35.9|prices=pink-sheet:2026-09' | shasum -a 256
```

It should begin with `94684eecc276`, as on the page. The tests for the rest:

```bash
git clone https://github.com/fortunexbt/barter.git
cd barter
npm ci
npm run verify
```

## Limits

- It replays three fixed trades. The prices are monthly averages from the World Bank, and everything else is invented.
- Nothing is traded, pledged or delivered.
- It trades in pairs. The rings in [chapter nine](/rings) are the manual's own engine.
