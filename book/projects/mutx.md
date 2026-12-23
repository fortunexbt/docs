---
what: A Mac app that shows what is filling the disk and clears old builds, caches and the worktrees coding agents leave behind.
literals:
---
## Check it

The claim worth checking is that it leaves your work alone. Scanning moves nothing, so you can read the whole list first. The rules and their tests are public:

```bash
git clone https://github.com/mutx-dev/mutx-dev.git
cd mutx-dev
swift test
```

[How tidying works](https://github.com/mutx-dev/mutx-dev/blob/main/docs/tidy.md) says which kinds of file each level includes and which go to the Trash.

## Limits

- What can be rebuilt or downloaded again is deleted at once and can't be undone. Everything else goes to the Trash.
- Files in the Trash still take up space until it is emptied.
- Disk blocks shared between copies mean the space you get back can be less than the sizes suggest.
- The deepest level includes music, downloads and large apps. Read its list before you press the button.
