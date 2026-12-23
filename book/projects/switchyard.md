---
what: A Python decorator that checks permissions before an agent can call a function, and can stop the call while it runs.
literals:
---
## Check it

The package makes five promises and has a test for each that tries random timings, stops and resets:

```bash
git clone https://github.com/fortunexbt/switchyard.git
cd switchyard
python3 -m venv .venv && . .venv/bin/activate
pip install -e "guard[test]"
python -m pytest -c guard/pyproject.toml guard/tests -q
python guard/examples/stop_long_job.py
```

The example starts a long job and stops it partway.

## Limits

- It checks the arguments a function is given. It can't see what the function does with them.
- A function that never looks for the stop runs to its end. The guard then holds back the result.
- The stop and the budgets live in one process.
- Its records aren't signed. Whoever can write the file can rewrite it, as [chapter three](/chain) shows.
- The web demo replays one invented incident.
