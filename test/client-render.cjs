/**
 * Structural render check for the browser half: runs the bundle factory with a
 * tiny React stand-in, captures the registered panel, and renders the empty,
 * populated and error states.
 */
const fs = require('node:fs')
const path = require('node:path')

const states = []
let hookIndex = 0
const effects = []
const fakeReact = {
  createElement(type, props, ...children) {
    return { type, props: props || {}, children: children.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false) }
  },
  useState(initial) {
    const index = hookIndex++
    if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial
    const set = (value) => { states[index] = typeof value === 'function' ? value(states[index]) : value }
    return [states[index], set]
  },
  useMemo(factory) { hookIndex++; return factory() },
  useCallback(fn) { hookIndex++; return fn },
  useEffect(effect) { effects.push(effect); hookIndex++ },
  useRef(initial) {
    const index = hookIndex++
    if (!(index in states)) states[index] = { current: initial }
    return states[index]
  },
}

const logged = []
const fakeWindow = {
  __ModuleLoader__: { load(entry) { logged.push(entry) } },
  localStorage: { getItem: () => null, setItem: () => {} },
  addEventListener: () => {},
  removeEventListener: () => {},
}

const source = fs.readFileSync(path.join(__dirname, '..', 'client.js'), 'utf8')
new Function('window', 'fetch', source)(fakeWindow, async () => { throw new Error('no network in render check') })

if (logged.length !== 1) throw new Error('client bundle did not register exactly one factory')
if (logged[0].id !== 'dsh-plugin-center') throw new Error('bundle id mismatch: ' + logged[0].id)

const plugin = logged[0].factory((name) => {
  if (name === 'react') return fakeReact
  throw new Error('unexpected require: ' + name)
})

const registrations = []
const t = (key, params) => key + (params ? '(' + Object.values(params).join(',') + ')' : '')
const elements = []
const doc = {
  createElement: () => ({ dataset: {}, set textContent(value) { elements.push(value) }, remove() {} }),
  head: { append() {} },
}
global.document = doc
global.navigator = { clipboard: { writeText: async () => {} } }

const ctx = {
  effect(fn) { const disposer = fn(); return disposer },
  locale: { register() { return () => {} }, bind() { return t }, subscribe() { return () => {} } },
  slots: {
    inject(key, callback) { callback(); return () => {} },
    register(options, component) { registrations.push({ options, component }); return () => {} },
  },
}

if (plugin.inject.join(',') !== 'slots,locale') throw new Error('inject face changed')
plugin.apply(ctx)
const main = registrations.find(r => r.options.name === 'main')
const sidebar = registrations.find(r => r.options.name === 'sidebar.panellist')
if (!main || main.options.key !== 'plugin-center') throw new Error('main panel not registered')
if (!sidebar || sidebar.options.id !== 'plugin-center') throw new Error('sidebar entry not registered')
if (!sidebar.options.label().includes('panel')) throw new Error('sidebar label not localized: ' + sidebar.options.label())
if (elements.length !== 1 || !elements[0].includes('.pc-page')) throw new Error('styles not injected')

// 侧边栏那一格必须是彩色包图标，而不是单色字形
const icon = expand(sidebar.component({ size: 20 }))
if (icon.type !== 'img') throw new Error('sidebar icon should be an <img>, got ' + icon.type)
if (!String(icon.props.src).startsWith('data:image/png;base64,')) throw new Error('sidebar icon should embed the package icon')
if (icon.props.width !== 20 || icon.props.height !== 20) throw new Error('sidebar icon should honor the requested size')
const iconDefault = expand(sidebar.component({}))
if (iconDefault.props.width !== 18) throw new Error('sidebar icon should default to 18px')

function render(props) {
  hookIndex = 0
  return main.component({ t, ...props })
}

/** Expand function components the way React would, so class lookups see their output. */
function expand(node) {
  if (!node || typeof node !== 'object') return node
  if (typeof node.type === 'function') return expand(node.type(node.props))
  return { ...node, children: (node.children || []).map(expand) }
}

function byClass(node, name) {
  const out = []
  const walk = (one) => {
    if (!one || typeof one !== 'object') return
    const classes = String((one.props && one.props.className) || '').split(/\s+/)
    if (classes.includes(name)) out.push(one)
    for (const child of one.children || []) walk(child)
  }
  walk(expand(node))
  return out
}

function textOf(node) {
  if (node === null || node === undefined) return ''
  if (typeof node !== 'object') return String(node)
  const expanded = expand(node)
  return (expanded.children || []).map(textOf).join('')
}

// ---- empty state ----
states[0] = null
const empty = render({})
if (byClass(empty, 'pc-empty').length !== 1) throw new Error('empty state missing')
if (!textOf(empty).includes('empty')) throw new Error('empty text not localized: ' + textOf(empty))

// ---- populated ----
states[0] = {
  hub: 'http://127.0.0.1:8710',
  hubOk: true,
  error: '',
  summary: { total: 4, updatable: 1, manual: 2, current: 1, unlisted: 1 },
  rows: [
    { name: 'dsh-gitplugin', title: 'git 插件', version: '1.0.0', latest: '1.6.0', latestCommit: 'b'.repeat(40), commit: 'a'.repeat(40), kind: 'git', status: 'update', updateKind: 'git', listed: true, source: 'git+ssh://x', spec: 'git+ssh://x', changelog: '修了一个问题', dir: 'D:/x' },
    { name: 'dsh-demo', title: '演示插件', version: '2.0.0', latest: '2.0.0', latestCommit: '', commit: '', kind: 'link', status: 'manual', updateKind: '', listed: true, source: 'link:D:/demo', spec: '', changelog: '', dir: 'D:/demo' },
    { name: 'dsh-current', title: '已最新', version: '3.0.0', latest: '3.0.0', latestCommit: 'c'.repeat(40), commit: 'c'.repeat(40), kind: 'registry', status: 'current', updateKind: 'registry', listed: false, source: 'dsh-current@3.0.0', spec: '', changelog: '', dir: '' },
    { name: 'dsh-unlisted', title: '没登记过的', version: '0.1.0', latest: '', latestCommit: '', commit: '', kind: 'link', status: 'unlisted', updateKind: '', listed: false, source: 'link:D:/unlisted', spec: '', changelog: '', dir: 'D:/unlisted' },
  ],
  catalog: {
    total: 4,
    available: 1,
    updatable: 1,
    installed: 2,
    skills: 1,
    rows: [
      { id: 'dsh-gitplugin', name: 'dsh-gitplugin', title: 'git 插件', type: 'plugin', version: '1.6.0', latest: '1.6.0', commit: 'b'.repeat(40), latestCommit: 'b'.repeat(40), installed: true, installedVersion: '1.0.0', installedCommit: 'a'.repeat(40), kind: 'git', status: 'update', updateKind: 'git', spec: 'git+ssh://x', changelog: '', summary: '', dir: 'D:/x' },
      { id: 'dsh-fresh', name: 'dsh-fresh', title: '没装过的', type: 'plugin', version: '1.2.0', latest: '1.2.0', commit: 'd'.repeat(40), latestCommit: 'd'.repeat(40), installed: false, installedVersion: '', installedCommit: '', kind: 'none', status: 'available', updateKind: '', spec: 'git+ssh://y', changelog: '', summary: '', dir: '' },
      { id: 'skill-thing', name: 'skill-thing', title: '某个 Skill', type: 'skill', version: '1.0.0', latest: '1.0.0', commit: '', latestCommit: '', installed: false, installedVersion: '', installedCommit: '', kind: 'none', status: 'skill', updateKind: '', spec: '', changelog: '', summary: '', dir: '' },
      { id: 'dsh-current', name: 'dsh-current', title: '已最新', type: 'plugin', version: '3.0.0', latest: '3.0.0', commit: 'c'.repeat(40), latestCommit: 'c'.repeat(40), installed: true, installedVersion: '3.0.0', installedCommit: 'c'.repeat(40), kind: 'registry', status: 'current', updateKind: 'registry', spec: '', changelog: '', summary: '', dir: '' },
    ],
  },
}
states[1] = ''
states[2] = null
states[3] = 'http://127.0.0.1:8710'
states[4] = ''
states[5] = 'all'
states[6] = false
states[7] = ''
/** 保留一份完整的假数据，后面的用例会被覆盖 */
const populated = states[0]
const filled = render({})
const badges = byClass(filled, 'pc-badge')
if (badges.length !== 4) throw new Error('expected 4 status badges, got ' + badges.length)
const statuses = byClass(filled, 'pc-table')[0].children[1].children.map(row => row.props['data-status'])
if (statuses.join(',') !== 'update,available,skill,current') throw new Error('row order/status wrong: ' + statuses.join(','))
const buttons = byClass(filled, 'pc-btn')
const labels = buttons.map(textOf).filter(Boolean)
const count = (list, label) => list.filter(one => one === label).length
if (count(labels, 'update') !== 1) throw new Error('only the updatable row offers update: ' + labels.join('|'))
if (count(labels, 'install') !== 1) throw new Error('only the missing row offers install: ' + labels.join('|'))
if (count(labels, 'publish') !== 1) throw new Error('publish only for listed rows with a dir: ' + labels.join('|'))
if (labels.includes('copyBrief')) throw new Error('listed rows do not need the briefing: ' + labels.join('|'))
if (!textOf(filled).includes('colName')) throw new Error('table headers not localized')
const stats = byClass(filled, 'pc-stat-num').map(textOf)
if (stats.join(',') !== '1,1,2,4') throw new Error('stat tiles wrong: ' + stats.join(','))
// 只留平台视图：没有页签，发布区常驻
if (byClass(filled, 'pc-seg-item').length !== 0) throw new Error('view tabs should be gone')
if (byClass(filled, 'pc-field').length !== 2) throw new Error('publish card should always be present')
if (!textOf(filled).includes('uploadGuide')) throw new Error('upload guide row missing')
const sourceInput = byClass(filled, 'pc-input').find((input) => input.props.id === 'pc-source')
if (!sourceInput) throw new Error('publish source dir input missing')
const guideLink = byClass(filled, 'pc-guide-link')[0]
if (!guideLink || !String(guideLink.props.href).endsWith('/api/upload-guide.md')) throw new Error('guide link should point at the hub markdown')

// 未登记的插件只给「复制发布说明」，不给发布（发布需要条目已存在）
states[0].catalog.rows.push({
  id: 'dsh-unlisted', name: 'dsh-unlisted', title: '没登记过的', type: 'plugin', version: '0.1.0', latest: '0.1.0',
  commit: '', latestCommit: '', installed: true, installedVersion: '0.1.0', installedCommit: '', kind: 'link',
  status: 'manual', updateKind: '', spec: '', changelog: '', summary: '', dir: 'D:/unlisted', listed: false,
})
const withUnlisted = render({})
const unlistedRow = byClass(withUnlisted, 'pc-table')[0].children[1].children
  .find((row) => row.props['data-status'] === 'manual')
const unlistedButtons = unlistedRow.children[4].children.map(textOf).filter(Boolean)
if (!unlistedButtons.includes('copyBrief')) throw new Error('unlisted row should offer copyBrief: ' + unlistedButtons.join('|'))
if (unlistedButtons.includes('publish')) throw new Error('unlisted row cannot publish: ' + unlistedButtons.join('|'))
states[0].catalog.rows.pop()

// 本地目录但拿不到路径时，不给任何没意义的按钮
states[0].catalog.rows[0].dir = ''
const noDir = render({})
if (count(byClass(noDir, 'pc-btn').map(textOf), 'publish') !== 0) throw new Error('publish should need a dir')
states[0].catalog.rows[0].dir = 'D:/x'

// ---- 筛选 ----
states[5] = 'update'
if (byClass(render({}), 'pc-table')[0].children[1].children.length !== 1) throw new Error('update filter should keep one row')
states[5] = 'available'
if (byClass(render({}), 'pc-table')[0].children[1].children.length !== 1) throw new Error('available filter should keep one row')
states[5] = 'all'

// ---- hub error notice ----
states[2] = { kind: 'bad', text: 'hubBad(连接被拒绝)' }
const offline = render({})
const notices = byClass(offline, 'pc-notice')
if (notices.length !== 1 || notices[0].props['data-kind'] !== 'bad') throw new Error('hub error notice missing')
states[2] = null

// ---- 平台站点开在面板里 ----
states[6] = true
const framed = render({})
const overlays = byClass(framed, 'pc-frame-overlay')
if (overlays.length !== 1) throw new Error('hub frame overlay missing')
const frameIframe = byClass(framed, 'pc-frame-body')[0].children[0]
if (frameIframe.type !== 'iframe' || frameIframe.props.src !== 'http://127.0.0.1:8710') throw new Error('frame should load the hub url')
const frameBar = byClass(framed, 'pc-frame-bar')[0]
const external = byClass(framed, 'pc-btn-quiet').find((node) => node.type === 'a')
if (!external || !String(external.props.href).startsWith('http://127.0.0.1:8710')) throw new Error('frame should offer an external tab')
states[6] = false
if (byClass(render({}), 'pc-frame-overlay').length !== 0) throw new Error('frame should stay closed by default')

console.log('client render ok:', JSON.stringify({ badges: badges.length, buttons: labels.length, statuses: statuses.join(','), frame: true }))