---
what: Ride a delivery loop through a night city, then see the one splice that would have earned you the most and take over from that minute.
literals:
---
## Check it

The tests need no browser. They check that a shift comes out the same however finely it is advanced, that a run survives being put in a link, and that no loop beats the ceiling:

```bash
git clone https://github.com/fortunexbt/loop-courier.git
cd loop-courier
npm ci
npm run verify
```

`npm run measure 40` rides the nights behind [the page on how good the advice is](https://github.com/fortunexbt/loop-courier/blob/main/docs/coach.md).

## Limits

- The city, the orders and the fees are invented, and there is one courier.
- The advice tries one splice at a time. It won't find two that only pay together.
- The opponent is a heuristic, so a better loop than its own may exist.
- The advice helps someone who planned badly and does little for someone who already splices well. The project measured that and says so.
