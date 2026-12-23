---
what: Earthquakes, storms, floods and satellite heat detections on one map that runs on your own machine.
untaught: The rule that a severe claim needs its own evidence is close to the interlock in chapter two, but no chapter is built on this project yet.
literals:
---
## Check it

The part I'd check is the rule that decides whether a news story counts as a severe event. It has a measured test on real documents, which runs offline:

```bash
git clone https://github.com/fortunexbt/world-watch.git
cd world-watch
npm ci
npm run eval:severity
```

## Limits

- There is no public site. You run it yourself.
- Two sources cover the whole world. The storm warnings cover the United States and Canada.
- A marker is an epicentre or the middle of an alert area. It doesn't show how far the damage reaches.
- A heat detection from a satellite is a hot spot. It can be a fire, a factory or a field being burned.
- The severity test covers earthquakes only.
