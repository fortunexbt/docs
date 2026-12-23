---
what: A space-combat game for the terminal in plain Python. The browser version runs the same code.
literals:
---
## Check it

A seed and a size give the same frame every time, printed as text:

```bash
git clone https://github.com/fortunexbt/terminal-starfield.git
cd terminal-starfield
python3 -m unittest discover -s tests
python3 starfield.py --snapshot 80x24 --seed 42 --no-color --ascii
```

## Limits

- A seed fixes the dice. Keys pressed at different moments still make a different run.
- It needs a terminal with Braille and box characters, or the plain character mode.
- On Windows it runs through WSL.
