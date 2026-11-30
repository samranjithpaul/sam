// Local owner-only authorization. No credentials pass through the public site.
import { createServer } from 'node:http'
import { randomBytes, createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
let hidden = false
const output = new Writable({
    write(chunk, encoding, done) {
        if (!hidden) process.stdout.write(chunk)
        done()
    },
})
const rl = createInterface({ input: process.stdin, output, terminal: true })
const id = (await rl.question('Spotify app Client ID: ')).trim()
process.stdout.write('Spotify app Client Secret (hidden): ')
hidden = true
const secret = (await rl.question('')).trim()
hidden = false
process.stdout.write('\n')
rl.close()
if (!id || !secret) throw new Error('Both fields are required')
const state = randomBytes(24).toString('hex')
const verifier = randomBytes(48).toString('base64url')
const redirect = 'http://127.0.0.1:8888/callback'
const query = new URLSearchParams({
    client_id: id,
    response_type: 'code',
    redirect_uri: redirect,
    state,
    scope: 'user-read-currently-playing user-read-recently-played',
    code_challenge_method: 'S256',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
})
const server = createServer(async (req, res) => {
    const url = new URL(req.url, redirect)
    if (url.pathname !== '/callback') {
        res.writeHead(404).end()
        return
    }
    if (url.searchParams.get('state') !== state) {
        res.writeHead(400).end('Invalid state')
        return
    }
    if (!url.searchParams.get('code')) {
        const reason = url.searchParams.get('error') || 'authorization code missing'
        res.writeHead(400).end('Spotify authorization was not completed. Check Terminal.')
        console.error(`Spotify authorization failed: ${reason}`)
        server.close()
        return
    }
    try {
        const r = await fetch('https://accounts.spotify.com/api/token', {
            method: 'POST',
            headers: {
                Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                grant_type: 'authorization_code',
                code: url.searchParams.get('code'),
                redirect_uri: redirect,
                code_verifier: verifier,
            }),
            signal: AbortSignal.timeout(15000),
        })
        if (!r.ok) {
            const body = await r.json().catch(() => ({}))
            const code = typeof body.error === 'string' ? body.error : 'unknown_error'
            throw new Error(`Spotify token exchange returned HTTP ${r.status}: ${code}`)
        }
        const data = await r.json()
        if (!data.refresh_token) throw new Error('No refresh token returned')
        writeFileSync(
            '.env.spotify.local',
            `SPOTIFY_CLIENT_ID=${id}\nSPOTIFY_CLIENT_SECRET=${secret}\nSPOTIFY_REFRESH_TOKEN=${data.refresh_token}\n`,
            { mode: 0o600, flag: 'wx' },
        )
        res.end('Connected. Return to Terminal for the next step.')
        console.log(
            'Saved credentials to .env.spotify.local (owner-readable only). Add these values as sensitive Production variables in Vercel, then redeploy. Delete the local file after transferring them. Never commit or share this file.',
        )
    } catch (error) {
        res.writeHead(500).end('Connection failed. Check Terminal.')
        if (error?.code === 'EEXIST') console.error('Credentials file already exists. Move it securely before retrying.')
        else if (error?.name === 'TimeoutError' || error?.name === 'AbortError') console.error('Spotify token request timed out. Retry the connection.')
        else if (error?.message?.startsWith('Spotify token exchange returned')) console.error(error.message)
        else if (error?.message === 'No refresh token returned') console.error(error.message)
        else console.error(`Connection failed (${error?.code || error?.name || 'unknown error'}). Check your connection and Spotify app settings.`)
    } finally {
        server.close()
    }
})
server.listen(8888, '127.0.0.1', () =>
    console.log(
        `Open this URL in your browser:\nhttps://accounts.spotify.com/authorize?${query}`,
    ),
)
server.on('error', () => {
    console.error('Cannot listen on 127.0.0.1:8888')
    process.exitCode = 1
})
setTimeout(() => server.close(), 10 * 60 * 1000).unref()
