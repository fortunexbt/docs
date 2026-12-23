---
what: Minecraft shader setups for M-series Macs, flown over one scripted route and compared frame by frame.
literals:
---
## Check it

The time of every frame is in the repository, so the averages can be worked out again without the game:

```bash
git clone https://github.com/fortunexbt/minecraft-apple-silicon-framework.git
cd minecraft-apple-silicon-framework
python3 -m unittest discover -s tests
python3 -m silicon_shader.registry contributions /tmp/silicon-shader-data.json
```

## Limits

- All of the results come from one machine, and I recorded them.
- The same setup flown twice differs by a few frames a second. Smaller gaps are ties, as [chapter five](/pairs) explains.
- It measures how often the game makes a frame, not how long that frame takes to reach your eyes.
- It covers Minecraft Java on Apple silicon.
