// Credentials stay in Vercel environment variables, never in the static bundle.
const profile = 'https://open.spotify.com/user/31rlhrybfigiuukotkzfrnb4o2wq'
const account = '31rlhrybfigiuukotkzfrnb4o2wq'
let token = null
let expires = 0
let refresh = null
let playlistCache = { at: 0, items: [] }
const track = (t) =>
    t && {
        name: t.name,
        artist: t.artists?.map((a) => a.name).join(', ') || '',
        album: t.album?.name || '',
        url: t.external_urls?.spotify || '',
        duration: t.duration_ms || 0,
    }
export default async function handler(req, res) {
    res.setHeader(
        'Cache-Control',
        'public, s-maxage=20, stale-while-revalidate=30',
    )
    if (req.method !== 'GET')
        return res.status(405).json({ error: 'Method not allowed' })
    const {
        SPOTIFY_CLIENT_ID: id,
        SPOTIFY_CLIENT_SECRET: secret,
        SPOTIFY_REFRESH_TOKEN: initial,
    } = process.env
    if (!id || !secret || !initial)
        return res
            .status(200)
            .json({ connected: false, profile, playlists: [] })
    try {
        if (!token || Date.now() >= expires) {
            const response = await fetch(
                'https://accounts.spotify.com/api/token',
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                    body: new URLSearchParams({
                        grant_type: 'refresh_token',
                        refresh_token: refresh || initial,
                    }),
                    signal: AbortSignal.timeout(10000),
                },
            )
            if (!response.ok) { console.error('Spotify token refresh HTTP', response.status); throw new Error(`Spotify token HTTP ${response.status}`) }
            const data = await response.json()
            token = data.access_token
            refresh = data.refresh_token || refresh || initial
            expires = Date.now() + Math.max(0, data.expires_in - 60) * 1000
        }
        const get = async (path) => {
            const r = await fetch(`https://api.spotify.com/v1/${path}`, {
                headers: { Authorization: `Bearer ${token}` },
                signal: AbortSignal.timeout(10000),
            })
            if (r.status === 204) return null
            if (!r.ok) {
                if (r.status === 401) {
                    token = null
                    expires = 0
                }
                throw new Error(`Spotify API HTTP ${r.status}`)
            }
            return r.json()
        }
        const current = await get('me/player/currently-playing')
        const recent = await get('me/player/recently-played?limit=6').catch(
            () => null,
        )
        if (Date.now() - playlistCache.at > 600000) {
            try {
                const items = []
                for (let offset = 0; offset < 5000; offset += 50) {
                    const page = await get(
                        `me/playlists?limit=50&offset=${offset}`,
                    )
                    items.push(
                        ...(page?.items || [])
                            .filter(
                                (p) =>
                                    p &&
                                    p.public === true &&
                                    p.owner?.id === account,
                            )
                            .map((p) => ({
                                name: p.name,
                                url: p.external_urls?.spotify,
                            })),
                    )
                    if (!page?.next) break
                }
                playlistCache = { at: Date.now(), items }
            } catch {
                /* Music remains available if playlist scope is unavailable. */
            }
        }
        return res
            .status(200)
            .json({
                connected: true,
                profile,
                playing: Boolean(
                    current?.is_playing && current?.item?.type === 'track',
                ),
                current:
                    current?.item?.type === 'track'
                        ? track(current.item)
                        : null,
                progress: current?.progress_ms || 0,
                recent: (recent?.items || [])
                    .map((t) => track(t.track))
                    .filter(Boolean),
                playlists: playlistCache.items,
            })
    } catch (error) {
        res.setHeader('Cache-Control', 'no-store')
        return res
            .status(200)
            .json({
                connected: false,
                unavailable: true,
                reason: /^Spotify (token|API) HTTP [0-9]{3}$/.test(error?.message || '') ? error.message : (error?.name === 'TimeoutError' ? 'Timeout' : 'Network or configuration error'),
                profile,
                playlists: playlistCache.items,
            })
    }
}
