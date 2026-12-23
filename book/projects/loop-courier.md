---
what: Draw one route through a night city, send the courier and beat the clock. There is a new city every midnight UTC.
literals:
---
## Check it

The browser tests play the same shift at different frame rates, with stalls thrown in, and require the same score:

```bash
git clone https://github.com/fortunexbt/loop-courier.git
cd loop-courier
npm ci && npx playwright install chromium
PORT=4189 npm run dev
```

Then, in a second terminal, `npm run test:browser`.

## Limits

- A shared city has the same streets, orders and hazards. Your route isn't in the link, so scores are compared on trust.
- Best scores are kept in your browser.
