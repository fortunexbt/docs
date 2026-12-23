---
what: A replay of a Discord conversation that shows which messages a bot would answer, hold for review or leave alone.
literals:
---
## Check it

The replay needs no install, no account and no network. The same events give the same decisions every time:

```bash
git clone https://github.com/fortunexbt/ambient-relay.git
cd ambient-relay
npm start
```

## Limits

- The conversation is a short list of events I wrote by hand.
- It matches keywords. It doesn't understand a message, and nobody has measured how often it picks well.
- The part that connects to Discord has tests and has never been run against a real account.
- The kind message for people in distress is a fixed template that a person has to approve. It isn't crisis support.
