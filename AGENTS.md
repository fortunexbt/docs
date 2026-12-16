# Field Manual

Public Mintlify docs for the projects on fortunexbt.com: how each works, what it has measured, commands that reproduce it and what it does not do. Live at https://fortunexbt-docs.vercel.app.

The author is the anonymous handle `fortunexbt`. Never add a real name, email address, location, employer or client name to any page, commit or asset.

## Commands

- Node 20.17 or newer. Preview with `npx --yes mint@4.2.723 dev` at http://localhost:3000.
- These must pass before a change is done. CI runs the same on every PR and push to `main`:

```bash
python3 -m json.tool docs.json >/dev/null
npx --yes mint@4.2.723 validate
npx --yes mint@4.2.723 broken-links --check-anchors
npx --yes mint@4.2.723 a11y
```

- Vercel builds `main` with `node scripts/build-site.mjs` (Mintlify export plus the `docs.json` redirects). After merging, open the changed pages on the live site.

## Layout

- `index.mdx`: project index with status labels. `status.mdx`: dated ledger, one row per project.
- `architecture/`: one page per project. `recipes/`: one runnable claim each. `proof/`: what a release claim needs.
- `docs.json`: navigation, redirects, colours. `style.css`: the only custom HTML styles. CONTRIBUTING.md: the full writing and PR checklist.

## Rules

- The live fortunexbt.com page decides which projects exist, their names and their groups. When it changes, add, rename or delete pages here in the same task and add a redirect in `docs.json` for each removed page.
- Link every concrete claim to the public repository, file, release or workflow behind it. If code and README disagree, describe the code and note the mismatch.
- Label each project Shipped, Verified, Experiment, Simulated or Planned as defined in `index.mdx`. Never write roadmap items in the present tense.
- Re-check a page against its repository's default branch before editing it, and update its review date and its `status.mdx` row in the same PR.
- Project pages need `title` and `description` frontmatter, an evidence strip near the top, a `Limits` section and source links. Recipes need prerequisites, exact commands, expected evidence and limits.
- Sentence-case headings, active voice, concrete verbs. No stat strips, all-caps labels, gradient washes, card grids or arrows on link text. Teal marks links and the current page. The lens gradient appears only in the logo and favicon.
- No secrets, realistic credentials, private URLs or internal deployment details.

## Review evidence

Share PR review evidence as a GitHub PR artifact with [`gh pr-artifact`](https://github.com/github/gh-pr-artifact). If `gh pr-artifact --help` fails, install it with `gh extension install github/gh-pr-artifact`.

- One agent publishes per PR. Each meaningful change gets one `review-evidence` artifact covering what changed, why it matters and proof a reviewer can reproduce: commands, output, and before/after media that match. `TESTED_SHA` must be the full 40-character SHA you tested:
  `gh pr-artifact publish "$PR_URL" --name review-evidence --commit "$TESTED_SHA" --body-file review.md` (add `--attach shot.png` for each screenshot or clip `review.md` references).
- Reuse evidence the diff did not invalidate, and redo only the parts it did. Never point old proof at a new SHA, and never put private data in an artifact.
- Give reviewers the artifact URL along with the diff. The reviewer opens that exact artifact version and checks that its commit SHA is non-empty and equals the live PR head (`gh pr view "$PR_URL" --json headRefOid`). The reviewer also confirms media renders and independently checks the riskiest claim. Missing or stale evidence is a review gap, not a pass.
- If PR artifacts are unavailable (preview access is per user), note the gap in the PR and use the repo's existing review channel.
