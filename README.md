# Sam Ranjith Paul's Portfolio

An animated, terminal-inspired portfolio for [Sam Ranjith Paul](https://github.com/samranjithpaul). It keeps the Astro + WebTUI interface, keyboard navigation, widgets, reader view, and theme system of its source while presenting Sam's projects, creative experiments, training, GitHub activity, and music.

**Live site:** https://sam-ranjith-paul.vercel.app/  
**Projects:** https://sam-ranjith-paul.vercel.app/posts  
**Support:** https://buymeacoffee.com/samranjithpaul

## What is here

- A light theme by default, with the existing theme controls and animations.
- A homepage with an introduction, Spotify panel, starred repositories, projects, and training.
- A projects catalog with descriptions based on reviewed repositories. Public projects link to source, and verified deployments link to live sites.
- Selected private projects labeled **Private source**. Their code and credentials are not published here; only editorial descriptions and public demo links are shown.
- Public repositories and starred repositories fetched from GitHub at runtime. Stars are inspiration, not necessarily Sam's own work.
- An About page, training pages, and the original WebTUI style documentation.
- Instagram, GitHub, Spotify, and Buy Me a Coffee links.

This is a personal portfolio, not a general purpose WordPress installation or a backend CMS. The site is an Astro static build with one serverless Spotify API endpoint.

## Project layout

| Path | Purpose |
| --- | --- |
| `web/` | Astro pages, components, content, styles, and public assets |
| `web/src/components/landing/widgets/` | Animated homepage widgets |
| `web/src/data/projects.json` | Reviewed project names, descriptions, categories, privacy labels, and demo links |
| `web/src/scripts/project-sync.ts` | Browser-side GitHub repository and star sync |
| `web/src/pages/posts/` | Project catalog and selected project detail pages |
| `web/src/pages/about/` | About page |
| `packages/` | WebTUI CSS, themes, and plugins |
| `api/spotify.js` | Serverless Spotify API proxy |
| `scripts/connect-spotify.mjs` | Local Spotify authorization helper |
| `docs/PORTFOLIO-SYNC.md` | Detailed content and connection notes |

The repo also contains inherited WebTUI documentation, examples, and historical files. The active app is the `web` workspace.

## Run locally

Requirements: Node.js `^20.19.0` or `>=22.12.0`, and Bun `>=1.3.0` (the repo specifies Bun `1.3.10`).

```bash
git clone https://github.com/samranjithpaul/sam.git
cd sam
bun install
bun run dev
```

Open the local URL printed by Astro. The GitHub catalog requires network access to fetch current public repositories and stars. The Spotify panel will show a connection or unavailable state unless the serverless endpoint is configured in a compatible deployment.

For a production build:

```bash
bun run build
```

The static site output is `web/dist/`. Run `bun run lint` and `bun run format:check` when changing source. There is no configured automated test suite.

## How project synchronization works

On page load, the browser requests the public repository and starred-repository pages for `samranjithpaul` from GitHub. The results are cached locally for ten minutes and refreshed when the page is visible. A new **public** repo can appear without a code change or redeploy. If GitHub is unavailable or rate-limited, the site falls back to saved data or the curated catalog.

The manually reviewed entries in `web/src/data/projects.json` supply better descriptions and confirmed demo URLs for existing work. For a new public repository, add its description and Website URL on GitHub: until the catalog is edited, the portfolio uses GitHub metadata or an honest generic description. A new repo is **not** automatically analyzed for its motive or code. Forks are identified as adaptations.

Private repositories cannot be fetched by visitors through GitHub's public API. To showcase one, add a reviewed object to `projects.json` with `"private": true`, a public-friendly description, and a verified live URL if one exists. Never put a private access token, secret, personal message, or unpublished source in the catalog. If a curated public repo is made private, remove or update its public catalog entry rather than relying on cached visitors' pages.

The starred widget points to other people's work as well as Sam's own starred repos. It is labeled separately from the project catalog.

## Updating content

1. Edit `web/src/data/projects.json` for curated titles, descriptions, badges, and live links. Set `live` to an HTTPS URL you have verified, or `""` when no public demo exists.
2. Edit `web/src/components/landing/widgets/IntroWidget.astro` for the homepage introduction and social links.
3. Edit `web/src/pages/about/index.mdx` for the longer biography.
4. Edit or add detail pages under `web/src/pages/posts/` when a project needs a full story. Keep claims accurate and credit original work.
5. Run `bun run build`; commit and push to `main`. The linked Vercel project can then deploy the new commit.

The widget rows are designed to preserve the original WebTUI styling and interaction model. When extending them, use the existing markup and CSS variables so the animation and light/dark themes remain consistent.

## Spotify connection

The Spotify title links to Sam's public [profile](https://open.spotify.com/user/31rlhrybfigiuukotkzfrnb4o2wq). The panel does not fabricate playback. It can show current playback, recent tracks, and public playlists owned by this account when the API is authorized. The visual equalizer and progress respond to actual playing data.

The endpoint expects these **server-side** environment variables:

| Variable | Purpose |
| --- | --- |
| `SPOTIFY_CLIENT_ID` | Spotify Developer app identifier |
| `SPOTIFY_CLIENT_SECRET` | App secret |
| `SPOTIFY_REFRESH_TOKEN` | Account authorization refresh token |

Register `http://127.0.0.1:8888/callback` as the app's redirect URI. Run `node scripts/connect-spotify.mjs` locally, authorize the account, and transfer the three values from the generated `.env.spotify.local` into sensitive Production environment variables in Vercel. Redeploy after changing them. The local file is gitignored; delete it after securely transferring the values. Never commit or paste credentials in issues or chat.

**Current limitation:** Spotify's Development Mode requires the app owner to have an active Premium subscription. Sam's Free account receives HTTP 403 for playback, so live listening remains unavailable until that eligibility changes or the account qualifies. The public profile link still works. The endpoint returns a safe unavailable state instead of invented activity. Spotify can also change scopes, supported endpoints, or refresh-token requirements; check its current developer documentation before reconnecting.

More detail: [portfolio sync and connection guide](docs/PORTFOLIO-SYNC.md).

## Deploy on Vercel

Connect `samranjithpaul/sam` to a Vercel project. The current project builds from the repository root with:

| Setting | Value |
| --- | --- |
| Install command | `bun install` |
| Build command | `bun run build` |
| Output directory | `web/dist` |
| Node version | `22.x` |
| Framework preset | Other |

Keep the repository root as the Vercel root so `api/spotify.js` is deployed as a function. Set Spotify variables in the project settings if eligible. Push to `main` or redeploy the current commit, then verify the homepage, `/posts`, `/about`, and `/api/spotify`. A disconnected Spotify response is expected without valid access. Do not expose secrets through `PUBLIC_` environment variables.

## Attribution and license

This project builds on the original [WebTUI](https://github.com/webtui/webtui) animated source and retains its layout, CSS packages, and interaction patterns. It was personalized for Sam's portfolio. Some project summaries link to work in separate repositories; those repositories retain their own terms and credits.

The repository's [MIT license](LICENSE) retains the 2025 WebTUI and 2026 Sam Ranjith Paul copyright notices. See the license for the full terms.
