---
what: A Mac menu bar app that says which project is using a port, opens the site an agent is building and stops the jobs it left running.
literals:
---
## Check it

The checks for the rules that decide what may be stopped run without touching your processes:

```bash
git clone https://github.com/fortunexbt/bollard.git
cd bollard
swift build
.build/debug/BollardChecks --policy-only
```

`.build/debug/Bollard --list` prints what it found on your Mac and changes nothing.

## Limits

- It sees your own processes. Ports held by the system or by another user show up as in use, without a name.
- It runs on Apple silicon only.
- Finding a free port tests the local addresses, so a server bound only to a network address can be missed.
- The identity check it makes before each signal uses a macOS interface that Apple hasn't documented. If its layout changes, Bollard turns its stop buttons off.
