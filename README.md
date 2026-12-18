# SUNO AI

**Never miss an announcement meant for you.**

A foreground rail announcement listener for passengers waiting through winter fog. Built for [WeMakeDevs Winter Hacks 2026](https://www.wemakedevs.org/aws/winter).

## Try it in under a minute

1. Use Node.js 22 or newer. From the repository root run the commands below. No AWS credentials are needed.

```sh
npm ci --ignore-scripts
npm test
npm start
```

2. Open **http://127.0.0.1:4173** in a modern browser. Select **Start demo**. Train 12951 passes silently. A repeated fog delay stays quiet. A Hindi announcement switches train 12952 from platform 5 to 12. Open the history rows to inspect the transcript and AWS Cedar decision.
3. **Test with text** evaluates your own sentence without changing the active trip. Try “Train one two nine five two is now boarding on platform twelve.”
4. **Edit trip** to set your own train, then choose **Live mic** and **Start listening**. Set input language in Settings. Approve microphone access only where permitted. Keep the tab visible. You can request a screen wake lock when starting the microphone.

For the no-server demo, run `npm run build` and open `dist/index.html`. The standalone page embeds its image, app code, Cedar WebAssembly engine and policy. Use localhost or HTTPS for microphone testing. Run `npm run demo` for a terminal trace. Set PORT if 4173 is in use.

## How the alert works

1. The browser speech recognizer supplies final transcripts. Demo mode replays synthetic text and never starts the microphone.
2. The parser normalizes English or Hindi digits and selected spoken number words. It extracts one train number and a supported event. Uncertain wording, multiple distinct train numbers and unsupported phrases can be filtered.
3. The monitor derives whether a fact would change this trip. **AWS Cedar** evaluates the [interruption policy](aws/interrupt.cedar) locally. Only an allow decision triggers a visual alert, optional chime and supported vibration. A muted delay can still update the screen.
4. Up to 60 transcripts per mode remain in page memory. Refreshing clears both modes. There is no database, account, third-party analytics or rail status feed.

## Limits to explain in the demo

Speech recognition is the AI component. Extraction is a constrained grammar, so it can miss noisy, incomplete, mixed-language or split announcements. Speech providers may transmit or process audio remotely. SUNO does not save raw audio. Browser support and reported confidence vary. Recognition ends when the tab is hidden or the browser ends the session. A wake lock can fail. Silent mode, headphones and power saving can affect alerts. The initial train, clock, fog, platform and delays are sample data. Always check with railway staff. This prototype is unsuitable as the only way to wake a sleeping passenger.

## Team and submission

- [Work in parallel and preserve history](CONTRIBUTING.md)
- [Winter Hacks rules, demo plan and draft writeup](docs/WINTER-HACKS.md)
- [Credits and licences](docs/CREDITS.md)
- [Implementation plan and feature gaps](docs/IMPLEMENTATION_PLAN.md) covers proposed work. OpenAI Codex assisted with the plan. Phase 0 changes documentation only.

This is a local project. No cloud deployment, registration, publication or submission is automated.
