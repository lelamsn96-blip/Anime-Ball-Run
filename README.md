# Anime Ball Run

A mobile-first 3D browser game prototype built with Three.js.

## Play locally
Open `index.html` from a static web server. The game loads Three.js from jsDelivr and anime/character metadata from the public Jikan API, so an internet connection is required.

## GitHub Pages
The workflow in `.github/workflows/pages.yml` publishes the repository root to GitHub Pages on every push to `main`. In the repository settings, set **Pages → Build and deployment → Source → GitHub Actions**.

## Current prototype features
- Procedurally winding 3D cave track with rails and cave ribs.
- One controllable ball, touch controls and keyboard controls.
- Wall bounce, distance scoring, collectible character changes.
- 150+ anime titles with title search and random-anime mode.
- Character data lookup through Jikan API when available.
- Optional user-selected local music file.\n- Large randomized Jamendo catalog loader: fetches up to 200 tracks per genre across 10 genres, deduplicates tracks, filters to CC BY / CC BY-SA / CC0-style licenses, shuffles without repeats until the available pool is exhausted, then reshuffles.\n- Track changes automatically when a song ends, with a NEXT button.

## Known limitations (not hidden)
- This is an early playable prototype, not a finished commercial game.
- AI singing/character voice generation is not integrated. It needs a chosen provider, a server-side API proxy and an API key supplied by the project owner.
- Jamendo catalog access requires a free Jamendo developer `client_id` entered in the game. The API requires this ID; the catalog has hundreds of thousands of tracks, but actual returned results depend on API limits, tags and license filters.\n- The game only includes returned tracks whose license URL matches CC BY, CC BY-SA or CC0 patterns; attribution/license details are displayed while playing. Check each track's exact license before public/commercial release.\n- The game does not bundle copyrighted anime openings or endings.
- Character images depend on Jikan availability and its rate limits.
- The 3D collision is currently a lane-boundary model aligned to the track rails, not a full rigid-body physics simulation.
- It has not yet been tested on a range of physical Android devices.

## Next development priorities
1. Browser/device validation and collision refinement.
2. Better anime character asset caching and fallback handling.
3. Power-ups, hazards, and audio timing.
4. Server-side voice-generation integration after the owner chooses and configures a provider.
