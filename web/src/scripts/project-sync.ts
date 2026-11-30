import curated from '../data/projects.json'

interface Repository {
    name: string
    full_name: string
    private: boolean
    archived: boolean
    fork: boolean
    language: string | null
    description: string | null
    homepage: string | null
    html_url: string
}
interface Snapshot {
    repos: Repository[]
    stars: Repository[]
    at: number
}
const owner = 'samranjithpaul'
const excluded = new Set([
    'ascii-folio',
    owner,
    'Achievements',
    'Readme_styles',
    'samranjithpaul_E79BDACDAA329F88D944051783462792',
])
let projectTemplate = document
    .querySelector('[data-project-widget] a')
    ?.cloneNode(true) as HTMLAnchorElement | undefined
let starTemplate = document
    .querySelector('[data-star-widget] a')
    ?.cloneNode(true) as HTMLAnchorElement | undefined
const cacheKey = 'sam-github-v1'
const ttl = 10 * 60 * 1000
export function safeUrl(value: unknown): string {
    if (typeof value !== 'string') return ''
    try {
        const u = new URL(value)
        return u.protocol === 'https:' ? u.href : ''
    } catch {
        return ''
    }
}
function element(tag: string, text = '', cls = '') {
    const e = document.createElement(tag)
    e.textContent = text
    e.className = cls
    return e
}
function link(text: string, href: string, cls = '') {
    const a = element('a', text, cls) as HTMLAnchorElement
    a.href = href
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    return a
}
async function pages(kind: 'repos' | 'starred') {
    const all = []
    for (let page = 1; page <= 100; page++) {
        const response = await fetch(
            `https://api.github.com/users/${owner}/${kind}?per_page=100&page=${page}&sort=updated`,
            { signal: AbortSignal.timeout(12000) },
        )
        if (!response.ok) throw new Error('GitHub unavailable')
        const rows = await response.json()
        if (!Array.isArray(rows)) throw new Error('Invalid response')
        all.push(...rows)
        if (rows.length < 100) return all
    }
    throw new Error('Pagination limit reached')
}
function projects(repos: Repository[] | null) {
    const items = curated.map((p) => ({
        ...p,
        source: p.private ? '' : `https://github.com/${owner}/${p.repo}`,
    }))
    if (repos) {
        // A repository made private/deleted must not linger as a public source link.
        const publicNames = new Set(repos.map((r) => r.name))
        for (let i = items.length - 1; i >= 0; i--)
            if (!items[i].private && !publicNames.has(items[i].repo))
                items.splice(i, 1)
        for (const r of repos) {
            if (
                r.private ||
                r.archived ||
                excluded.has(r.name) ||
                items.some((p) => p.repo === r.name)
            )
                continue
            items.push({
                repo: r.name,
                title: r.name.replace(/[-_]/g, ' '),
                description:
                    r.description ||
                    'A new project from my GitHub. Explore the repository for its current scope and progress.',
                category: r.fork
                    ? 'Fork / adaptation'
                    : r.language || 'Project',
                live: safeUrl(r.homepage),
                private: false,
                source: safeUrl(r.html_url),
            })
        }
    }
    return items
}
function render(
    repos: Repository[] | null,
    stars: Repository[] | null,
    message: string,
) {
    const items = projects(repos)
    const widget = document.querySelector('[data-project-widget]')
    if (widget) {
        const template = projectTemplate
        const nodes = items.map((p) => {
            const a = template
                ? (template.cloneNode(true) as HTMLAnchorElement)
                : link('', '')
            a.href = `/posts#${encodeURIComponent(p.repo)}`
            a.removeAttribute('target')
            a.title = p.description
            a.querySelector('.pw-date')!.textContent = p.private
                ? 'priv.'
                : 'build'
            a.querySelector('.pw-name')!.textContent = p.title
            return a
        })
        widget.replaceChildren(...nodes)
    }
    const catalog = document.querySelector('[data-project-catalog]')
    if (catalog)
        catalog.replaceChildren(
            ...items.map((p) => {
                const section = element('section')
                section.id = p.repo
                section.append(
                    element('h2', p.title),
                    element(
                        'p',
                        `${p.category} · ${p.private ? 'Private source' : 'Public source'}`,
                    ),
                    element('p', p.description),
                )
                const links = element('p')
                if (p.source) links.append(link('Source on GitHub', p.source))
                if (safeUrl(p.live)) {
                    if (p.source) links.append(' · ')
                    links.append(link('Live website ↗', p.live))
                } else
                    links.append(
                        p.source
                            ? ' · No live demo listed'
                            : 'No public demo listed',
                    )
                section.append(links)
                return section
            }),
        )
    const starred = document.querySelector('[data-star-widget]')
    if (starred && stars) {
        const template = starTemplate
        starred.replaceChildren(
            ...stars.map((r) => {
                const a = template
                    ? (template.cloneNode(true) as HTMLAnchorElement)
                    : link('', '')
                a.href = safeUrl(r.html_url)
                a.title = r.description || r.full_name
                a.rel = 'noopener noreferrer'
                a.querySelector('.ww-year')!.textContent = '★'
                const name = a.querySelector('.ww-name')!
                const badge = a.querySelector('.ww-badge')?.cloneNode(true) as
                    | HTMLElement
                    | undefined
                name.textContent = r.full_name
                if (badge) {
                    badge.textContent = r.description || r.language || ''
                    name.append(badge)
                }
                return a
            }),
        )
        if (!stars.length)
            starred.append(element('p', 'No public starred repositories yet.'))
    }
    document
        .querySelectorAll('[data-sync-status]')
        .forEach((e) => (e.textContent = message))
}
let busy = false
async function sync() {
    if (!document.querySelector('[data-project-widget], [data-project-catalog]')) return
    if (busy) return
    busy = true
    let cached: Snapshot | null = null
    try {
        cached = JSON.parse(localStorage.getItem(cacheKey) || 'null')
    } catch {
        /* storage may be disabled */
    }
    if (cached?.repos && cached?.stars)
        render(
            cached.repos,
            cached.stars,
            'Saved GitHub snapshot · checking for updates',
        )
    else render(null, null, 'Curated projects · checking GitHub')
    if (cached?.at && Date.now() - cached.at < ttl) {
        render(
            cached.repos,
            cached.stars,
            'Synced with GitHub · refreshes every 10 minutes',
        )
        busy = false
        return
    }
    try {
        const [repos, stars] = await Promise.all([
            pages('repos'),
            pages('starred'),
        ])
        render(repos, stars, 'Synced with GitHub · refreshes every 10 minutes')
        try {
            localStorage.setItem(
                cacheKey,
                JSON.stringify({ repos, stars, at: Date.now() }),
            )
        } catch {
            /* render still works */
        }
    } catch {
        render(
            cached?.repos || null,
            cached?.stars || null,
            'GitHub is temporarily unavailable · showing saved projects',
        )
    } finally {
        busy = false
    }
}
sync()
setInterval(() => {
    if (!document.hidden) sync()
}, ttl)
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) sync()
})

document.addEventListener('astro:page-load', () => {
    projectTemplate = document
        .querySelector('[data-project-widget] a')
        ?.cloneNode(true) as HTMLAnchorElement | undefined
    starTemplate = document
        .querySelector('[data-star-widget] a')
        ?.cloneNode(true) as HTMLAnchorElement | undefined
    sync()
})
