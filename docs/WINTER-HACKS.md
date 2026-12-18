# Winter Hacks 2026

Checked on 18 December 2026 against the [event page](https://www.wemakedevs.org/aws/winter) and [rules](https://www.wemakedevs.org/aws/winter/rules). Recheck the form for changes. All times below are IST.

## Checklist for the captain

- [ ] Build within the event window, from 17 December at 08:00 through Sunday 20 December. The site lists the deadline as Sunday midnight. Aim to submit by 21:00 on Sunday and check the form’s actual countdown. Preserve the real Git history and stop work at the deadline.
- [ ] Check that each of the 1–4 team members is at least 18, a university student in India, individually registered with WeMakeDevs, checked into this event and on only one team. Different campuses are fine.
- [ ] Each member needs AWS Builder Center student verification. The general event permits completion after submission. The separate Amazon interview rules for 2027/2028 graduates say verification must predate participation. Check with the organisers if the timing is uncertain. An interview is discretionary and separate from prizes.
- [ ] Use only original event work and properly licensed dependencies. Verify authorship and history, credit all external work and list every AI coding tool used. Tour staff, judges and employees of the organisers or AWS should check prize exclusions. Follow the code of conduct.
- [ ] Show the winter problem and actual AWS execution. The official list includes local Cedar. Capture the policy file, terminal output and the passenger-facing result. Local execution is eligible without a cloud deployment.
- [ ] Test from a fresh clone and record a video shorter than three minutes. Upload to YouTube as unlisted or public and verify playback signed out. Judges use the submitted materials and there is no live presentation.
- [ ] Make the code repository public after checking for private material. Submit the repository URL, video URL and short writeup once through the Winter Hacks form. Save the confirmation. Participation gives organisers permission to showcase the project and team. Review the full linked terms, including recruitment data use.

## Recording plan · target 2 minutes 35 seconds

| Time | On screen | Narration |
|---|---|---|
| 0:00–0:18 | Demo trip, 16:55 crossed out and platform 5 | A passenger in New Delhi has already waited through five hours of winter fog. Similar train names and repeated announcements make it easy to miss a change. |
| 0:18–0:45 | Select Start demo. Let the full replay run. | Identify this as a scripted transcript simulation. Train 12951 passes. The five-hour delay repeats. A Hindi announcement for 12952 changes the platform to 12. |
| 0:45–1:05 | Open History and ask “Has my platform changed?” | Show 5 → 12 and the 21:55 departure estimate. Expand a timeline entry and explain that the assistant uses local history. |
| 1:05–1:35 | Show aws/interrupt.cedar and npm run demo side by side | Point to the three decisions under Demo replay. Cedar denies the other train and the repeat, then permits the platform change. Emergency instructions have a separate rule. |
| 1:35–2:05 | On a tested device use Live mic and read a new sentence, or show a clearly labelled text test | Say “Train one two nine five two will now depart from platform nine.” If speech recognition fails, show the text test honestly. |
| 2:05–2:35 | Show Accessibility mode, Hindi summaries and Privacy & connectivity | Explain the visible-tab requirement, possible remote speech processing and the limits of the local sharing prototype. Keep viewing codes off camera. Verify announcements with station staff. |

The judging categories are impact, meaningful AWS use, usability, execution and video quality. Show one complete scenario before the technical explanation.

## Short writeup draft

A five-hour fog delay in New Delhi means hearing the same updates over and over. A passenger who finally looks away can miss the one announcement that matters. SUNO AI watches a five-digit train number and turns a supported Hindi or English railway announcement into a readable update.

The browser provides speech recognition. SUNO compares each supported update with the trip and uses AWS Cedar locally through WebAssembly to decide whether to interrupt. The winter replay shows two announcements staying quiet before a Hindi platform change from 5 to 12 triggers a visual alert. The timeline and rule-based assistant explain what changed. Sleep mode can override app mutes for critical and emergency alerts.

SUNO is a foreground prototype. It has no live railway feed and cannot guarantee recognition in a noisy station. The browser’s speech provider may process audio remotely. Family and crowd sharing require separate consent and run on the same computer only. OpenAI Codex assisted with implementation, tests and documentation. OpenAI image generation produced the station artwork. See [credits](CREDITS.md) and the [verification guide](REFINEMENTS.md).

Before submission, add the actual contributors, every additional AI tool used, the device and browser tested, and only the results the team can demonstrate.
