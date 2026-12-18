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
2. The parser recognizes selected English and Hindi railway phrases for one train. A small set of direct safety instructions can qualify without a train number. It cannot recognize every emergency.
3. **AWS Cedar** evaluates the [interruption policy](aws/interrupt.cedar) locally. Only an allow decision triggers an interruption. Emergency instructions bypass trip matching and delay preferences. Platform changes, boarding and cancellations are critical. Delay and departure updates are important and update the screen silently unless enabled in Settings. Informational and irrelevant decisions stay quiet. Sound and vibration follow device settings and user preferences.
4. Speech confidence of 0.72–1 qualifies for normal processing. From 0.50 to below 0.72, relevant updates appear as unconfirmed without changing the trip or interrupting. Lower or invalid scores are ignored. Confidence comes from the browser and does not guarantee accuracy.
5. Unchanged trip facts stay quiet. Within the last 60 records, matching safety instructions repeated within 60 seconds stay quiet even with changes in punctuation or courtesy words. A changed fact takes precedence over similarity.
6. Each mode keeps its last 60 accepted transcripts and a separate trip change log with source text, time, confidence and old and new values in tab memory. A new live trip replaces its log. Replaying resets the demo. Refreshing clears both. There is no database, account, third-party analytics or rail status feed.

### Try the new decisions

In **Test with text**, try “Please evacuate the station immediately!” or “कृपया स्टेशन तुरंत खाली करें।” for an emergency, then “Train 12952 will now depart at 18:05” for a quiet departure update. Enable delay and departure alerts in Settings and repeat the time test. Text tests use full confidence and do not enter session history.

An explicit 24-hour departure replaces the current estimate. A later delay uses the original schedule again. Earlier delays remain in the change log. The timeline view is planned for Phase 3. For compatibility, direct calls to `decide()` still default to delay alerts enabled.

## Limits to explain in the demo

Speech recognition is the AI component. Extraction is a constrained grammar, so it can miss noisy, incomplete, mixed-language or split announcements. Speech providers may transmit or process audio remotely. SUNO does not save raw audio. Browser support and reported confidence vary. Recognition ends when the tab is hidden or the browser ends the session. A wake lock can fail. Silent mode, headphones and power saving can affect alerts. The initial train, clock, fog, platform and delays are sample data. Always check with railway staff. This prototype is unsuitable as the only way to wake a sleeping passenger.

## Team and submission

- [Work in parallel and preserve history](CONTRIBUTING.md)
- [Winter Hacks rules, demo plan and draft writeup](docs/WINTER-HACKS.md)
- [Credits and licences](docs/CREDITS.md)
- [Implementation plan and feature gaps](docs/IMPLEMENTATION_PLAN.md) records the original baseline. OpenAI Codex assisted with the plan, Phase 1 decision logic, policy, UI, tests and documentation.

This is a local project. No cloud deployment, registration, publication or submission is automated.
