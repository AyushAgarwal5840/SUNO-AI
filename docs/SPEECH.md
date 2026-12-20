# Testing station audio

## Set up once

The demo uses scripted transcripts. Speaker mode uses a real local recognizer. On Windows x64 with Node.js 22+ and Python 3.10+, double-click Start-SUNO.cmd and open http://127.0.0.1:4180/ in Chrome. The launcher installs missing files. For manual setup from the repository root run the following.

```sh
npm ci --ignore-scripts
npm run setup:speech
npm start
```

The manual start uses http://127.0.0.1:4173/ by default. Use the printed 127.0.0.1 address. The local API checks the exact origin. The installer verifies SHA-256 values for the official whisper.cpp b5907 Windows x64 release and the quantized multilingual small model. Allow about 200 MB of downloads on first use. Use a modern CPU with the necessary Windows runtime. The application uses CPU inference and needs no AWS profile or GPU.

On macOS or Linux build the [whisper.cpp CLI](https://github.com/ggml-org/whisper.cpp/tree/b5907) with its runtime libraries. Place a working executable or symlink at `.local-speech/Release/whisper-cli`. Download the [multilingual small Q5_1 weights](https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-small-q5_1.bin) into `.local-speech/` and check the digest against scripts/setup-speech.py. Restart the server. These platforms have not been tested.

## Reproduce the speaker case

1. Use **Live mic** with train **12952** starting on **05**. Pick **Speaker · Local Whisper** and **English**. Click **Test sample audio**. The included quiet, band-limited synthetic recording with echo should show an audio test result with platform 12 and Cedar Allow. Your trip and history stay unchanged.
2. Choose **Show temporary transcript** for a controlled test. Click **Start listening → Enable microphone**. Wait for **Mic connected** and check the input name. After permission, you can stop and select a different microphone. Prefer the laptop microphone over a headset mic.
3. Play a single announcement from another device about 20–30 cm away, at moderate volume. For example, “Train number one two nine five two will now depart from platform twelve.” Keep SUNO visible. Pause the recording for two seconds and wait for local processing. Use **Stop listening** if the room stays noisy. Stop releases the input immediately and finishes any queued audio.
4. Check **What SUNO heard**, **Recent announcements** and **History**. A clear changed platform for this train should interrupt once. Repeat the same audio to check it stays quiet. Edit the trip back to platform 5 before repeating the first test.
5. For Hindi speech choose **हिन्दी**. Auto language detection may be less reliable on short or mixed-language clips. The alert summary language is separate.

| Symptom | Check |
|---|---|
| Level stays quiet | Check the input name and microphone permission. Move the phone closer. If available, temporarily turn off voice isolation in the input device settings. The OS can process sound before Chrome receives it. |
| Meter peaks or clips | Reduce playback volume or increase the distance. |
| Sound, no words | Try one sentence with no music. Match the input language. Use **Open audio file** on the original clip to isolate room and microphone effects. |
| Words, no alert | Check the five digits, confidence, current platform, ambiguity and Cedar decision. A different train, repeat or unconfirmed result should stay quiet. |
| Speaker mode absent | Start the server after setup. The standalone HTML offers only the scripted demo and supported browser features. |

## How it works

The input requests mono capture without echo cancellation, automatic gain control or browser noise suppression. A high-pass filter cuts low rumble. A worklet feeds 100 ms frames at 16 kHz to the level meter and silence detector. Each short window is normalized with a gain limit, then sent as PCM to this machine's loopback server. It runs whisper.cpp without a prompt containing the watched train. Long continuous windows split at 21 seconds with six seconds of overlap. Continuous background noise can delay results. Multiple train numbers in one window are rejected.

The local score takes the smaller of the average token probability and the average recognized numeric-token probability. Particularly uncertain numeric tokens cap the result below the alert threshold. This is a heuristic. It does not measure real-world accuracy. Test files must be playable by the browser, at most 10 MB and 0.5 to 25 seconds long. The supplied sample is synthetic. No request goes to a cloud speech service in Speaker mode. Audio stays in memory. Temporary transcript JSON is removed after processing. An abrupt process termination may leave temporary files.

## Repeatable checks

Run `npm test` for parsing, controls, microphone lifecycle, request limits, privacy and policy tests. With FFmpeg on PATH and Whisper installed, run `npm run test:audio` for the recording through the audio segmenter, server, model and Cedar. Run `node scripts/audio-check.js your-clip.wav hi` for a permitted Hindi clip. This diagnostic prints transcript text to the terminal. Use synthetic material and avoid private audio.

Windows and Chrome checks covered narrow layouts, file playback and separate scripted replay. The synthetic sample decoded the correct train and platform even though “train” became “training.” A recording check cannot certify a physical speaker, station acoustics, device vibration, background operation or real-world Hindi recognition. Keep the app visible and confirm changes with railway staff.
