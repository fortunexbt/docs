---
what: A cat for your terminal, written in C. The browser version is the same code compiled to WebAssembly.
literals:
---
## Check it

```bash
git clone https://github.com/fortunexbt/ckitty.git
cd ckitty
make && make check
./ckitty --dump --seed 123 sit
```

The last line prints one cat. The same seed, pose and size print the same cat every time.

## Limits

- Building it needs a C compiler and the wide-character version of ncurses.
- The timing of a live cat depends on your keys and the clock, so only the printed frames repeat.
- It is under the GPL. A program that includes it has to be shared on the same terms.
