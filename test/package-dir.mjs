/**
 * Regression test for `packageDir`.
 *
 * `DSH_PROFILE_DIR` is a fact DSH injects into model shell calls only; the Host
 * process never has it. Resolving the profile directory through that variable
 * made every git-installed row report `dir: ''`, so the client skipped the row's
 * 发布 / 复制发布说明 buttons and the whole publish path became unreachable.
 *
 * The test rebuilds the real layout — this Host bundle and its target both live
 * in one `node_modules` — with the variable deleted, and asserts the target is
 * still found.
 *
 *   node test/package-dir.mjs
 */
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = await mkdtemp(join(tmpdir(), 'plugin-center-dir-'))
const modules = join(root, 'profiles', 'desktop', 'node_modules')
const selfDir = join(modules, 'dsh-plugin-center')
const targetDir = join(modules, 'dsh-target')
const linkedDir = join(root, 'dsh-linked')

await mkdir(selfDir, { recursive: true })
await mkdir(targetDir, { recursive: true })
await mkdir(linkedDir, { recursive: true })

// 被测 Host 真身：放进一个和 profile 结构相同的 node_modules
await copyFile(new URL('../index.js', import.meta.url), join(selfDir, 'index.js'))
await writeFile(join(selfDir, 'package.json'), JSON.stringify({
  name: 'dsh-plugin-center', version: '0.0.0', type: 'module', exports: { '.': './index.js' },
}, null, 2))
// 邻居：像 git 装出来的插件那样，只有包本体、没有 .git
await writeFile(join(targetDir, 'index.js'), 'export const apply = () => {}\n')
await writeFile(join(targetDir, 'package.json'), JSON.stringify({
  name: 'dsh-target', version: '1.0.0', type: 'module', exports: { '.': './index.js' },
}, null, 2))
await writeFile(join(linkedDir, 'package.json'), JSON.stringify({ name: 'dsh-linked', version: '1.0.0' }, null, 2))

const spec = 'git+ssh://git@example.com/demo/plugins.git#' + 'a'.repeat(40) + '&path:/dsh-plugins/dsh-target'

// 宿主里没有这个变量：这正是线上出错的条件
delete process.env.DSH_PROFILE_DIR
const { packageDir } = await import(pathToFileURL(join(selfDir, 'index.js')).href)

const resolved = packageDir('dsh-target', spec)
assert(resolved === realpathSync(targetDir), 'git 装的邻居能解析出目录（实测 ' + (resolved || '空') + '）')

const linked = packageDir('dsh-linked', 'link:' + linkedDir)
assert(linked === realpathSync(linkedDir), 'link 装的仍然指向工作副本')

const missing = packageDir('dsh-absent', spec)
assert(missing === '', '没装的包解析不出目录，不该编一个路径出来')

// 变量在的时候只是兜底，结果不变
process.env.DSH_PROFILE_DIR = join(root, 'profiles', 'desktop')
assert(packageDir('dsh-target', spec) === realpathSync(targetDir), '有环境变量时结果一致')

await rm(root, { recursive: true, force: true })
console.log('package-dir ok:', resolved)

function assert(condition, message) {
  if (!condition) throw new Error('assertion failed: ' + message)
}