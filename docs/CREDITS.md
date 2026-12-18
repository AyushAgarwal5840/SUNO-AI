# Credits and disclosures

## Project and data

The SUNO AI concept, winter railway scenario and tagline came from the project brief. The [18 proposed refinements](REFINEMENTS.md) were supplied by the team. The announcements, schedules, test phrases and sharing samples are synthetic. No railway endorsement is implied.

## Software and assets

- The [Cedar contributors](https://github.com/cedar-policy/cedar) provide `@cedar-policy/cedar-wasm` 4.16.0 under the [Apache License 2.0](Apache-2.0.txt). The standalone build embeds the unmodified web bindings and engine. SUNO’s [interruption policy](../aws/interrupt.cedar) runs locally.
- The browser supplies speech recognition, speech synthesis, sound generation, vibration and screen wake lock where supported. The browser’s recognition service may process audio remotely. Spoken alerts use voices marked local. No speech model or recorded conversation is bundled.
- The optional local sharing prototype uses Node’s built-in HTTP and crypto modules and browser APIs. Ask SUNO uses rules over tab history. Neither feature requires an external AI or messaging service.
- OpenAI image generation produced [the winter station artwork](../public/assets/winter.png). The interface uses inline vector icons, a CSS waveform and system fonts.

## AI assistance

OpenAI Codex assisted with the original application, the [implementation plan](IMPLEMENTATION_PLAN.md), all six implementation phases and the final review. Work included parsing and matching, Cedar policy integration, confidence and repeat handling, journey memory, bilingual instructions, profiles, sleep and accessibility controls, timeline and assistant, privacy and reconnect logic, local sharing, synthetic test cases, browser checks and documentation.

Keep this file and the dependency licence with redistributed builds. Before submission, add any further contributors, tools, code, models or assets used by the team.
