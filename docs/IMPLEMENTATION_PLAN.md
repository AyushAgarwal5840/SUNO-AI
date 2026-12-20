# SUNO AI implementation plan

Phase 0 recorded the baseline at `792a295` and the 18 refinements supplied in chat. The inventory and phase descriptions below preserve that original plan. See the [delivery checklist](REFINEMENTS.md) for final behavior, limitations and verification.

## Architecture at the start of Phase 0

- Node 22+ runs the server, build and Node test runner. The browser uses vanilla ES modules. The sole dependency is `@cedar-policy/cedar-wasm` 4.16.0.
- `public/audio/listen.js` passes final speech results to `onText(text, confidence)`. It handles wake lock, chime and vibration. Recognition can use a remote browser service. Hiding the page stops listening. The demo uses synthetic text from `core/scenario.js`.
- `core/parse.js` normalizes digits and selected spoken numbers. It requires one distinct five-digit train ID and recognizes platform, boarding, delay and cancellation events. It returns unknown for unsupported or ambiguous input.
- `core/monitor.js` computes reliability and changes. The single permit in `aws/interrupt.cedar` requires a matching train, reliable input, a change and an eligible event. Evaluation errors throw and the listener pauses. Only `allow` authorizes interruption. Separately, `applies` can update the trip even for a muted delay. Delay alerts currently default to on.
- `public/app.js` owns separate demo and live trips, each with up to 60 in-memory records. Confidence outside 0.72–1 suppresses changes and alerts, but the transcript can still appear in history. Text tests leave both sessions untouched. `public/view/` supplies summaries, icons and styles.
- `server.js` serves the page on loopback, building it on each page request. `scripts/build.js` follows relative static imports and embeds modules, CSS, artwork, policy, licence and WASM in one HTML file. There is no application data service, account, database, analytics or raw audio storage.

## Original feature inventory

**Exists** means the requested scope works today. **Partial** means some behavior works. **Missing** means the user-facing capability is absent.

| # | Feature | Status | Current behavior and gap | Phase |
|---|---|---|---|---|
| 1 | Context-aware listening | Partial | Number and platform changes work. Name and destination are display fields. Require conservative matching and reject conflicting IDs. | 2 |
| 2 | Smart sleep mode | Partial | Wake lock, sound and vibration exist. Add a dim foreground mode and stronger critical and emergency cues. | 2 |
| 3 | Announcement memory | Partial | Trip state and recent transcripts exist. Record old and new values, sources, times, confidence and change counts. | 1 |
| 4 | Intelligent interruption | Partial | Cedar gates changes. Add five urgency levels and preference-aware rules. | 1 |
| 5 | Multilingual understanding | Partial | English and Hindi speech settings, grammar and some Hindi summaries exist. Expand noisy phrase handling and translated summaries. | 4 |
| 6 | Family Connect | Missing | Add opt-in, revocable sharing of selected journey updates and a local dashboard prototype. | 6 |
| 7 | Confidence-based alerts | Partial | One reliability threshold exists. Distinguish unconfirmed updates from ignored input without changing the trip. | 1 |
| 8 | Duplicate detection | Partial | Unchanged facts stay quiet. Flag duplicates and compare recent similar transcripts while preserving real changes. | 1 |
| 9 | Noise awareness | Missing | Final results alone cannot isolate station audio. Document limits and use suppression only with a genuine recognition audio path. | 5 |
| 10 | Announcement assistant | Missing | Answer five journey questions from available history and explain when evidence is absent. | 3 |
| 11 | Emergency override | Missing | Add conservative English and Hindi safety phrases and a train-independent Cedar permit. | 1 |
| 12 | Accessibility mode | Partial | Dialogs, live regions and visual alerts exist. Add large type, contrast, stronger cues, plain wording, optional speech and keyboard and screen-reader checks. | 4 |
| 13 | Crowd intelligence | Missing | Compare anonymous observations through a local consent-based prototype. | 6 |
| 14 | Listening profiles | Partial | Railway grammar exists. Add a profile selector and experimental Airport, Hospital, Campus, Queue and Custom keyword configurations. | 2 |
| 15 | Privacy-first listening | Partial | Tab memory and microphone disclosure exist. Explain local and provider processing, minimize retained content and disclose any relay data. | 5, 6 |
| 16 | Low connectivity | Missing | The standalone demo works offline. Queue extracted updates and sync on reconnect where enabled. Offline speech is not guaranteed. | 5 |
| 17 | Smart journey timeline | Partial | Trip card and filtered history exist. Show chronological changes, confidence, status, platform, delay and expected departure together. | 3 |
| 18 | Actionable notifications | Partial | Short summaries exist. Add English and Hindi instructions tied to the actual change. | 2 |

## Module layout and delivery order

Keep pure logic in DOM-free ES modules under `core/` with corresponding Node tests. Keep device, rendering and network effects separate. Preserve `onText(text, confidence)`, `parse(text)` and `decide(engine, policy, trip, text, options)`. Keep inputs immutable and retain all six result fields. Escape dynamic text with `safe` in HTML or assign `textContent`.

1. **Core intelligence.** Extend the parser for emergency and departure events. Add `core/urgency.js` for emergency, critical, important, informational and irrelevant classifications. Put confidence tiers and time-bounded repeat checks in pure helpers. Pass urgency into Cedar and expose urgency and duplicate flags on decisions. Critical and emergency alerts interrupt by default. Important alerts require delay alerts. Keep Cedar authoritative and fail closed on errors. Use `core/journey.js` for per-trip platform, delay, departure and status changes with timestamps, previous and new values, confidence, source text and counts. Test tier boundaries, changed facts, repeats, emergency allows and denials, and policy failures with real Cedar.
2. **Personalization and notifications.** Add matching helpers, `core/messages.js` and `core/profiles/`. Test near matches, incorrect numbers, bilingual instructions and experimental profile isolation. Wire Settings to the existing wake lock and notification adapter. Keep the dimmed page visible and explain interruptions to recognition.
3. **Timeline and assistant.** Render journey changes in `public/view/`. Use `core/assistant.js` for deterministic answers about missed events during sleep, platform changes, expected time, delay count and important updates. Test empty and incomplete history, trip isolation and overnight times. No model or network calls.
4. **Accessibility and language.** Extend grammar, summaries, styles, focus handling and optional browser speech output. Add at least 20 noisy or ambiguous phrases and count misses separately from wrong alerts. Check keyboard navigation, screen-reader announcements and small screens.
5. **Resilience and privacy.** Put extracted-update queue logic in `core/` and connectivity handling and privacy controls in `public/`. Test reconnects and repeated delivery. Keep the queue in tab memory. Do not claim microphone noise suppression or offline recognition without a supported path. Keep sharing disabled until consent and a destination exist.
6. **Sharing.** Add a loopback-only, in-memory relay to `server.js` and clearly labelled prototype controls in `public/`. Separate family and crowd consent. Test revocation, anonymous payloads, observation comparisons and denied access. Exclude raw audio, transcripts and personal identifiers. Document what leaves the tab and keep standalone use independent of the server.
7. **Wrap-up.** Reconcile README, credits and documentation with delivered behavior. Run the full suite and a clean standalone build. List deferred work and device limitations.

At each phase boundary run `npm test` and `npm run build`, verify the standalone bundle test, review the diff, commit on `feature/suno-refinements` and stop for approval. Do not push or open a pull request.

## Phase 1 decisions

- High confidence starts at 0.72, medium at 0.50. Emergency overrides require high confidence and bypass train matching and delay preferences.
- Near duplicates use a 60-second window in session history. Changed values take priority.
- Delay and departure alerts default to off in the UI. Direct callers of `decide()` retain the original default of on.
- The latest explicit departure or delay determines the estimate. Delays use the original schedule. Previous updates stay in the per-trip log.
