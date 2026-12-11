# Singing voice conversion (prepared before play)

`.github/workflows/voices.yml` runs `tools/convert.py` on GitHub Actions (CPU, free for public repositories):

1. Download a song from `tools/voices.json` whose license allows changes.
2. Demucs splits it into vocals and instrumental.
3. Seed-VC (singing mode, F0-conditioned) converts the vocals into an original voice. The reference audio is generated with espeak-ng, so no real person's voice is imitated.
4. Checks: duration, silence, timing lag, loudness-envelope correlation, melody (pitch) agreement, and that the voice actually changed. Lyric word match is reported.
5. Passing voices are mixed with the instrumental, saved to `assets/songs/` and listed in `manifest.json`. Failing voices are not listed.

The game only ever loads finished files. Reports are on the `ci-results` branch under `voices/`.

To add a song, add it to `tools/voices.json` (check its license) and push.

Seed-VC is GPL-3.0 and archived upstream. It is used as a build tool only and none of its code ships with the game.
Source track: "Flutter By Butterfly" by Josh Woodward, CC BY 3.0 US.
