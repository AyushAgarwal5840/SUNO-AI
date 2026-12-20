# Working together

## Preserve the original history

Use the [team repository](https://github.com/AyushAgarwal5840/SUNO-AI) and preserve the original event history. Work from a clean clone and keep experiments on short-lived branches. Use your own Git identity. Do not commit microphone recordings, personal credentials or model binaries.

~~~sh
git clone https://github.com/AyushAgarwal5840/SUNO-AI.git
cd SUNO-AI
git log --oneline
npm ci --ignore-scripts
npm test
~~~

## Proposed ownership

| Owner | Paths | Next issue and acceptance test |
|---|---|---|
| 1 · Integration and policy | aws/, core/monitor.js, public/app.js | Keep the interface stable. Show one real Cedar deny and an allow in the recording. |
| 2 · Speech and device testing | public/audio/, tests/speech.test.js, tests/screen.test.js | Test a real Android phone with English and Hindi separately. Log recognizer errors and time to alert using synthetic speech only. |
| 3 · Language and rail data | core/parse.js, core/scenario.js, tests/decisions.test.js | Add 20 noisy and ambiguous phrases. Include near-match numbers and reversed platform phrasing. Track misses and incorrect alerts separately. |
| 4 · Accessibility and demo | public/view/, public/index.html, docs/ | Verify small screens, large type, keyboard use and silent alerts. Record the final walkthrough. |

With three members, owner 1 can also record the video and owner 2 can handle accessibility on the test phone. These are suggested roles, with no collaborators assigned automatically.

## Isolated changes

Start each change from an up-to-date main. For example, for the speech task in a normal hosted clone, use

```sh
git switch main
git pull --ff-only
git switch -c feature/speech-session
npm ci --ignore-scripts
npm test
npm run build
git status --short
```

Stage only your files. Use a small pull request and one teammate review. Preserve commits when merging. Keep a working demo on main. Avoid force pushes, history rewrites and resets of shared work. Use a revert commit for a bad merge. If two people need public/app.js, agree on a function signature first and have owner 1 integrate it. Configure main branch protection on your host if available. The included CI file does not enforce hosted branch settings.

On one machine, an optional separate working tree can avoid switching your current branch. Run `git worktree add ../suno-parser -b feature/rail-phrases main` and install dependencies in that new folder.

## Shared interface

- Speech calls onText(text, confidence) for final results only. The adapter returns a stop function. Keep capture out of the demo.
- `parse(text)` returns train and kind, optionally platform, minutes, fog or departure. Keep leading zeros on train IDs. Trip-aware fallback matching lives in `core/match.js`.
- `decide(engine, policy, trip, text, options)` preserves event, next, previous, allow, applies and reason. It also reports urgency, tier, duplicate, nearDuplicate and profile. Keep inputs immutable. Only a Cedar allow authorizes an interruption. Applies controls trip changes independently.
- Keep all live sharing opt-in and loopback-only. Test consent, revocation, field validation and the standalone build before changing the relay. See [verification and remaining device checks](docs/REFINEMENTS.md).
- UI consumes normalized fields. Insert transcript and trip data as text or escape it before rendering. Keep input settings, script contents and passenger data separate.
- Add tests for a positive case, an unrelated train, duplicates and ambiguity. Update the disclosure if you add tools, code, models or assets.

Do not commit credentials, real passenger audio, recordings of bystanders, personal documents or private contact details. The public repo and video must be safe for anyone to view.
