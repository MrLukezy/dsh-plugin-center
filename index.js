/**
 * Host half of `dsh-plugin-center`.
 *
 * Three jobs, all behind one authenticated exact route:
 *
 *  - `scan` compares every profile-installed bundle with the internal hub and
 *    reports which ones can be updated, which need a manual checkout, and which
 *    are already current.
 *  - `update` replays DSH's own `pluginManager.updateBundle`, so git-pinned and
 *    registry bundles get the platform's rollback and restart semantics instead
 *    of a hand-rolled copy.
 *  - `publish` reads a plugin's version and commit from its checkout and
 *    registers that release on the hub, reusing the entry's existing author and
 *    screenshots.
 *
 * Nothing here writes the profile or the bundle files: `pluginManager` owns
 * those, and this plugin only calls it.
 */

import { execFile } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

/** Services required before the route can serve anything. */
export const inject = ['connection']

/** Exact route below `/api`; the browser calls it with a relative `api/...` URL. */
export const ROUTE = '/api/plugin-center'

/** Default hub, used until the panel stores another one. */
const DEFAULT_HUB = 'http://43.143.254.153:8710'

/** Request timeout for hub calls, in milliseconds. */
const HUB_TIMEOUT_MS = 8000

/** How long a `git` probe may take, in milliseconds. */
const GIT_TIMEOUT_MS = 8000

const COMMIT_RE = /^[0-9a-f]{40}$/i

/**
 * 平台拼 installSpec 要 repo + 子目录 + 提交，仓库根就是包时它给不出 spec。
 * 这里按同一套规则补一条：`git+ssh://…` 或 `git+https://…#<提交>`，不带 path。
 */
function repoRootSpec(repo, commit) {
  const raw = String(repo || '').trim().replace(/\/+$/, '')
  if (!raw || !COMMIT_RE.test(commit)) return ''
  const base = raw.replace(/\.git$/i, '')
  const sha = String(commit).toLowerCase()
  const scp = /^git@([^:]+):(.+)$/.exec(base)
  if (scp) return `git+ssh://git@${scp[1]}/${scp[2]}.git#${sha}`
  if (/^https?:\/\//i.test(base)) return `git+${base}.git#${sha}`
  return ''
}

/** @param {unknown} error */
function messageOf(error) {
  if (error instanceof Error) return error.message
  return String(error)
}

function harnessHome() {
  const configured = process.env.DSH_HOME
  if (typeof configured === 'string' && configured.length > 0) return configured
  return join(homedir(), '.dsh')
}

function settingsFile() {
  return join(harnessHome(), 'storages', 'dsh-plugin-center', 'settings.json')
}

/** Trim trailing slashes so `${hub}/api/items` never doubles up. */
function normalizeHub(value) {
  const raw = typeof value === 'string' ? value.trim() : ''
  if (!raw) return ''
  if (!/^https?:\/\//i.test(raw)) return ''
  return raw.replace(/\/+$/, '')
}

/**
 * Split a semver-ish version into comparable parts. A missing or unparsable
 * version sorts below every real one, which keeps unversioned entries visible
 * instead of looking up to date.
 * @param {unknown} value
 */
function parseVersion(value) {
  const text = String(value ?? '').trim().replace(/^v/i, '')
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/.exec(text)
  if (!match) return null
  return {
    numbers: [Number(match[1]), Number(match[2]), Number(match[3])],
    pre: match[4] ? match[4].split('.') : [],
  }
}

/** @returns {number} negative when `left` is older, 0 when equal, positive when newer. */
function compareVersion(left, right) {
  const a = parseVersion(left)
  const b = parseVersion(right)
  if (!a && !b) return 0
  if (!a) return -1
  if (!b) return 1
  for (let index = 0; index < 3; index += 1) {
    if (a.numbers[index] !== b.numbers[index]) return a.numbers[index] - b.numbers[index]
  }
  if (a.pre.length === 0 && b.pre.length === 0) return 0
  if (a.pre.length === 0) return 1
  if (b.pre.length === 0) return -1
  return String(a.pre.join('.')) < String(b.pre.join('.')) ? -1 : 1
}

/**
 * How a profile dependency can be replaced: `git` and `registry` are what
 * `pluginManager.updateBundle` accepts; `link` and `file` are local checkouts
 * that only the developer can refresh.
 * @param {unknown} source
 */
function kindOf(source) {
  const raw = String(source ?? '').trim()
  if (!raw) return 'unknown'
  if (/^link:/i.test(raw)) return 'link'
  if (/^file:/i.test(raw)) return 'file'
  if (/^(git\+|git:|github:|gitlab:|bitbucket:|gist:|git@|https?:\/\/.*\.git)/i.test(raw)) return 'git'
  return 'registry'
}

/** Run one `git` command in a directory, resolving to stdout (never rejects). */
function git(dir, args) {
  return new Promise((resolve) => {
    execFile('git', ['-C', dir, ...args], { timeout: GIT_TIMEOUT_MS, windowsHide: true }, (error, stdout) => {
      resolve(error ? '' : String(stdout ?? '').trim())
    })
  })
}

/** The commit a git-pinned profile dependency currently points at, if any. */
function commitOf(source) {
  const match = /#([0-9a-f]{40})(?:&|$)/i.exec(String(source ?? ''))
  return match ? match[1].toLowerCase() : ''
}

/**
 * A bare `require` anchored at this Host bundle. DSH installs a profile's
 * bundles side by side, so resolving a sibling name from here lands in the same
 * `node_modules` the profile reads — no environment variable required.
 */
const requireFromHere = createRequire(import.meta.url)

/**
 * Package root of a sibling bundle, found by resolving it like Node would.
 * `exports` may hide both `"."` and `./package.json`, so every start point is
 * walked up until a manifest claims the same name; anything else is not trusted.
 * @param {string} name
 */
function resolveSibling(name) {
  const starts = []
  for (const request of [name, name + '/package.json']) {
    try {
      starts.push(requireFromHere.resolve(request))
    } catch {
      // A package may publish neither the root nor its manifest.
    }
  }
  for (const start of starts) {
    let current = dirname(start)
    for (let depth = 0; depth < 8; depth += 1) {
      const manifest = join(current, 'package.json')
      if (existsSync(manifest)) {
        try {
          if (JSON.parse(readFileSync(manifest, 'utf8')).name === name) return realpathOf(current)
        } catch {
          // Unreadable manifest: keep walking instead of guessing.
        }
        break
      }
      const parent = dirname(current)
      if (parent === current) break
      current = parent
    }
  }
  return ''
}

/**
 * Absolute directory of an installed bundle. `link:`/`file:` dependencies point
 * at the developer's checkout; everything else sits in the profile's
 * `node_modules`, where a junction still resolves to the real directory.
 *
 * `DSH_PROFILE_DIR` is only a fact injected into model shell calls, so it is the
 * last fallback rather than the primary lookup — relying on it left every
 * git-installed row without a directory, which hid the row's 发布 button.
 * @param {string} name
 * @param {string} source
 */
export function packageDir(name, source) {
  const direct = /^(?:link|file):(.+)$/i.exec(String(source ?? '').trim())
  if (direct) {
    const candidate = direct[1].trim()
    if (candidate && existsSync(candidate)) return realpathOf(candidate)
  }
  const sibling = resolveSibling(name)
  if (sibling) return sibling
  const profile = process.env.DSH_PROFILE_DIR
  if (typeof profile === 'string' && profile.length > 0) {
    const candidate = join(profile, 'node_modules', name)
    if (existsSync(candidate)) return realpathOf(candidate)
  }
  return ''
}

/**
 * 一个路径可能是插件目录本身，也可能是装着 `dsh-plugins/<name>` 或 `<name>` 的
 * 仓库根——用户两种都会填，所以三种都试。
 * @param {string} root
 * @param {string} name
 */
function searchDirs(root, name) {
  return [root, join(root, 'dsh-plugins', name), join(root, name)]
}

/** 目录里 `package.json` 的包名；读不到就是空串。 */
function packageNameAt(dir) {
  try {
    return String(JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).name || '')
  } catch {
    return ''
  }
}

/** @param {string} value */
function realpathOf(value) {
  try {
    return realpathSync(value)
  } catch {
    return value
  }
}

/** @param {unknown} value */
function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * Build the Host service around one Cordis context.
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
export function createCenter(ctx) {
  /** Cached hub URL so a scan does not read the file twice. */
  let hubUrl = ''

  function loadSettings() {
    try {
      const parsed = JSON.parse(readFileSync(settingsFile(), 'utf8'))
      if (isObject(parsed)) {
        return {
          hub: typeof parsed.hub === 'string' ? normalizeHub(parsed.hub) : '',
          publishDir: typeof parsed.publishDir === 'string' ? parsed.publishDir : '',
          publishDirs: isObject(parsed.publishDirs)
            ? Object.fromEntries(Object.entries(parsed.publishDirs)
              .filter(([key, value]) => typeof key === 'string' && typeof value === 'string'))
            : {},
        }
      }
    } catch {
      // no stored settings yet
    }
    return { hub: '', publishDir: '', publishDirs: {} }
  }

  /**
   * 发布要读的目录。`link:` 装出来的插件目录常常只是开发时的一份普通目录，没有
   * git 历史，取不到提交；这时用户可以在「发布源目录」里指到真正的仓库工作副本。
   *
   * 记住的是**每个插件各自的**目录：同一台机器上插件常分散在不同的仓库工作副本
   * 里（内网 aitools 一个仓，各自的开源仓又一个），一个全局目录盖不住。手填的
   * 目录优先，其次这个插件上次用过的，最后是最近用过的那个；候选必须属于同名包，
   * 否则退回插件目录本身，绝不把别的插件发布上去。
   * @param {Record<string, unknown>} payload
   * @param {string} bundleDir
   * @param {string} name
   */
  function resolveSourceDir(payload, bundleDir, name) {
    const stored = loadSettings()
    const explicit = String((payload && payload.dir) || '').trim()
    const attempts = explicit
      ? [{ root: explicit, hard: true }]
      : [stored.publishDirs[name] || '', stored.publishDir || '']
        .filter((root, index, list) => root && list.indexOf(root) === index)
        .map((root) => ({ root, hard: false }))
    for (const attempt of attempts) {
      const searched = searchDirs(attempt.root, name)
      for (const candidate of searched) {
        if (packageNameAt(candidate) === name) {
          return { dir: realpathOf(candidate), custom: true, root: attempt.root }
        }
      }
      if (attempt.hard) {
        throw new Error(`发布源目录里找不到 ${name} 的工作副本：试过 ${searched.join('、')}`)
      }
    }
    return { dir: bundleDir, custom: false }
  }

  function currentHub() {
    if (hubUrl) return hubUrl
    const stored = loadSettings().hub
    hubUrl = stored || normalizeHub(process.env.DSH_PLUGIN_CENTER_HUB) || DEFAULT_HUB
    return hubUrl
  }

  /** `ctx.get` keeps the plugin usable on a Host without plugin management. */
  function manager() {
    return ctx.get('pluginManager')
  }

  async function hubJson(pathname, allowMissing = false) {
    const hub = currentHub()
    const response = await fetch(hub + pathname, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(HUB_TIMEOUT_MS),
    })
    // 条目不存在是正常情况（还没登记），别把它当成平台故障
    if (response.status === 404 && allowMissing) return null
    if (!response.ok) throw new Error(`平台返回 HTTP ${response.status}`)
    const body = await response.json()
    if (!body || body.ok !== true) throw new Error('平台返回的不是预期结构')
    return body
  }

  async function hubItems() {
    const body = await hubJson('/api/items')
    return Array.isArray(body.items) ? body.items : []
  }

  async function hubItem(id) {
    const body = await hubJson('/api/items/' + encodeURIComponent(id), true)
    return body && isObject(body.item) ? body.item : null
  }

  /**
   * Match a bundle against a hub entry. Names are the join key: the platform
   * stores the package name in `name`, and `id` normally equals it.
   * @param {Array<Record<string, unknown>>} items
   * @param {string} name
   */
  function findItem(items, name) {
    return items.find((item) => item && (item.name === name || item.id === name)) || null
  }

  /**
   * Decide what the row means for the user.
   * @returns {'current'|'update'|'manual'|'blocked'|'unlisted'}
   */
  function statusOf(kind, installed, latest, updateKind) {
    if (!kind || kind === 'unknown') return 'unlisted'
    if (kind === 'link' || kind === 'file') return 'manual'
    if (!latest) return 'unlisted'
    if (compareVersion(installed, latest) >= 0) return 'current'
    if (updateKind !== 'git' && updateKind !== 'registry') return 'blocked'
    return 'update'
  }

  /**
   * Every entry the platform knows about, joined with what is installed here.
   * `status` adds two values the installed view never needs:
   * `available` (on the platform, not installed) and `skill` (not a bundle, so
   * it cannot go through installBundle at all).
   * @param {Array<Record<string, unknown>>} items
   * @param {Array<Record<string, unknown>>} bundles
   */
  function catalogRows(items, bundles) {
    const installed = new Map()
    for (const bundle of bundles) {
      if (bundle && bundle.installed) installed.set(String(bundle.name), bundle)
    }
    return items.map((item) => {
      const name = String(item.name || item.id || '')
      const bundle = installed.get(name) || null
      const kind = bundle ? kindOf(bundle.source) : 'none'
      const version = String(item.version || '')
      const commit = COMMIT_RE.test(String(item.commit || '')) ? String(item.commit).toLowerCase() : ''
      const updateKind = bundle
        ? (bundle.update || (kind === 'git' && commitOf(bundle.source) ? 'git' : kind === 'registry' ? 'registry' : ''))
        : ''
      const status = item.type === 'skill'
        ? 'skill'
        : bundle
          ? statusOf(kind, bundle.version, version, updateKind)
          : 'available'
      return {
        id: String(item.id || name),
        name,
        title: String(item.title || name),
        type: item.type === 'skill' ? 'skill' : 'plugin',
        version,
        commit,
        latest: version,
        latestCommit: commit,
        installed: Boolean(bundle),
        installedVersion: bundle ? String(bundle.version || '') : '',
        installedCommit: bundle ? commitOf(bundle.source) : '',
        kind,
        status,
        updateKind,
        spec: String(item.installSpec || ''),
        changelog: String(item.changelog || ''),
        summary: String(item.summary || ''),
        dir: bundle ? packageDir(name, bundle.source) : '',
      }
    })
  }

  async function scan(payload) {
    const wanted = normalizeHub(payload && payload.hub)
    if (wanted && wanted !== hubUrl) await settings({ hub: wanted })

    const pluginManager = manager()
    if (!pluginManager) {
      return {
        hub: currentHub(),
        hubOk: false,
        error: '这台 Harness 没有 pluginManager 服务，无法检查或更新插件',
        summary: { total: 0, updatable: 0, manual: 0, current: 0, unlisted: 0 },
        rows: [],
      }
    }

    const bundles = await pluginManager.listBundles()
    const installed = bundles.filter((bundle) => bundle && bundle.installed && bundle.source)

    let items = []
    let hubError = ''
    try {
      items = await hubItems()
    } catch (error) {
      hubError = messageOf(error)
    }

    const rows = installed.map((bundle) => {
      const item = hubError ? null : findItem(items, bundle.name)
      const kind = kindOf(bundle.source)
      const latest = item ? String(item.version || '') : ''
      const latestCommit = item ? String(item.commit || '') : ''
      // `updateBundle` only accepts these two, so anything else is manual. When a
      // Host reports no `update` field, a pinned git spec or a registry spec still
      // identifies how the dependency can be replaced.
      const updateKind = bundle.update ||
        (kind === 'git' && commitOf(bundle.source) ? 'git' : kind === 'registry' ? 'registry' : '')
      const status = hubError ? 'unlisted' : statusOf(kind, bundle.version, latest, updateKind)
      return {
        name: bundle.name,
        title: (item && item.title) || bundle.name,
        version: bundle.version || '',
        latest,
        latestCommit,
        commit: commitOf(bundle.source),
        kind,
        status,
        updateKind,
        listed: Boolean(item),
        source: String(bundle.source || ''),
        spec: item ? String(item.installSpec || '') : '',
        changelog: item ? String(item.changelog || '') : '',
        dir: packageDir(bundle.name, bundle.source),
      }
    })

    const count = (status) => rows.filter((row) => row.status === status).length
    const catalog = hubError ? [] : catalogRows(items, installed)
    const catalogCount = (status) => catalog.filter((row) => row.status === status).length
    const stored = loadSettings()
    return {
      hub: currentHub(),
      hubOk: !hubError,
      error: hubError,
      guide: currentHub() + '/api/upload-guide.md',
      publishDir: stored.publishDir || '',
      publishDirs: stored.publishDirs || {},
      summary: {
        total: rows.length,
        updatable: count('update'),
        manual: count('manual'),
        current: count('current'),
        unlisted: count('unlisted'),
      },
      rows: rows.sort((left, right) => left.name.localeCompare(right.name)),
      catalog: {
        total: catalog.length,
        available: catalogCount('available'),
        updatable: catalogCount('update'),
        installed: catalog.filter((row) => row.installed).length,
        skills: catalogCount('skill'),
        rows: catalog.sort((left, right) => {
          const rank = { update: 0, available: 1, manual: 2, current: 3, skill: 4, unlisted: 5 }
          const order = (rank[left.status] ?? 9) - (rank[right.status] ?? 9)
          return order !== 0 ? order : left.name.localeCompare(right.name)
        }),
      },
    }
  }

  async function update(payload) {
    const name = String((payload && payload.name) || '').trim()
    if (!name) throw new Error('缺少插件名')
    const pluginManager = manager()
    if (!pluginManager) throw new Error('这台 Harness 没有 pluginManager 服务')

    const bundles = await pluginManager.listBundles()
    const bundle = bundles.find((one) => one && one.name === name)
    if (!bundle) throw new Error(`没有安装 ${name}`)
    if (!bundle.update) throw new Error(`${name} 的安装方式不支持自动更新（${bundle.source || '未知来源'}）`)

    const items = await hubItems()
    const item = findItem(items, name)
    if (!item) throw new Error(`平台上没有 ${name}`)
    const version = String(item.version || '')
    if (!version) throw new Error(`平台上的 ${name} 没有版本号`)
    if (compareVersion(version, bundle.version) <= 0) throw new Error(`${name} 已经是最新版本 ${bundle.version}`)

    const options = bundle.update === 'git'
      ? { spec: String(item.installSpec || '') }
      : undefined
    if (bundle.update === 'git' && !options.spec) {
      throw new Error(`平台没有给 ${name} 记录 installSpec（缺 commit），无法自动更新`)
    }

    const result = await pluginManager.updateBundle(name, version, options)
    return { name, from: bundle.version, to: version, result }
  }

  /**
   * Install an entry the platform lists but this profile does not have yet.
   * The spec is the platform's pinned-commit one, so a fresh install lands in
   * the exact shape `updateBundle` can later replace.
   * @param {Record<string, unknown>} payload
   */
  async function install(payload) {
    const wanted = String((payload && (payload.id || payload.name)) || '').trim()
    if (!wanted) throw new Error('缺少条目 id')
    const pluginManager = manager()
    if (!pluginManager) throw new Error('这台 Harness 没有 pluginManager 服务')

    const items = await hubItems()
    const item = findItem(items, wanted)
    if (!item) throw new Error(`平台上没有 ${wanted}`)
    if (item.type === 'skill') throw new Error('Skill 不走 installBundle，按平台教程把目录放到 skills 下')
    const name = String(item.name || item.id || wanted)
    const spec = String(item.installSpec || '').trim()
    if (!spec) throw new Error(`平台没有给 ${name} 记录安装指纹（缺提交或目录），只能按教程手动装`)

    const bundles = await pluginManager.listBundles()
    if (bundles.some((bundle) => bundle && bundle.installed && bundle.name === name)) {
      throw new Error(`${name} 已经装过了，用「更新」换版本`)
    }

    const result = await pluginManager.installBundle(spec)
    if (result && result.error) {
      const code = result.error.code || result.error.message || 'install-failed'
      throw new Error(`${name} 安装失败：${code}`)
    }
    return {
      name,
      version: String((result && result.version) || item.version || ''),
      application: String((result && result.application) || ''),
      spec,
      result,
    }
  }

  /**
   * Paste-ready instructions for registering an installed plugin on the hub.
   * The hub refuses entries without a screenshot, so the text points at the
   * upload guide and at the media endpoint instead of pretending this can be
   * one click.
   * @param {Record<string, unknown>} payload
   */
  async function brief(payload) {
    const name = String((payload && payload.name) || '').trim()
    if (!name) throw new Error('缺少插件名')
    const pluginManager = manager()
    if (!pluginManager) throw new Error('这台 Harness 没有 pluginManager 服务')

    const bundles = await pluginManager.listBundles()
    const bundle = bundles.find((one) => one && one.name === name)
    if (!bundle) throw new Error(`没有安装 ${name}`)
    const bundleDir = packageDir(name, bundle.source)
    if (!bundleDir) throw new Error(`找不到 ${name} 的目录`)
    const { dir } = resolveSourceDir(payload, bundleDir, name)

    let version = String(bundle.version || '')
    try {
      version = String(JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).version || version)
    } catch {
      // 目录里没有 package.json 就退回 profile 记录的版本
    }
    let commit = ''
    let dirty = false
    let pushed = false
    try {
      commit = await git(dir, ['rev-parse', 'HEAD'])
      dirty = (await git(dir, ['status', '--porcelain'])) !== ''
      pushed = (await git(dir, ['branch', '-r', '--contains', 'HEAD'])) !== ''
    } catch {
      commit = ''
    }

    const hub = currentHub()
    const guide = `${hub}/api/upload-guide.md`
    const text = [
      `把这个插件登记到内网分享平台（${hub}）：`,
      `1. 先读上传教程：${guide}`,
      `2. 插件目录：${dir}`,
      `3. 包名：${name}，版本：${version || '未知'}${commit ? `，提交：${commit}` : '，这个目录不是 git 仓库（没有提交号，别人拿到的版本不可更新）'}`,
      `4. 截图必填：先把插件跑起来截一张面板图，POST ${hub}/api/media/${name}（body 是 png 原始字节）`,
      `5. 条目里带上 commit，平台会据此拼 installSpec，别人才可以一键装、一键更新`,
      dirty ? '注意：工作区还有未提交的改动，登记出去的提交不包含这些改动' : '',
      commit && !pushed ? '注意：这个提交还没推到远端，别人拉不到' : '',
      `6. 登记完把条目 id 发我，我在插件中心就能看到`,
    ].filter(Boolean).join('\n')

    return { name, dir, version, commit, dirty, pushed, guide, text }
  }

  async function publish(payload) {
    const name = String((payload && payload.name) || '').trim()
    if (!name) throw new Error('缺少插件名')
    const pluginManager = manager()
    if (!pluginManager) throw new Error('这台 Harness 没有 pluginManager 服务')

    const bundles = await pluginManager.listBundles()
    const bundle = bundles.find((one) => one && one.name === name)
    if (!bundle) throw new Error(`没有安装 ${name}`)
    const bundleDir = packageDir(name, bundle.source)
    if (!bundleDir) throw new Error(`找不到 ${name} 的目录`)
    const source = resolveSourceDir(payload, bundleDir, name)
    const dir = source.dir

    const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
    const version = String(manifest.version || bundle.version || '')
    if (!version) throw new Error('package.json 没有 version')
    const commit = await git(dir, ['rev-parse', 'HEAD'])
    if (!COMMIT_RE.test(commit)) {
      throw new Error(
        `发文要提交号，但 ${dir} 不是 git 仓库（或者 git 读不到 HEAD）。` +
        `把「发布源目录」填成 ${name} 的仓库工作副本再发布，比如 aitools 里的 dsh-plugins/${name}。`,
      )
    }
    // 记住用户指定的源目录：认的是「哪个插件用哪个目录」，不是覆盖成全局唯一
    if (source.custom) await settings({ publishDir: dir, publishFor: name })
    const dirty = (await git(dir, ['status', '--porcelain'])) !== ''
    const pushed = (await git(dir, ['branch', '-r', '--contains', 'HEAD'])) !== ''

    const item = await hubItem(name)
    if (!item) throw new Error('平台上还没有这个条目：先去平台登记一次（需要截图），之后这里才能发布新版本')

    const rootSpec = item.install && item.install.path ? '' : repoRootSpec(item.repo, commit)

    const payloadBody = {
      id: item.id,
      type: item.type,
      name: item.name,
      title: item.title,
      version,
      commit,
      changelog: String((payload && payload.changelog) || item.changelog || ''),
      summary: item.summary,
      features: item.features,
      tags: item.tags,
      screenshots: item.screenshots,
      author: item.author,
      repo: item.repo,
      install: item.install,
      // 仓库根目录就是包时平台拼不出 spec（它要一个子目录），不补的话版本升了、spec 还停在旧提交
      ...(rootSpec ? { installSpec: rootSpec } : {}),
    }
    const response = await fetch(currentHub() + '/api/upload', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payloadBody),
      signal: AbortSignal.timeout(HUB_TIMEOUT_MS * 2),
    })
    const body = await response.json().catch(() => null)
    if (!response.ok || !body || body.ok !== true) {
      const message = body && body.error && body.error.message ? body.error.message : `平台返回 HTTP ${response.status}`
      throw new Error(message)
    }
    return {
      name,
      version,
      commit,
      dirty,
      pushed,
      installSpec: body.installSpec || '',
      url: body.url || '',
    }
  }

  async function settings(payload) {
    const current = loadSettings()
    // currentHub() 兜住默认值，避免只改 publishDir 时被 hub 校验挡住
    const wantedHub = payload && payload.hub !== undefined ? normalizeHub(payload.hub) : currentHub()
    if (!wantedHub) throw new Error('hub 必须是 http(s) 地址')
    const publishDir = payload && payload.publishDir !== undefined
      ? String(payload.publishDir || '').trim()
      : (current.publishDir || '')
    // publishFor 是「这个目录属于哪个插件」，让每个插件记住各自的发布源目录
    const publishFor = payload && typeof payload.publishFor === 'string' ? payload.publishFor.trim() : ''
    const publishDirs = { ...current.publishDirs }
    if (publishFor && publishDir) publishDirs[publishFor] = publishDir
    const { mkdir, writeFile } = await import('node:fs/promises')
    await mkdir(join(harnessHome(), 'storages', 'dsh-plugin-center'), { recursive: true })
    await writeFile(settingsFile(), JSON.stringify({ hub: wantedHub, publishDir, publishDirs }, null, 2), 'utf8')
    hubUrl = wantedHub
    return { hub: hubUrl, publishDir, publishDirs }
  }

  async function handle(payload) {
    switch (String(payload.action || 'scan')) {
      case 'scan':
        return scan(payload)
      case 'update':
        return update(payload)
      case 'install':
        return install(payload)
      case 'brief':
        return brief(payload)
      case 'publish':
        return publish(payload)
      case 'settings':
        return settings(payload)
      default:
        throw new Error(`未知操作：${String(payload.action)}`)
    }
  }

  return {
    async serve(request) {
      try {
        const payload = request.method === 'GET' ? {} : await request.json()
        const result = await handle(isObject(payload) ? payload : {})
        return json({ ok: true, result })
      } catch (error) {
        return json({ ok: false, error: messageOf(error) })
      }
    },
  }
}

/** @param {unknown} body */
function json(body) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

/**
 * Mount the route. Plugin management ships with every profile; the `ctx.get`
 * fallback keeps the row mounted (and the panel explanatory) on a Host without
 * it, instead of failing the whole bundle.
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
export function apply(ctx) {
  const center = createCenter(ctx)
  ctx.effect(() => ctx.connection.fetch.register({
    path: ROUTE,
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    fetch: request => center.serve(request),
  }), 'plugin-center: /api/plugin-center route')
}