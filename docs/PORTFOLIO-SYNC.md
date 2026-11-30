# Portfolio content and connections

## GitHub projects and stars

The homepage and `/posts` fetch all pages of public repositories and starred repositories from `samranjithpaul` on page load, with a ten-minute browser cache. They refresh while the page is visible. New public projects appear without a redeployment. Starred work is inspiration from other creators, not claimed as Sam's work.

The curated catalog is `web/src/data/projects.json`. Its descriptions were written after reviewing repository READMEs, trees and selected source files. Future repositories use their GitHub description until an editorial review; the site does not claim to automatically understand future source code. Add a concise repository description and a valid HTTPS Website URL on GitHub to give new projects useful text and a live link. A GitHub homepage URL is owner-supplied and can become unavailable.

Private project titles, summaries and demos are explicitly curated in that JSON, with `private: true`. No private repository token or source is sent to visitors. New private projects require a catalog entry; they cannot be discovered through GitHub's public API. Never include personal messages, credentials or private source files in this catalog.

The public catalog uses a saved snapshot when GitHub is unavailable/rate-limited. The curated list still renders without JavaScript. Profile/achievement/readme repositories and the previously excluded ascii-folio are not showcased as applications. The original widget styles, interaction scripts, layout and theme defaults are retained; synced rows clone their original scoped markup.

## Spotify

Profile: https://open.spotify.com/user/31rlhrybfigiuukotkzfrnb4o2wq

The panel links to the real profile immediately. It never simulates listening. `api/spotify.js` supplies real current playback, recent tracks and public playlists owned by this account once connected. The equalizer runs only during actual playback. No private playlists are published.

To connect:
1. Create an application in https://developer.spotify.com/dashboard and follow Spotify's current development-mode eligibility requirements.
2. Use Spotify's Authorization Code flow with scopes `user-read-currently-playing user-read-recently-played` to authorize Sam's account. A local connection helper is included: `node scripts/connect-spotify.mjs`. Register its exact redirect `http://127.0.0.1:8888/callback` in the Spotify app first.
3. Set `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` and `SPOTIFY_REFRESH_TOKEN` as sensitive Production environment variables in this Vercel project. Do not commit them, expose them with PUBLIC_ prefixes or paste secrets into chat.
4. Redeploy. Open `/api/spotify` to confirm `connected: true`, then play a track. The panel updates every 30 seconds while visible. Public playlists are cached for ten minutes.
5. If authorization expires or is revoked, repeat the connection. Token rotation is retained in warm function memory; the configured refresh token must be renewed when Spotify invalidates it. Spotify scope or account restrictions can prevent recent tracks or playlists even when playback works.

Useful documentation:
- https://developer.spotify.com/documentation/web-api/tutorials/code-flow
- https://developer.spotify.com/documentation/web-api/tutorials/refreshing-tokens

Instagram: https://www.instagram.com/samranjithpaul/
