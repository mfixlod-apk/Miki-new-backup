# MFIX Cloud — Architecture and implementation plan

## 1. Agreed product behavior

The only permanent backup destination is the Google Photos account explicitly connected by the user. Homedroid coordinates devices and jobs; it is not a second cloud drive.

### Explicit non-goals for the first version
- No Telegram destination.
- No local permanent copy on Homedroid.
- No general-purpose browser for the user's entire Google Photos library.
- No promise of continuous iOS background backup from Safari/PWA.

## 2. Components

### Homedroid control plane
Responsibilities:
- Device registration and revocation.
- Google OAuth callback and secure refresh-token storage.
- Per-device backup preferences and job metadata.
- Upload status, retries, and health endpoint.
- No permanent storage of original photo/video files.

The existing MFIX WhatsApp service (port 3001) and MFIX Master service (port 3002) must remain untouched. Allocate a new, dedicated port for MFIX Cloud only after checking the Homedroid deployment's current port map. Do not assume a port is free.

### Android client
Responsibilities:
- User-selected folder and media access.
- Background scheduling under Android's platform limits.
- Upload queue, pause/resume, retry, and per-file status.
- Direct or securely mediated upload to the user's Google Photos account.

Lumen is a candidate codebase/reference, not an approved uploader yet. Its README says it uses unofficial Google mobile upload endpoints. We must inspect the implementation and licensing before adapting it. Prefer the official API for the production upload path.

### iPhone client
MVP:
- Safari web app / Add to Home Screen.
- User explicitly selects photos and videos.
- Upload progress and retry.
- OAuth authorization without exposing client secrets in browser code.

A web app is not a reliable substitute for a native iOS background-photo backup app. Automatic background backup is a later native-iOS milestone.

## 3. Google Photos API flow

Use the documented Library API upload flow:
1. OAuth user authorization.
2. POST media bytes to the upload endpoint; receive an upload token.
3. Call `mediaItems:batchCreate` with the upload token.
4. Store the returned media item ID and job status, not a duplicate media file.

Scopes:
- `photoslibrary.appendonly` for uploads.
- `photoslibrary.readonly.appcreateddata` only if the product needs to list/read media created by MFIX Cloud.

Google Photos APIs do not support service accounts. Each user must authorize their own Google account.

Since March 31, 2025, the Library API can only manage media created by the calling application. Do not implement whole-library browsing using removed scopes. The Picker API is for user-selected items from an existing library, not a replacement for backup upload.

## 4. Upload lifecycle

Suggested job states:
- `queued`
- `authorizing`
- `uploading_bytes`
- `creating_media_item`
- `completed`
- `retry_wait`
- `failed`
- `cancelled`

A successful upload means Google Photos confirmed media-item creation. Keep the original on the source device until that confirmation is visible to the user.

For large files and interrupted connections, implement resumable uploads and exponential backoff for retryable errors. Serialize `batchCreate` operations per Google account as required by Google's guidance.

## 5. Security and privacy

- OAuth only; never collect Google passwords.
- Keep refresh tokens server-side and encrypted at rest.
- Use short-lived access tokens.
- Require an authenticated device token for Homedroid API calls.
- Do not log access tokens, refresh tokens, or media bytes.
- Avoid persistent media buffering on Homedroid; if temporary streaming is necessary, clean up on success, failure, and timeout.
- Provide disconnect/revoke and account deletion controls.
- Keep the user informed about the Google account and scopes being authorized.

## 6. First implementation milestones

1. Verify Homedroid runtime, deployment method, and free port without touching ports 3001/3002.
2. Create a small health/auth service skeleton and configuration template (secrets supplied locally, never committed).
3. Configure a Google Cloud project, enable the Photos Library API, and create OAuth client IDs for web and Android.
4. Implement OAuth callback and token protection.
5. Implement a one-photo upload test using the official API and a secondary Google account.
6. Build the iPhone upload screen and then connect the Android backup client.

## 7. Open technical checks

- Confirm whether Homedroid exposes a stable HTTPS URL for OAuth redirect URIs.
- Confirm the current managed deployment's port allocation.
- Inspect Lumen's source modules before deciding whether to fork, adapt selected UI/queue code, or build a clean Android client.
- Confirm Google OAuth verification and quota requirements before public distribution.
