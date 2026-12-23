---
what: Eight small plugins for ChatGPT and Codex, each one a single Python file you can also run by hand.
literals:
---
## Check it

Every plugin has a demo on public data, and one command runs them all:

```bash
git clone https://github.com/fortunexbt/fieldwork-plugins.git
cd fieldwork-plugins
python3 -m venv .venv && . .venv/bin/activate
python -m pip install -r requirements-dev.txt
python scripts/run_demos.py
```

One of the demos fetches from the network.

## Limits

- The catalog site runs most of the scripts in the browser. Video conversion there plays back recorded output, and the tidying plugin stops at its plan.
- The frame timing plugin measures how often the game produces a frame. It doesn't see the delay on the screen.
- One plugin, for CAD files, has a different licence from the rest. Its folder says so.
