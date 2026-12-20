# SUNO AI refinements and delivery status

This is the delivery checklist for the 18 features supplied in the project brief. The [implementation plan](IMPLEMENTATION_PLAN.md) records the starting point. The [README](../README.md) explains how to run each flow.

**Implemented** means the scoped behavior is available in the foreground browser prototype. **Partial** identifies limits against the wider brief. **Local prototype** requires the loopback server. **Deferred** means the functionality is absent.

| # | Requested feature | Status | What a passenger can do and where it stops |
|---|---|---|---|
| 1 | Context-aware listening | Implemented | Watch one train number. Without a number, use an exact name and destination in a supported phrase. Similar names and conflicting numbers stay quiet. |
| 2 | Smart sleep mode | Partial | Dim the page, request a screen wake lock and strengthen critical and emergency cues. The tab must remain visible and unlocked. There is no background listening or guaranteed wake-up. |
| 3 | Announcement memory | Implemented | Review trip changes with time, source, confidence and previous and new values. Replacing the trip or reloading clears its memory. |
| 4 | Intelligent interruption | Implemented | Cedar gates five urgency levels. A muted delay can still change the display. Irrelevant results cannot change the trip or interrupt. |
| 5 | Multilingual understanding | Partial | Select English or Hindi speech input and independently choose English or Hindi instructions. Matching uses a limited grammar. There is no unrestricted translation. |
| 6 | Family Connect | Local prototype | Give the viewing code to another tab on the same computer. Revoke the dashboard and remove relay records. No remote delivery, contact list or identity verification. |
| 7 | Confidence-based alerts | Implemented | Browser or local Whisper scores of 0.72–1 qualify for normal processing. Scores from 0.50 to below 0.72 mark relevant results unconfirmed. Lower, missing or invalid microphone scores are ignored. |
| 8 | Duplicate detection | Implemented | Unchanged trip facts stay quiet. A 60-second comparison of recent records tolerates selected courtesy words and punctuation. A real change takes priority. |
| 9 | Noise-aware intelligence | Deferred | SUNO receives final transcripts. It does not classify station audio, isolate loudspeakers, suppress noise or distinguish music from conversations. Text ambiguity checks cannot measure acoustic quality. |
| 10 | Announcement assistant | Implemented | Ask five kinds of English questions about the current railway trip. Replies use local rules, have no model or network dependency, and disclose missing evidence. No live arrival predictions. |
| 11 | Emergency override | Implemented | Selected direct English and Hindi safety instructions bypass train matching and delay preferences. High confidence, duplicate checks and an explicit Cedar permit still apply. Never rely on SUNO as the only emergency channel. |
| 12 | Accessibility mode | Implemented | Choose large text, high contrast, simplified bilingual instructions, longer vibration and optional local speech. Keyboard focus and dialog labels support screen readers. Hardware and voice availability vary. |
| 13 | Crowd intelligence | Local prototype | Compare the latest reports per participating session by train and type. No location is collected. Counts can mix stations or repeated participants. They do not resolve uncertainty automatically or authorize alerts. |
| 14 | Custom listening profiles | Partial | Railway uses structured events. Airport, Hospital, Campus, Queue and Custom are experimental phrase filters. They do not validate domain-specific events. |
| 15 | Privacy-first listening | Partial | Local capture and inference in Speaker mode, minimal live records and separate sharing consent. SUNO stores no raw audio. The browser speech provider may still process audio remotely. |
| 16 | Low connectivity | Partial | Use the loaded app or standalone demo without a connection. Enabled sharing channels retry extracted updates after reconnect. No guaranteed offline recognition, separate offline keyword engine or persistent queue. |
| 17 | Smart journey timeline | Implemented | See current status, platform, departure, last announced total delay, confidence and earlier changes. An explicit departure replaces the estimate. The next delay uses the original schedule. |
| 18 | Actionable notifications | Implemented | Read short English or Hindi instructions and inspect the underlying announcement when retained. No operating-system push notifications. |

## Verification guide

Use a fresh checkout with Node 22 or newer. Run `npm ci --ignore-scripts`, `npm test`, `npm run build` and `npm run demo`. The standalone artifact is `dist/index.html`. Run `npm start` for the local relay.

| Check | Expected result |
|---|---|
| Browser and terminal replay | After the initial history, Cedar denies the other train and the repeated delay, then allows the Hindi change from 5 to 12. |
| History → Ask SUNO | After replay, the platform changed from 5 to 12. Expected departure is 21:55. The repeated five-hour delay counts once. The demo has no sleep session. |
| Settings → Accessibility mode → Test with text | The alert heading receives focus. Escape returns to the invoking control. Missing local voices show a warning. |
| [Noisy phrase fixtures](../tests/noisy.test.js) | Report misses, wrong alerts and incorrect trip updates separately. The 40 cases exercise transcripts, not live audio. |
| [Privacy tests](../tests/privacy.test.js) and [queue tests](../tests/sync.test.js) | Discard filtered live text. Preserve the demo. Retry eligible changes in order and ignore late acknowledgements after disconnection. |
| Two-tab sharing | Use synthetic samples in separately enabled channels. Confirm the viewer loses access after revocation and crowd comparisons drop the removed contribution. |

## Remaining device checks

The in-app browser was used to inspect the timeline, the missing Hindi voice warning, keyboard focus, a 375-pixel-wide alert and two-tab sharing. Synthetic microphone events and test doubles are used in automated tests. Real station recognition, physical vibration, wake-lock reliability, actual spoken output and screen-reader playback still need device testing. Use permitted synthetic speech and avoid recording bystanders.
