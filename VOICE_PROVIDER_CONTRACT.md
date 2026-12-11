# Authorized character-singing provider contract

Status: design only. No voice-conversion provider is currently connected.

## Required user experience

1. The game reads the five characters in the current cast automatically.
2. The server checks an approved provider catalogue for an exact character/model match.
3. The user selects one song. No manual upload of five reference recordings.
4. The provider separates or otherwise preserves the instrumental and creates five synchronized vocal versions, one per selected character.
5. The game loads the five same-duration mixes and switches the active mix when the player collects a character orb.
6. Missing or unauthorized models are marked unavailable. Never silently substitute a generic voice or claim an unofficial model is the official character voice.

## Provider acceptance requirements

A provider is eligible only when its written terms or a written agreement allow all of the following:
- Automated API access from this game.
- The intended private/non-commercial use and the relevant deployment model.
- Singing voice conversion, not just speech text-to-speech.
- Use of each model's voice identity for the requested character, with all required performer and character/IP permissions.
- Server-side processing and return of generated audio.
- The required territory, age/guardian, retention, and user-consent conditions.

A public model name, a character label, or a voice actor credit is not proof of permission or official identity.

## Proposed server API (not implemented)

### `GET /api/voice-catalog?characters=<encoded-json>`

Returns exact matches only:

```json
{
  "provider": "approved-provider",
  "matches": [
    {
      "character": "Character Name",
      "series": "Anime Title",
      "model_id": "provider-model-id",
      "language": "ja",
      "singing_conversion": true,
      "rights_status": "verified"
    }
  ],
  "missing": []
}
```

The rights status must come from the provider or written agreement review, not from a model title.

### `POST /api/voice-jobs`

Multipart fields:
- `song`: user-selected audio file.
- `cast`: JSON array of exactly five `{character, series, model_id}` entries returned by the approved catalogue.

The server validates model IDs against its allowlist, enforces upload/duration limits, and keeps provider credentials server-side. It rejects unknown model IDs and models without verified singing and usage permissions.

### `GET /api/voice-jobs/{job_id}`

Returns `queued`, `processing`, `complete`, or `failed`. A completed job returns five synchronized audio URLs or five audio assets with the same start time, duration, and sample rate. The instrumental must remain aligned in every output.

## Security and privacy

- Never put provider API keys in `index.html`, browser JavaScript, GitHub Pages, or public repository secrets.
- Use a server-side proxy with rate limits, file-size limits, authentication/abuse controls, and short-lived result URLs.
- Do not retain uploaded songs or generated audio longer than needed; document retention and deletion.
- Do not fetch model catalogues by scraping a provider website. Use only documented, authorized APIs.
- Do not clone or upload performer reference recordings without all necessary permissions.
- The game must continue to work with original-song playback when the provider is unavailable.

## Current implementation

The game currently supports user-uploaded songs as original playback and its existing built-in music. Character singing conversion is not active. The UI intentionally states this instead of presenting the old five-reference-file Colab workflow as automatic character conversion.
