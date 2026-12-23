---
what: Loop around a sun and cross your own wake to capture it. The game makes its own sound as you play.
literals:
---
## Check it

The tests fly the game without a screen, and check that two automatic flights with the same seed end in the same state:

```bash
git clone https://github.com/fortunexbt/solar-drift.git
cd solar-drift
npm ci
npm run check
```

## Limits

- A seed fixes the opening sky. Two people who play the same one will fly differently and soon see different suns.
- The best score is kept in your browser. Nobody can verify a score you share.
