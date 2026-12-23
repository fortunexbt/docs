---
what: A first-person physics sandbox in the browser, with things to spawn, machines to build and field tests to fail.
literals:
---
## Check it

The game runs as one offline file. The build makes that file, and the smoke test opens it with the network switched off:

```bash
git clone https://github.com/fortunexbt/fortunes-mod.git
cd fortunes-mod
npm ci
npm run build
npm run smoke
```

## Limits

- It needs WebGL and a reasonably recent machine.
- There is no licence file, so the source can be read and not reused.
