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
- [ ] Provider account and server-side API credentials configured.
- [ ] Rights-cleared test track and original synthetic voice profile selected.
- [ ] One sample conversion reviewed for emotion, timing, and quality.
- [ ] Secure worker, cache, and storage implemented.
- [ ] Gameplay connected only to completed cached audio.

No paid generation or API request is triggered by this repository change.
