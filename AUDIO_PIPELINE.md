# Audio conversion pipeline (pre-processing)

## Goal

Prepare converted tracks before a round starts. Gameplay must only play a completed, cached audio file; it must never wait for a conversion job.

## Verified candidate integration

Soundverse Enterprise documents a dedicated `POST /v1/revoicings` workflow:
- Upload an audio file first with `POST /v1/files`.
- Submit its `song_file_id`, an original synthetic `voice_style` description, and the required license tier.
- The provider transcribes lyrics, separates vocals/instrumental, regenerates the vocal while aiming to preserve lyrics and melody, trims it to the source duration, mixes it back, and renders one file.
- Poll `GET /v1/generations/{task_id}` or use its event stream until the task is complete.
- The workflow is billed per processing step; there is no single fixed per-song price.

Official docs: https://platform.soundverse.ai/docs/revoicing

This is a candidate provider, not an active integration. No API key, paid job, or converted track has been created.

## Required backend design

1. Accept only a track that the game is permitted to process and store.
2. Create a stable cache key from source-track ID + original synthetic voice-profile ID + conversion settings + provider/model version.
3. Check the cache before submitting a job.
4. Submit conversion jobs from a server-side worker. Never expose provider API keys in browser code or the public repository.
5. Persist task ID and status; retry transient failures with bounded backoff and idempotency.
6. When complete, validate the output (duration, decodability, non-empty audio, expected sample rate/format) and store it in object storage.
7. Mark the track playable only after validation. The game client receives a signed playback URL for the finished file.
8. Keep the original instrumental and converted vocal/master as separate assets when the provider exposes them, so mix levels can be adjusted later.
9. Limit concurrent jobs and show a preparation queue outside gameplay.

## Voice and performance requirements

- Use an original, fictional synthetic voice profile for each game character.
- Do not imitate a real voice actor or a recognizable person's voice without explicit authorization.
- Evaluate emotional delivery (energy, softness, intensity, phrasing), pitch stability, intelligibility, timing, and mix quality before accepting a result.
- A voice-style text prompt may not guarantee a consistent, identifiable character voice or perfect emotional transfer. This must be tested with a small, rights-cleared sample before committing to a large library.

## Current status

- [x] Pre-processing architecture documented.
- [x] Candidate revoicing workflow verified against provider documentation.
- [x] Rights-cleared first test-song candidate identified.
- [x] Official open-source SVC demo page identified.
- [ ] Provider account and server-side API credentials configured.
- [ ] Original synthetic singing-voice reference prepared.
- [ ] One sample conversion completed and reviewed for emotion, timing, and quality.
- [ ] Secure worker, cache, and storage implemented.
- [ ] Gameplay connected only to completed cached audio.

No paid generation or API request is triggered by this repository change.

## Open-source SVC candidates researched (2026-12-11)

### Primary candidate: SoulX-Singer-SVC
- Official repository: https://github.com/Soul-AILab/SoulX-Singer
- Official hosted demo: https://huggingface.co/spaces/Soul-AILab/SoulX-Singer
- The project describes direct audio-to-audio singing voice conversion intended to preserve melody, rhythm, and lyrics without lyric/MIDI transcription.
- The official README states that the hosted Space was updated to support SVC on 2026-03-16.
- The repository includes an SVC inference script and a separate SVC WebUI entry point.
- The repository states Apache-2.0 licensing for its code/model release.
- Important limitation: its own setup requires Python dependencies and downloaded model/preprocessing weights. Its README describes preprocessing inputs (including vocal separation and F0); it is not a ready-made game API. Hosted Space availability and free compute are not guaranteed.
- Best first open-source candidate for a controlled quality test, subject to confirming actual hosted inference availability at test time.

### Rights-cleared first test-song candidate
- Track: "Come Inside (pell)" by Madam Snowflake.
- Source: https://ccmixter.org/files/snowflake/59563
- The source page identifies it as a 3:28 vocal/pell recording, with downloadable vocal stems, and states Creative Commons Attribution 3.0 (CC BY 3.0).
- Attribution is required. Check the current license page and include the creator/title/license credit in any distributed converted result. The license of this track does not grant rights to unrelated recordings.
- This is a candidate source, not a completed conversion.

### Secondary candidate: Seed-VC
- Official repository: https://github.com/Plachtaa/seed-vc
- It documents a zero-shot SVC mode using a reference voice sample and an F0-conditioned singing conversion path.
- The upstream GitHub repository is archived/read-only (archived November 21, 2025) and uses GPL-3.0. This makes it a secondary research candidate rather than the preferred production dependency.
- It requires a compute environment capable of running the model; the user's Android browser should not be expected to perform inference locally.

### Test acceptance criteria
Use one rights-cleared short song excerpt and one original synthetic singing-voice reference. Compare source and output for:
1. Same lyric content and intelligibility.
2. Melody and pitch contour retained.
3. Timing, phrase boundaries, and duration retained.
4. Expressive dynamics and emotional phrasing retained rather than flattened.
5. No severe artifacts, clipping, silence, or instrumental damage after mixing.

Do not claim a model passes until an actual converted output has been listened to and checked. The current repository has not run either model and has no converted test output attached.

## Live availability check (2026-12-11)
- Rechecked the official SoulX-Singer Hugging Face Space during this session: the public Space page currently reports **"Running on Zero"**. This means the page is not currently presenting a ready inference runtime; no conversion can be submitted or verified from that hosted demo at this time.
- The official project README confirms that SoulX-Singer-SVC is audio-to-audio singing voice conversion and describes preserving melody, rhythm, and lyrics, but its self-host instructions require Python dependencies and pretrained model/preprocessing weights. It is not a drop-in browser API.
- A separate third-party page describing a hosted Seed-VC singing converter was found, but its live upload/inference availability, privacy terms, retention policy, and licensing were not independently verified. It is therefore **not approved as a production dependency**.
- This check did not upload audio, start a job, spend credits, or produce a converted track.
