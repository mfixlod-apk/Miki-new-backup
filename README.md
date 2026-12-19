# MFIX Cloud

MFIX Cloud is a cross-device photo and video backup client managed by the Homedroid tablet. The only configured backup destination is the user's own **Google Photos** account.

This repository is separate from `unlimited-cloud-storage`; that existing Telegram-based app remains untouched.

## Product decision

- **Destination:** Google Photos only. No Telegram, local archive, or second cloud destination.
- **Homedroid:** control plane for device registration, backup jobs, status, settings, and account connection. It is not a permanent media-storage server.
- **Android:** background backup client. Lumen is being evaluated as an Android foundation/reference, but its current Google upload implementation uses unofficial Google mobile endpoints. MFIX Cloud must not silently inherit that risk.
- **iPhone:** start with a Safari-installable web app for user-selected uploads. Reliable automatic background backup on iOS requires a native iOS app; a web app cannot promise continuous background uploads.
- **Google account:** each user connects their own Google account using OAuth. Google Photos APIs do not support service accounts.

## Google Photos integration

The initial implementation will use Google's documented Photos Library API upload flow:

1. Obtain user authorization with the minimum required OAuth scopes.
2. Upload media bytes and receive an upload token.
3. Create the media item in the user's Google Photos library.
4. Record the upload result and item ID in MFIX Cloud (not a second copy of the media).

The official upload scope is `https://www.googleapis.com/auth/photoslibrary.appendonly`. To read back media created by MFIX Cloud, use `https://www.googleapis.com/auth/photoslibrary.readonly.appcreateddata`.

Important API boundary: since March 31, 2025, the Library API is limited to media and albums created by the application. MFIX Cloud must not promise to browse or manage a user's entire existing Google Photos library through this API.

## Architecture

- **Homedroid service:** authenticated API, device registry, upload-job metadata, status, retry coordination, and OAuth token handling.
- **Android client:** folder selection, background scheduling, upload queue, resumable/retry behavior, and per-file status.
- **iPhone web client (MVP):** explicit photo/video selection, upload progress, retry, and install-to-home-screen support.
- **Google Photos:** the only long-term media destination. Homedroid should not retain originals after a successful transfer; temporary streaming/buffering must be minimized and cleaned up.

See [Architecture and implementation plan](docs/ARCHITECTURE.md).

## Lumen evaluation

[Lumen](https://github.com/Reiux/lumen-android) is an open-source Android backup client licensed under GPL-3.0. Its README documents folder backup, original-quality uploads, queue/retry, and background scheduling. It also warns that it uses unofficial Google mobile upload endpoints and that Google may sign out, rate-limit, or restrict accounts.

Before copying or adapting Lumen code, we must:
- inspect the exact modules and dependencies involved;
- preserve GPL-3.0 obligations for any derivative distribution;
- replace or isolate unofficial upload code in favor of the documented Google Photos API;
- test OAuth and upload behavior with a secondary Google account before personal-account use.

## Security requirements

- Never ask for or store a Google password.
- Use OAuth consent and least-privilege scopes.
- Protect refresh tokens at rest; never expose client secrets or refresh tokens to browser JavaScript.
- Authenticate every device-to-server request.
- Do not persist photo/video originals on Homedroid.
- Provide disconnect/revoke and account-data deletion controls.
- Keep local originals until the user verifies the Google Photos backup.

## Roadmap

1. **Foundation:** document the API contract, configure Google OAuth, and create the Homedroid service skeleton.
2. **iPhone MVP:** sign in, select photos/videos, upload to Google Photos, and show per-item results.
3. **Android MVP:** connect an Android client, select folders, queue uploads, and retry failures.
4. **Reliability:** resumable uploads, duplicate handling, network/charging rules, and clear backup history.
5. **Automatic iOS backup:** evaluate a native iOS client; do not claim background automation from Safari alone.

## References

- [Google Photos API authorization](https://developers.google.com/photos/overview/authorization)
- [Google Photos API changes](https://developers.google.com/photos/support/updates)
- [Google Photos upload guide](https://developers.google.com/photos/library/guides/upload-media)
- [Google Photos API policy](https://developers.google.com/photos/support/api-policy)
- [Lumen Android source](https://github.com/Reiux/lumen-android)
