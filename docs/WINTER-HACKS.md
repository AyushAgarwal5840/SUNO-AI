# Winter Hacks 2026

Checked on 20 December 2026 against the [event page](https://www.wemakedevs.org/aws/winter) and [rules](https://www.wemakedevs.org/aws/winter/rules). Recheck the form for changes. All times below are IST.

## Checklist for the captain

- [ ] Build within the event window, from 17 December at 08:00 through Sunday 20 December. The site lists the deadline as Sunday midnight. Aim to submit by 21:00 on Sunday and check the form’s actual countdown. Preserve the real Git history and stop work at the deadline.
- [ ] Check that each of the 1–4 team members is at least 18, a university student in India, individually registered with WeMakeDevs, checked into this event and on only one team. Different campuses are fine.
- [ ] Each member needs AWS Builder Center student verification. The general event permits completion after submission. The separate Amazon interview rules for 2027/2028 graduates say verification must predate participation. Check with the organisers if the timing is uncertain. An interview is discretionary and separate from prizes.
- [ ] Use only original event work and properly licensed dependencies. Verify authorship and history, credit all external work and list every AI coding tool used. Tour staff, judges and employees of the organisers or AWS should check prize exclusions. Follow the code of conduct.
- [ ] Show the winter problem and actual AWS execution. The official list includes local Cedar. The video shows the local decisions, active policy and passenger-facing result. No native app, mobile build or APK is specified. Local execution is eligible without a cloud deployment.
- [ ] Test from a fresh clone and record a video shorter than three minutes. Upload to YouTube as unlisted or public and verify playback signed out. Judges use the submitted materials and there is no live presentation.
- [ ] Confirm the public repository includes the final release and no private material. Submit the repository URL, video URL and short writeup once through the Winter Hacks form. Save the confirmation. Participation gives organisers permission to showcase the project and team. Review the full linked terms, including recruitment data use.

## Demo guide

The 1 minute 53 second walkthrough uses captured app screens, synthesized narration and a separate synthetic announcement. The first scenario replays text. The recording test runs the local model. No physical phone or live station test is claimed.

| Time | What to check |
|---|---|
| 0:00 | Winter fog and the watched train |
| 0:17 | Scripted replay, repeated delay and Hindi platform change |
| 0:44 | AWS Cedar decisions and active policy |
| 1:02 | Journey history and Ask SUNO |
| 1:12 | Local Whisper input and synthetic announcement |
| 1:32 | Actual recognition result and foreground limitations |

## Submission text

**Never miss an announcement meant for you.**

Fog has delayed the Mumbai Rajdhani by five hours. At New Delhi station, a passenger waiting for train 12952 hears updates for 12951, repeated delays and finally a platform change in Hindi. Missing just that last sentence could mean missing the train.

SUNO listens while the web app is open. Local Whisper turns short audio clips into text. SUNO checks English and Hindi railway phrases against the selected journey and keeps a timeline passengers can query. Large text, bilingual instructions and optional vibration help passengers who cannot hear the public address system clearly.

AWS Cedar runs in the browser through WebAssembly. Its policy evaluates the train match, confidence, urgency, previous updates and passenger preferences. In the winter replay it denies the other train and the repeated delay, then allows the change from platform 5 to 12. Passengers can inspect each decision and the active policy.

The replay uses scripted text. A separate test transcribes a quiet synthetic recording with echo and identifies 12952 and platform 12. Real station noise can still cause misses. SUNO has no live railway feed and needs a visible tab.

Ayush Agarwal integrated the release with Advik Mangal’s earlier refinements. OpenAI Codex assisted with planning, code, testing and documentation. OpenAI image generation supplied the artwork. Piper synthesized the sample and narration. Software and model credits are in docs/CREDITS.md.

Repository — https://github.com/AyushAgarwal5840/SUNO-AI
