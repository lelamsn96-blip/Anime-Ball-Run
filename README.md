# Anime Ball Run

A top-down anime rhythm game for phone browsers: a portrait ball runs a winding corridor and bounces off the walls on the beat.

**Play:** https://lelamsn96-blip.github.io/Anime-Ball-Run/

## Your own music

- Choose an MP3/WAV/M4A/OGG file from your Android phone, or paste a direct audio-file URL that allows browser CORS access. The original file is decoded locally in the browser.
- To switch between five converted singing voices during a run, first prepare five full-song mixes with the [Kaggle five-voice notebook](tools/Anime_Ball_Run_Five_Voice_Colab.ipynb). It separates vocals, converts them with Seed-VC, and mixes each converted vocal with the same instrumental.
- Add one song and five consented voice-reference clips (`voice1` through `voice5`) to a private Kaggle Dataset, attach it to a Kaggle Notebook with GPU enabled, and run the notebook cells from top to bottom. Free GPU access is not guaranteed; the notebook has not yet been verified in a live Kaggle GPU session.
- Download and extract the resulting ZIP on your phone. In the game, choose all five files named `anime_ball_run_voice_1.mp3` through `anime_ball_run_voice_5.mp3` in the five-voice upload field. The game prepares the five tracks locally and crossfades between them when you collect characters.
- Use only songs you have rights to process and voice references you own or have explicit permission to use. Do not imitate an actor or celebrity without consent. The Kaggle notebook processes files in its temporary runtime; review the model's license before redistribution.

## How it plays
- The ball moves by itself. Tap (or press Space) as it hits a wall: Perfect ±70 ms, Good ±140 ms, otherwise Miss. Misses drain health.
- Pickups on the path switch the singer between five randomly chosen characters.
- Watch mode (Settings) plays with no tapping and no game over.
- If taps feel early or late on your phone, adjust "Tap timing offset".

## Where things come from
- **Characters:** casts of 100 anime franchises from the [AniList](https://anilist.co) API (non-commercial use), cached on the device, guest characters via the Wikipedia API, plus a built-in list that shows name badges when no portrait is available. Portraits belong to their rights holders and are linked, not stored here. This is a fan project: get permission before any commercial release.
- **Music:** original songs generated in the browser, Creative Commons / public-domain tracks found on Wikimedia Commons (credited on screen), and converted tracks listed in `assets/songs/manifest.json`.
- **Voices:** see `AUDIO_PIPELINE.md`. Built-in songs use a synthesiser, which the screen says is not AI conversion. No actor's or celebrity's voice is used.

## Develop
    python3 -m http.server          # then open http://localhost:8000
    node tests/core.test.mjs        # logic tests
    python3 tests/e2e.py            # browser test (needs Playwright), external services mocked

Every push to `main` deploys to GitHub Pages, then plays the live site and saves the log and screenshots on the `ci-results` branch.

## Known limits
- Not yet tried on a physical phone.
- Beat detection assumes a steady tempo.
