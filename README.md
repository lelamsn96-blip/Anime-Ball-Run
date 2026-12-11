# Anime Ball Run

A top-down anime rhythm game for phone browsers: a portrait ball runs a winding corridor and bounces off the walls on the beat.

**Play:** https://lelamsn96-blip.github.io/Anime-Ball-Run/

## Your own music

- Choose an MP3/WAV/M4A/OGG file from your Android phone, or paste a direct audio-file URL that allows browser CORS access. The original file is decoded locally in the browser.
- **Android cloud conversion:** open the [Android Google Colab notebook](https://colab.research.google.com/github/lelamsn96-blip/Anime-Ball-Run/blob/main/tools/Anime_Ball_Run_Android_Colab.ipynb) from your phone. The cloud GPU separates the song, converts the vocal stem into five supplied reference voices with Seed-VC, and remixes each voice over the same instrumental.
- Upload one song plus five clean short reference clips named `voice1` through `voice5`. Use only voices you have permission to use; public English dub credits do not grant permission to reproduce a performer's voice. Results are not guaranteed to sound identical to the references.
- Free Colab GPU access is not guaranteed, and the notebook has not yet been verified in a live GPU session. Download and extract its ZIP, then choose the five `anime_ball_run_voice_1.mp3` through `anime_ball_run_voice_5.mp3` files together in the game's **Import five converted tracks** picker. The game caches them locally in that browser/device.
- The older [Kaggle synthetic-reference notebook](tools/Anime_Ball_Run_Five_Voice_Colab.ipynb) remains available for testing the pipeline without uploading voice references.
- Use only songs you have rights to process. The notebook runs in a temporary Kaggle runtime; files are not uploaded to this repository by the notebook.

## How it plays
- The ball moves by itself along a winding top-down corridor. Tap (or press Space) at wall contacts: Perfect ±70 ms, Good ±140 ms, otherwise Miss. Misses affect score/combo only; the song always continues to the end.
- Pickups on the path switch the singer between five randomly chosen characters.
- Watch mode (Settings) plays with no tapping.
- If taps feel early or late on your phone, adjust "Tap timing offset".

## Where things come from
- **Characters:** casts of 100 anime franchises from the [AniList](https://anilist.co) API (non-commercial use), cached on the device, guest characters via the Wikipedia API, plus a built-in list that shows name badges when no portrait is available. Portraits belong to their rights holders and are linked, not stored here. This is a fan project: get permission before any commercial release.
- **Music:** original songs generated in the browser, Creative Commons / public-domain tracks found on Wikimedia Commons (credited on screen), and converted tracks listed in `assets/songs/manifest.json`.
- **Voices:** see `AUDIO_PIPELINE.md`. Built-in songs use a synthesiser, which the screen says is not AI conversion. No actor's or celebrity's voice is used.
- **English dub credits:** the menu checks AniList's English voice-actor credits for each exact selected character and displays the result with an anime-source link. Missing entries are shown as unlisted, never filled with another character's actor. These credits identify performers only; they do not grant permission to clone or synthesize a performer's voice.

## Develop
    python3 -m http.server          # then open http://localhost:8000
    node tests/core.test.mjs        # logic tests
    python3 tests/e2e.py            # browser test (needs Playwright), external services mocked

Every push to `main` deploys to GitHub Pages, then plays the live site and saves the log and screenshots on the `ci-results` branch.

## Known limits
- Not yet tried on a physical phone.
- Beat detection assumes a steady tempo.
