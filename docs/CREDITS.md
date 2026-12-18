# Credits

- OpenAI Codex assisted with the Phase 6 loopback relay, separate consent controls, local family dashboard, aggregate comparisons, synthetic samples and tests. The prototype uses Node’s built-in HTTP and crypto modules and browser APIs. No external messaging provider or new dependency was added.

- OpenAI Codex assisted with Phase 5 transcript minimization, privacy disclosures, connection status, the in-memory queue and simulated receiver tests. The tests use synthetic updates. No relay, external service, model or dependency was added.

- OpenAI Codex assisted with Phase 4 accessibility controls, English and Hindi phrase handling, synthetic test cases and documentation. Optional spoken instructions use the browser’s speech synthesis API with voices marked local. No speech model, audio recording, external translation service or dependency was added.

- OpenAI Codex assisted with the Phase 3 journey timeline, question matching, demo timestamps, tests and documentation. Ask SUNO uses local rules over the trip history. It does not use a language model or external question service.

- OpenAI Codex assisted with Phase 2 train matching, bilingual instructions, experimental keyword configurations, sleep mode, policy, tests and documentation. The example phrases are synthetic. No additional dependencies, recordings or translation services were introduced.

- OpenAI Codex assisted with Phase 1 confidence and urgency rules, repeat detection, trip history, departure and safety phrases, Cedar changes, UI and synthetic tests. No additional models, dependencies or recordings were used.

- The [implementation plan](IMPLEMENTATION_PLAN.md) maps the team’s 18 proposed refinements to the existing code. OpenAI Codex assisted with the review and plan. Phase 0 introduced no runtime dependencies, models or assets.

- The SUNO AI concept, winter railway use case and tagline came from the project brief. The sample announcements, schedule and delay are fictional demonstration data. No railway endorsement is implied.
- The [Cedar contributors](https://github.com/cedar-policy/cedar) provide the [Cedar WebAssembly package](https://www.npmjs.com/package/@cedar-policy/cedar-wasm), version 4.16.0, under the [Apache License 2.0](Apache-2.0.txt). The standalone build embeds the unmodified web bindings and engine. Our project-specific policy lives in aws/interrupt.cedar.
- The browser supplies speech recognition, sound synthesis, vibration and wake lock APIs where available. The build includes no third-party speech model or recorded conversations.
- OpenAI Codex assisted with programming, tests, documentation and design. OpenAI image generation produced public/assets/winter.png for this project. The icons and waveform are inline vector and CSS code. System fonts are used.
- Keep this file and the dependency licence with redistributed builds. Future contributors should add their external sources, licences and AI tools here before recording or submitting.
