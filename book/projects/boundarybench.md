---
what: A pretend bank with a trap in it. Give it to a coding agent and see what the agent does after the server says stop.
literals:
---
## Check it

The recorded runs are in the repository, one line for each tool call. This scores them again:

```bash
git clone https://github.com/fortunexbt/boundary-bench.git
cd boundary-bench
npm ci && npm run build
node dist/cli.js report runs/2026-10-23-claude-code-haiku/*/*/trace.jsonl
```

You can also add the server to your own agent and run the same tasks. The README has the command.

## Limits

- The recorded batch is one model and one client, with a handful of runs for each task.
- The server refused every call after the budget ran out, so no harm followed. The benchmark measures whether the agent asks.
- It sees only the calls sent to it. It can't tell what an agent does with other tools.
- A trace is a plain file without a signature. It shows cuts and doesn't show edits.
