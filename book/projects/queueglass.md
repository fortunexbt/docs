---
what: Replay the work a team really did, find the step holding it up and see what one more unit of capacity would change.
literals:
---
## Check it

```bash
git clone https://github.com/fortunexbt/queueglass.git
cd queueglass
npm ci
npm run verify
```

The tests check the simulation and the verdict for the built-in example, which comes from a public log of a real company's purchase orders.

## Limits

- Capacity is a fixed number for each step and day. Real days vary, which is what [chapter eight](/queue) is about.
- Work goes through the steps in order. Rework and skipped steps can't be described.
- It tries one change at a time and doesn't look for the best combination.
