/**
 * Host smoke test for `dsh-plugin-center`.
 *
 * Drives the real route handler against a fake `pluginManager`, a fake hub and
 * one real throwaway git checkout, then asserts the three actions:
 *
 *   node test/host-smoke.mjs
 */
import { execFileSync } from 'node:child_process'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const root = await mkdtemp(join(tmpdir(), 'plugin-center-'))
process.env.DSH_HOME = join(root, 'home')
process.env.DSH_PROFILE_DIR = join(root, 'profile')
await mkdir(process.env.DSH_HOME, { recursive: true })
await mkdir(process.env.DSH_PROFILE_DIR, { recursive: true })

/** One real checkout so `publish` can read a commit. */
const checkout = join(root, 'dsh-demo')
await mkdir(checkout, { recursive: true })
await writeFile(join(checkout, 'package.json'), JSON.stringify({ name: 'dsh-demo', version: '2.0.0' }, null, 2))
await writeFile(join(checkout, 'index.js'), 'export function apply() {}\n')
execFileSync('git', ['init', '-q'], { cwd: checkout })
execFileSync('git', ['add', '-A'], { cwd: checkout })
execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-qm', 'init'], { cwd: checkout })
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: checkout, encoding: 'utf8' }).trim()

/** 同一份代码的两个形态：一个普通目录（没有 .git），一个真正的仓库工作副本。 */
const plainDir = join(root, 'dsh-plain')
await mkdir(plainDir, { recursive: true })
await writeFile(join(plainDir, 'package.json'), JSON.stringify({ name: 'dsh-plain', version: '0.1.0' }, null, 2))
const plainRepo = join(root, 'dsh-plain-repo')
await mkdir(plainRepo, { recursive: true })
await writeFile(join(plainRepo, 'package.json'), JSON.stringify({ name: 'dsh-plain', version: '0.1.0' }, null, 2))
execFileSync('git', ['init', '-q'], { cwd: plainRepo })
execFileSync('git', ['add', '-A'], { cwd: plainRepo })
execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-qm', 'init'], { cwd: plainRepo })
const plainCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: plainRepo, encoding: 'utf8' }).trim()

const bundles = [
  { name: 'dsh-demo', version: '1.0.0', source: `link:${checkout}`, installed: true, enabled: true, update: undefined },
  { name: 'dsh-gitplugin', version: '1.0.0', source: 'git+ssh://git@example.com/demo/plugins.git#aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa&path:/dsh-plugins/dsh-gitplugin', installed: true, enabled: true, update: 'git' },
  { name: 'dsh-current', version: '3.0.0', source: 'dsh-current@3.0.0', installed: true, enabled: true, update: 'registry' },
  { name: 'dsh-plain', version: '0.1.0', source: `link:${plainDir}`, installed: true, enabled: true, update: undefined },
  { name: 'shipped-thing', version: '1.0.0', source: undefined, installed: false, enabled: false, update: undefined },
]

const hubItems = [
  {
    id: 'dsh-demo', name: 'dsh-demo', type: 'plugin', title: '演示插件', version: '2.0.0',
    commit, installSpec: `git+ssh://git@example.com/demo/plugins.git#${commit}&path:/dsh-plugins/dsh-demo`,
    changelog: '', summary: '演示', features: [], tags: [], screenshots: [{ url: 'http://x/a.png', caption: '' }],
    author: { name: 'luguoqi', email: 'luguoqi@example.com' }, repo: 'git@example.com:demo/plugins.git',
    install: { path: 'dsh-plugins/dsh-demo', steps: [] },
  },
  {
    id: 'dsh-gitplugin', name: 'dsh-gitplugin', type: 'plugin', title: 'git 插件', version: '1.6.0',
    commit: 'b'.repeat(40), installSpec: `git+ssh://git@example.com/demo/plugins.git#${'b'.repeat(40)}&path:/dsh-plugins/dsh-gitplugin`,
    changelog: '修了一个问题', summary: '', features: [], tags: ['x'], screenshots: [{ url: 'http://x/b.png', caption: '' }],
    author: { name: 'luguoqi', email: 'luguoqi@example.com' }, repo: 'git@example.com:demo/plugins.git',
    install: { path: 'dsh-plugins/dsh-gitplugin', steps: [] },
  },
  {
    id: 'dsh-current', name: 'dsh-current', type: 'plugin', title: '已最新', version: '3.0.0',
    commit: 'c'.repeat(40), installSpec: '', changelog: '', summary: '', features: [], tags: [], screenshots: [],
    author: { name: 'luguoqi', email: 'luguoqi@example.com' }, install: { path: 'dsh-plugins/dsh-current', steps: [] },
  },
  {
    id: 'dsh-fresh', name: 'dsh-fresh', type: 'plugin', title: '没装过的', version: '1.2.0',
    commit: 'd'.repeat(40), installSpec: `git+ssh://git@example.com/demo/plugins.git#${'d'.repeat(40)}&path:/dsh-plugins/dsh-fresh`,
    changelog: '首版', summary: '', features: [], tags: [], screenshots: [],
    author: { name: 'luguoqi', email: 'luguoqi@example.com' }, install: { path: 'dsh-plugins/dsh-fresh', steps: [] },
  },
  {
    id: 'skill-thing', name: 'skill-thing', type: 'skill', title: '某个 Skill', version: '1.0.0',
    commit: '', installSpec: '', changelog: '', summary: '', features: [], tags: [], screenshots: [],
    author: { name: 'luguoqi', email: 'luguoqi@example.com' }, install: { path: '', steps: [] },
  },
]

const posted = []
const calls = []
globalThis.fetch = async (url, init = {}) => {
  calls.push({ url: String(url), method: init.method || 'GET' })
  if (String(url).endsWith('/api/items')) return reply({ ok: true, items: hubItems })
  const single = /\/api\/items\/([^/]+)$/.exec(String(url))
  if (single && !init.method) {
    const item = hubItems.find((one) => one.id === decodeURIComponent(single[1]))
    return item ? reply({ ok: true, item }) : reply({ ok: false }, 404)
  }
  if (String(url).endsWith('/api/upload')) {
    const body = JSON.parse(init.body)
    posted.push(body)
    return reply({ ok: true, version: body.version, commit: body.commit, installSpec: 'spec', url: 'http://hub/#x' })
  }
  return reply({ ok: false }, 404)
}

function reply(body, status = 200) {
  return { ok: status === 200, status, json: async () => body }
}

const updates = []
const installs = []
const pluginManager = {
  listBundles: async () => bundles,
  updateBundle: async (name, version, options) => {
    updates.push({ name, version, options })
    return { changed: true, application: 'restart-required', stage: 'install', target: name, version, bundle: name }
  },
  installBundle: async (spec) => {
    installs.push({ spec })
    return { changed: true, application: 'applied', stage: 'install', target: 'dsh-fresh', bundle: 'dsh-fresh', version: '1.2.0' }
  },
}

const routes = []
const ctx = {
  effect: (fn) => { fn(); return () => {} },
  connection: { fetch: { register: (spec) => { routes.push(spec); return () => {} } } },
  get: (name) => (name === 'pluginManager' ? pluginManager : undefined),
}

const { apply, ROUTE } = await import('../index.js')
apply(ctx)

assert(routes.length === 1, 'route registered')
assert(routes[0].path === ROUTE, 'route path')
const handler = routes[0].fetch
const call = async (payload) => {
  const response = await handler({ method: 'POST', json: async () => payload })
  const body = await response.json()
  return body
}

// ---- scan ----
const scanned = await call({ action: 'scan' })
assert(scanned.ok === true, 'scan ok')
const rows = scanned.result.rows
assert(rows.length === 4, `only installed profile bundles are listed (got ${rows.length})`)
const byName = Object.fromEntries(rows.map((row) => [row.name, row]))
assert(byName['dsh-demo'].status === 'manual', 'link install needs manual update')
assert(byName['dsh-demo'].kind === 'link', 'link kind')
assert(byName['dsh-demo'].latest === '2.0.0', 'latest from hub')
assert(byName['dsh-demo'].commit === '', 'link source has no pinned commit')
assert(byName['dsh-gitplugin'].status === 'update', 'git bundle is updatable')
assert(byName['dsh-gitplugin'].commit === 'a'.repeat(40), 'pinned commit parsed from source')
assert(byName['dsh-gitplugin'].latestCommit === 'b'.repeat(40), 'latest commit from hub')
assert(byName['dsh-current'].status === 'current', 'equal version is current')
assert(scanned.result.summary.updatable === 1, 'summary counts updatable')
assert(scanned.result.summary.manual === 2, 'summary counts manual (two link installs)')

// ---- catalog ----
const catalog = scanned.result.catalog
assert(catalog && Array.isArray(catalog.rows), 'scan returns the platform catalog')
assert(catalog.rows.length === hubItems.length, 'catalog lists every hub item (got ' + catalog.rows.length + ')')
const catalogByName = Object.fromEntries(catalog.rows.map((row) => [row.name, row]))
assert(catalogByName['dsh-fresh'].status === 'available', 'uninstalled hub entry is available')
assert(catalogByName['dsh-fresh'].installed === false, 'available row is not installed')
assert(catalogByName['dsh-fresh'].spec.includes('d'.repeat(40)), 'available row carries the hub install spec')
assert(catalogByName['dsh-gitplugin'].status === 'update', 'catalog marks the updatable row')
assert(catalogByName['dsh-gitplugin'].installedVersion === '1.0.0', 'catalog separates installed version')
assert(catalogByName['dsh-gitplugin'].latest === '1.6.0', 'catalog keeps the hub version')
assert(catalogByName['dsh-demo'].status === 'manual', 'catalog keeps manual installs manual')
assert(catalogByName['skill-thing'].status === 'skill', 'skills are marked, not installable')
assert(catalog.summary === undefined && catalog.available === 1, 'catalog counts available entries')

// ---- install ----
const installedFresh = await call({ action: 'install', id: 'dsh-fresh' })
assert(installedFresh.ok === true, 'install ok: ' + JSON.stringify(installedFresh))
assert(installs.length === 1 && installs[0].spec.includes('dsh-fresh'), 'installBundle got the hub spec')
assert(installedFresh.result.application === 'applied', 'install reports the application outcome')

const already = await call({ action: 'install', id: 'dsh-gitplugin' })
assert(already.ok === false && /已经装过/.test(already.error), 'installing an installed bundle is refused')

const skill = await call({ action: 'install', id: 'skill-thing' })
assert(skill.ok === false && /Skill/.test(skill.error), 'skills are refused')

// ---- update ----
const updated = await call({ action: 'update', name: 'dsh-gitplugin' })
assert(updated.ok === true, 'update ok')
assert(updated.result.to === '1.6.0', 'update target version')
assert(updates.length === 1, 'pluginManager.updateBundle called once')
assert(updates[0].options && updates[0].options.spec.includes('b'.repeat(40)), 'update passes the hub spec')

const refused = await call({ action: 'update', name: 'dsh-demo' })
assert(refused.ok === false && /不支持自动更新/.test(refused.error), 'link install is refused')

// ---- publish ----
const published = await call({ action: 'publish', name: 'dsh-demo', changelog: '第一版' })
assert(published.ok === true, 'publish ok: ' + JSON.stringify(published))
assert(posted.length === 1, 'one upload posted')
assert(posted[0].commit === commit, 'posted commit is the checkout HEAD')
assert(posted[0].version === '2.0.0', 'posted version from package.json')
assert(posted[0].changelog === '第一版', 'posted changelog')
assert(Array.isArray(posted[0].screenshots) && posted[0].screenshots.length === 1, 'screenshots reused from the hub entry')

// ---- 发布源目录：普通目录没有 git 历史时，指到仓库工作副本 ----
const noSource = await call({ action: 'publish', name: 'dsh-plain' })
assert(noSource.ok === false && /发布源目录/.test(noSource.error), 'plain dir publish points at the source-dir field: ' + noSource.error)

const wrongSource = await call({ action: 'publish', name: 'dsh-plain', dir: checkout })
assert(wrongSource.ok === false && /找不到 dsh-plain 的工作副本/.test(wrongSource.error), 'a repository for another package is refused: ' + wrongSource.error)

// 条目还没登记，所以走到「先登记」这一步就说明源目录已被接受
const withSource = await call({ action: 'publish', name: 'dsh-plain', dir: plainRepo })
assert(withSource.ok === false && /还没有这个条目/.test(withSource.error), 'source dir accepted, then blocked on the missing entry: ' + withSource.error)

const rescanned = await call({ action: 'scan' })
assert(rescanned.result.publishDir === plainRepo, 'publish source dir is remembered: ' + rescanned.result.publishDir)
const remembered = await call({ action: 'brief', name: 'dsh-plain' })
assert(remembered.ok === true && remembered.result.text.includes(plainCommit), 'brief uses the remembered source dir')
assert(remembered.result.dir === plainRepo, 'brief reports the repository checkout')

// 记住的是「每个插件各自的目录」：换一个插件发布，不能把前一个的记住值冲掉
const republished = await call({ action: 'publish', name: 'dsh-demo', dir: checkout, changelog: '再发一次' })
assert(republished.ok === true, 'publish dsh-demo from its own checkout: ' + JSON.stringify(republished))
const stillPlain = await call({ action: 'brief', name: 'dsh-plain' })
assert(stillPlain.result.dir === plainRepo, 'per-plugin source dir survives another publish: ' + stillPlain.result.dir)
const rememberedDirs = (await call({ action: 'scan' })).result.publishDirs
assert(rememberedDirs['dsh-plain'] === plainRepo, 'publishDirs keeps dsh-plain')

// ---- brief（未登记插件的发布说明） ----
const briefing = await call({ action: 'brief', name: 'dsh-demo' })
assert(briefing.ok === true, 'brief ok: ' + JSON.stringify(briefing))
assert(briefing.result.text.includes('/api/upload-guide.md'), 'brief points at the upload guide')
assert(briefing.result.text.includes(checkout.split('\\').pop()), 'brief names the checkout directory')
assert(briefing.result.text.includes(commit), 'brief carries the commit')
assert(briefing.result.text.includes('2.0.0'), 'brief carries the package version')
assert(briefing.result.guide.endsWith('/api/upload-guide.md'), 'brief returns the guide link')

const briefMissing = await call({ action: 'brief', name: 'nope' })
assert(briefMissing.ok === false, 'brief refuses a bundle that is not installed')

// ---- settings ----
const saved = await call({ action: 'settings', hub: 'http://127.0.0.1:8710/' })
assert(saved.ok === true && saved.result.hub === 'http://127.0.0.1:8710', 'hub stored without trailing slash')
const rejected = await call({ action: 'settings', hub: 'not-a-url' })
assert(rejected.ok === false, 'invalid hub rejected')

// ---- hub unreachable ----
const realFetch = globalThis.fetch
globalThis.fetch = async () => { throw new Error('boom') }
const offline = await call({ action: 'scan' })
assert(offline.ok === true && offline.result.hubOk === false, 'hub failure is reported, not thrown')
globalThis.fetch = realFetch

await rm(root, { recursive: true, force: true })
console.log('host smoke ok:', JSON.stringify({ rows: rows.length, updatable: scanned.result.summary.updatable, commit: commit.slice(0, 7) }))

function assert(condition, message) {
  if (!condition) throw new Error('assertion failed: ' + message)
}