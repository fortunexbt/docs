---
what: A spreadsheet calculator that returns the exact decimal result along with the rows it counted.
literals:
---
## Check it

The evaluation compares its answers with pandas, SQLite and DuckDB on the same questions, with the inputs in the repository:

```bash
git clone https://github.com/fortunexbt/tablebeam.git
cd tablebeam
python3 -m venv .venv && . .venv/bin/activate
python -m pip install -r requirements-dev.txt
python eval/run_eval.py
```

## Limits

- It answers a fixed set of question forms and refuses the rest. Much of its low error rate comes from refusing.
- The comparison uses each tool with its default reader. With types set by hand, the others would do better.
- The rule for finding total rows raises a suspicion and can be wrong in both directions, as [the chapter](/total) shows.
