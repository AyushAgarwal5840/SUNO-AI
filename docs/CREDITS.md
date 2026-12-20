# Credits and disclosures

## Project and data

Ayush Agarwal led the project. Advik Mangal contributed the [refinements](https://github.com/AyushAgarwal5840/SUNO-AI/pull/1) merged into main. The SUNO AI concept, winter railway scenario and tagline came from the project brief. The [18 proposed refinements](REFINEMENTS.md) were supplied by the team. The announcements, schedules, test phrases and sharing samples are synthetic. No railway endorsement is implied.

## Software and assets

- [OpenAI Whisper](https://github.com/openai/whisper) and the multilingual small weights use the MIT license. [whisper.cpp b5907](https://github.com/ggml-org/whisper.cpp/tree/b5907) is MIT licensed. The installer fetches the Windows CPU package and [quantized weights](https://huggingface.co/ggerganov/whisper.cpp) separately, verifying the pinned hashes. No recognizer binary or weights are checked into Git.
- The announcement script and narration are original. The synthetic [audio fixture](../public/assets/announcement.flac) and walkthrough use Piper with the [en_US LJSpeech medium voice](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/ljspeech/medium) and the public-domain [LJ Speech dataset](https://keithito.com/LJ-Speech-Dataset/). [FFmpeg](https://ffmpeg.org/legal.html) was used for audio filtering, video assembly and the optional integration test. Neither the voice nor FFmpeg is bundled.
- The [Cedar contributors](https://github.com/cedar-policy/cedar) provide `@cedar-policy/cedar-wasm` 4.16.0 under the [Apache License 2.0](Apache-2.0.txt). The standalone build embeds the unmodified web bindings and engine. SUNO’s [interruption policy](../aws/interrupt.cedar) runs locally.
- The browser supplies speech recognition, speech synthesis, sound generation, vibration and screen wake lock where supported. The browser’s recognition service may process audio remotely. Spoken alerts use voices marked local. No speech model or recorded conversation is bundled.
- The optional local sharing prototype uses Node’s built-in HTTP and crypto modules and browser APIs. Ask SUNO uses rules over tab history. Neither feature requires an external AI or messaging service.
- OpenAI image generation produced [the winter station artwork](../public/assets/winter.png). The interface uses inline vector icons, a CSS waveform and system fonts.

## AI assistance

OpenAI Codex assisted with the original application, the [implementation plan](IMPLEMENTATION_PLAN.md), all six implementation phases and the final review. Work included parsing and matching, Cedar policy integration, confidence and repeat handling, journey memory, bilingual instructions, profiles, sleep and accessibility controls, timeline and assistant, privacy and reconnect logic, local sharing, synthetic test cases, browser checks and documentation.

Keep this file and the dependency licence with redistributed builds. The repository history records individual contributions.
