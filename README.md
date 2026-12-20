# SUNO AI

**Never miss an announcement meant for you.**

A foreground rail announcement listener for passengers waiting through winter fog. Built for [WeMakeDevs Winter Hacks 2026](https://www.wemakedevs.org/aws/winter).

The [18-feature checklist](docs/REFINEMENTS.md) lists current behavior, prototype limits and device checks. Keep the app visible while listening. Confirm changes with railway staff.

## Try it in under a minute

1. Use Node.js 22 or newer. From the repository root run the commands below. No AWS credentials are needed.

```sh
npm ci --ignore-scripts
npm test
npm start
```

2. Open **http://127.0.0.1:4173** in a modern browser. Select **Start demo**. Train 12951 passes silently. A repeated fog delay stays quiet. A Hindi announcement switches train 12952 from platform 5 to 12. Open the history rows to inspect the transcript and AWS Cedar decision.
3. **Test with text** evaluates your own sentence without changing the active trip. Try “Train one two nine five two is now boarding on platform twelve.”
4. **Edit trip** to set your own train, then choose **Live mic** and **Start listening**. Set the language under Live mic. Approve microphone access only where permitted. Keep the tab visible. You can request a screen wake lock when starting the microphone.

For the no-server demo, run `npm run build` and open `dist/index.html`. The standalone page embeds its image, app code, Cedar WebAssembly engine and policy. Use localhost or HTTPS for microphone testing. Run `npm run demo` for a terminal trace with the browser’s default delay setting. The initial history is printed separately from the three replay decisions. Set PORT if 4173 is in use.

## Test a phone speaker

On Windows x64 with Python 3.10+ and Node.js 22+, double-click **Start-SUNO.cmd**. It prepares the local recognizer and starts http://127.0.0.1:4180/. Alternatively, run `npm run setup:speech` before `npm start`. The first installation downloads about 200 MB. The default demo works without this step.

1. In **Live mic**, choose **Speaker · Local Whisper** and **English**. With the sample trip 12952 on platform 5, select **Test sample audio**. It runs local transcription and Cedar without changing the trip.
2. Enable **Show temporary transcript** for a test. Select **Start listening → Enable microphone**. Wait for the microphone name and input level. Play a single announcement from another device, pause for two seconds and check **What SUNO heard**. Press **Stop listening** to finish the last clip. The temporary panel clears after 90 seconds or when the page is hidden.
3. For an independent test use **Open audio file**. See the [speaker guide](docs/SPEECH.md) for troubleshooting, limits and `npm run test:audio`. If local recognition is unavailable, select **Browser speech** for direct voice. The browser provider may process speech remotely.

The interface adapts to small screens. Local Whisper runs on the computer serving the page. A phone playing audio is a test source. A second device cannot open the laptop's loopback address.

## How the alert works

1. Local Whisper or browser speech supplies final transcripts. Demo mode replays synthetic text and never starts the microphone.
2. The parser recognizes selected English and Hindi railway phrases for one train. A small set of direct safety instructions can qualify without a train number. It cannot recognize every emergency.
3. **AWS Cedar** evaluates the [interruption policy](aws/interrupt.cedar) locally. Only an allow decision triggers an interruption. Emergency instructions bypass trip matching and delay preferences. Platform changes, boarding and cancellations are critical. Delay and departure updates are important and update the screen silently unless enabled in Settings. Informational and irrelevant decisions stay quiet. Sleep mode overrides the app’s sound and vibration preferences for critical and emergency alerts.
4. Speech confidence of 0.72–1 qualifies for normal processing. From 0.50 to below 0.72, relevant updates appear as unconfirmed without changing the trip or interrupting. Lower, missing or invalid microphone scores are ignored. SUNO uses a local token likelihood heuristic or the browser score. Neither guarantees accuracy.
5. Unchanged trip facts stay quiet. Within the last 60 records, matching safety instructions repeated within 60 seconds stay quiet even with changes in punctuation or courtesy words. A changed fact takes precedence over similarity.
6. Each history holds up to 60 records in tab memory. A separate trip change log keeps source text, time, confidence and old and new values for confirmed changes. A new live trip replaces its log. Replaying resets the demo. Refreshing clears both.

### Privacy and connectivity

Open **Privacy & connectivity** at the bottom of the page for the current browser connection hint and data handling details. An online signal does not guarantee the speech service is reachable.

- **In this tab** SUNO parses final transcripts, checks Cedar policy, builds the timeline and answers questions. Live listening drops low-confidence results. For irrelevant, unclear and repeated live results, History keeps the reason, time and decision metadata but discards the transcript. Relevant unconfirmed records can keep their text for review. Demo transcripts remain visible. There is no account, database, third-party analytics or rail status feed.
- **Local Whisper** sends short audio windows to the same computer over loopback and removes temporary transcript files after use. Stopping finishes the last queued clip. Hiding the page cancels listening.
- **Browser speech** may send microphone audio to a speech provider. SUNO stores no raw audio. The recognizer starts directly without a separate audio stream. The browser controls its processing and might require a network connection.
- **Offline use** works for the loaded demo, text tests, trip history and assistant. Use the standalone build to open the app without the server. A connection change never replays an alert. If recognition stops, restart listening manually when ready.
- **Sharing is off by default.** Family and crowd sharing need separate consent. Only future confirmed live railway changes, including muted delays, enter an enabled channel’s queue. Each tab holds up to 60 pending updates per channel. Reconnecting retries delivery with the same sequence numbers. A full queue counts skipped new updates. Stopping a channel clears its queue.

### Local sharing prototype

Run `npm start` and open **http://127.0.0.1:4173** in two tabs on the same computer. Expand **Local sharing · Prototype** near the bottom. The prototype is unavailable in the standalone file. It does not send messages or connect to other devices.

1. **Family Connect** — In the first tab, check the train number, consent and start family sharing. Copy the read-only viewing code into the second tab’s **Family dashboard** and choose **View updates**. Anyone with this code on the same server can see the train number and latest 60 updates. The dashboard polls every three seconds. Keep the code private.
2. **Crowd comparisons** — Enable crowd sharing independently in both tabs for the same train. The relay counts the most recent report of each type per participating session received in the past five minutes. Reports are grouped by train and type only. Different stations, delayed deliveries or multiple tabs from one person can distort counts. Agreement is advisory and never changes trip state or triggers alerts.
3. **Try without a microphone** — Use the synthetic platform buttons inside an enabled channel. Send platform 7 from one crowd tab and 12 from the other to see a conflict. Send the same platform from both for agreement. Synthetic results are separate from live data. The normal demo and text tests stay private.
4. **Revoke** — Choose the channel’s stop-and-erase button. This removes the session and its records from the relay. Viewers lose access on their next refresh. Closing a dashboard only stops viewing. Replacing the live trip or leaving the page requests removal of both sender sessions. If removal cannot reach the server, access may remain until expiry. Revocation cannot erase copies someone already made.

The server binds to loopback and accepts same-origin JSON requests. It holds random session credentials, five-digit train numbers, sequence numbers, event types, applicable platform, delay or departure, and receipt and expiry times in memory. No audio, transcripts, passenger names, route names, location, keywords or contact details are shared. Crowd results contain counts and fact labels only. Sessions expire after 30 minutes and a server restart clears all sessions. Times on the dashboard are local receipt times.

Run `node --test tests/sync.test.js tests/privacy.test.js tests/relay.test.js` to exercise queueing, reconnects, privacy, consent and revocation without microphone access.

### Personalize listening

- **Railway** uses a five-digit train number first. Without a number, a supported announcement must start with the exact train name and destination in a recognized pattern. Try “Mumbai Rajdhani to Mumbai Central now boarding on platform 12” against the sample trip. A different train number, a name alone or a partial destination stays quiet. Matching ignores capitalization and punctuation. It does not translate names.
- **Settings → Show alert summaries in Hindi** switches the short instructions between Hindi and English. The speech language is a separate choice. Retained transcripts stay in the original language.
- **Sleep mode** requests a wake lock and dims the page during live listening. Only critical and emergency alerts interrupt. They attempt a longer chime and vibration even when both app settings are off. These overrides also apply to demo and text alerts while enabled. Device restrictions still apply. Keep the page open, visible and unlocked. A wake lock can fail and recognition can stop. Do not rely on this prototype to wake you.
- **Experimental profiles** are available under Settings. Enter a phrase, save and choose **Test with text**. For Airport, try “AI 101” with “AI 101 boarding at gate 3”. Hospital, Campus and Queue also require a listed trigger word or phrase. Custom matches just the chosen phrase. Keyword hits are important and can interrupt when awake, independently of railway delay settings. These are literal phrase checks and can match unrelated or negated speech. They do not validate flights, medical calls or queue positions.
- Changing the profile or phrase clears experimental history. Switching back to Railway restores the live trip. Demo always uses the sample railway trip. All profiles use the same limited set of emergency instructions.

### Accessibility and spoken alerts

In **Settings**, enable **Accessibility mode** for larger text, shorter instructions, high-contrast alert dialogs and a longer vibration pattern when vibration is enabled. Sleep mode still overrides app mutes for critical and emergency alerts. Use Tab and Shift+Tab to move through controls, Enter to activate buttons and Escape to close a dialog. Urgent alerts focus their heading and expose the instruction as the dialog description. Filtered transcripts stay available in History without announcing each one to screen readers.

**Read alerts aloud** is separate from the chime and off by default. Only a Cedar-approved interruption, including an allowed demo or text test, can start speech. Opening a history record does not replay it. Closing the dialog stops speech. SUNO selects a browser voice marked local for English or Hindi according to the summary setting. If none matches, a warning appears and the written alert stays available. SUNO does not select a remote voice. Microphone recognition can still use a remote provider and may hear the spoken alert. Device support varies.

Try “Train 12952 instead of platform 5, use platform 11” or “गाड़ी १२९५२ प्लेटफॉर्म पाँच के स्थान पर प्लेटफॉर्म बारह” in **Test with text**. Try “Train 12952 platform 7A” to see an unsupported platform stay quiet. The [noisy transcript tests](tests/noisy.test.js) report missed alerts, wrong alerts and incorrect updates separately across 40 synthetic examples. These are text tests, so the results do not measure real microphone accuracy.

### Try the new decisions

In **Test with text**, try “Please evacuate the station immediately!” or “कृपया स्टेशन तुरंत खाली करें।” for an emergency, then “Train 12952 will now depart at 18:05” for a quiet departure update. Enable delay and departure alerts in Settings and repeat the time test. Text tests use full confidence and do not enter session history.

An explicit 24-hour departure replaces the current estimate. A later delay uses the original schedule again. Earlier delays remain in the change log. For compatibility, direct calls to `decide()` still default to delay alerts enabled.

### Journey timeline and Ask SUNO

Run **Start demo**, dismiss the platform alert, then open **History**. The railway timeline shows status, platform, departure and the last announced total delay. Open a change to inspect its source text and confidence. The demo uses scripted times and full confidence. The transcript filters below the timeline cover the last 60 records.

In **Ask SUNO**, select “Has my platform changed?” to check the move from 5 to 12. Type a question or choose one of five suggestions about platform changes, expected departure, delay counts, important announcements or sleep updates. The English rules run in this tab without a model or network request. Answers can only reflect the active trip’s available records. They cannot predict arrivals or retrieve a live timetable.

Each changed delay counts once, including reductions. A repeated delay does not add to the count or the total. Sleep recaps cover the latest live railway sleep-mode listening session, including one in progress. The app does not detect actual sleep. Summaries include confirmed changes and retained emergency alerts. Safety announcements can fall out of the 60-record history. Demo, text tests and experimental profiles do not contribute to live railway recaps.

## Limits to explain in the demo

Speech recognition is the AI component. Extraction is a constrained grammar, so it can miss noisy, incomplete, mixed-language or split announcements. The optional browser speech provider may process audio remotely. SUNO does not save raw audio. Browser support and reported confidence vary. Recognition ends when the tab is hidden or the browser ends the session. A wake lock can fail. Silent mode, headphones and power saving can affect alerts. The initial train, clock, fog, platform and delays are sample data. Always check with railway staff. This prototype is unsuitable as the only way to wake a sleeping passenger.

## Team and submission

- [Work in parallel and preserve history](CONTRIBUTING.md)
- [Winter Hacks rules, demo plan and draft writeup](docs/WINTER-HACKS.md)
- [Credits and licences](docs/CREDITS.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md) records the original baseline and phase assignments.
- OpenAI Codex assisted with planning, programming, policy, interface design, tests, documentation and final verification. OpenAI image generation produced the station artwork.

This is a local project. No cloud deployment, registration, publication or submission is automated.
