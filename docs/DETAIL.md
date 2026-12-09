# 插件中心 · 设计说明

## 它解决什么

平台的条目只记录元数据，插件装在谁机器上是各人的事。想升级时，用户通常不知道「自己装的是哪一版」「平台上是哪一版」「能不能直接换」。

这个插件把三件事串起来：

1. **检测**：把 profile 里装着的每个插件，和平台条目比版本；
2. **更新**：对能更新的插件，直接调 DSH 自己的 `pluginManager.updateBundle`；
3. **登记**：把当前 checkout 的版本和提交写回平台，让别人也能拿到。

## 谁能自动更新，谁不能

DSH 的 `listBundles()` 会给每个已装插件一个 `update` 字段，只有两种值能进自动更新：

| profile 里的依赖 | `update` | 本插件的处理 |
|---|---|---|
| `git+ssh://…git#<40 位提交>&path:/目录` | `git` | 可更新：`updateBundle(name, version, { spec })` |
| `name@1.2.3`（npm registry） | `registry` | 可更新：`updateBundle(name, version)` |
| `link:` / `file:`（本地目录） | 无 | 只能手动：改完重启 DSH 就生效，平台上的版本号靠「发布」更新 |
| 其它（分支/tag 的 git spec、tarball） | 无 | 标「不可自动」，需要重新安装 |

所以平台条目必须带 `commit`：没有提交就拼不出 `spec`，也就没有可执行的更新目标。平台侧 `POST /api/upload` 接受 `commit`（40 位）并据此生成 `installSpec`；`GET /api/install/:id` 会把 `commit` / `installSpec` / `changelog` 一起返回。

## 一次更新的完整路径

```
面板点「更新」
  → Host /api/plugin-center { action: 'update', name }
  → 读平台 /api/items 拿最新 version + installSpec
  → 版本比较（本地 < 平台才继续）
  → pluginManager.updateBundle(name, version, { spec })
  → DSH 移除旧包 → 装新提交 → 报告 restart-required
  → 面板提示「重启 Harness 后生效」
```

失败时 DSH 会把 profile 还原成原版本，面板只展示错误，不重试、不绕过。

## 版本比较

`compareVersion` 按 `major.minor.patch[-pre]` 解析；预发布版本低于同号正式版；解析不出来的版本按「最旧」处理，这样缺版本号的条目不会被误判成最新。

## 发布的边界

「发布」只做**登记**，不做 `git push`：

- 读 `<目录>/package.json` 的 `version`；
- 读 `git -C <目录> rev-parse HEAD`；
- 检查 `git status --porcelain`（脏）与 `git branch -r --contains HEAD`（没推），两者都只**警告**；
- 用条目原有的 `author` 与 `screenshots` 组装上传体，`POST /api/upload`。

凭据留在平台侧（按 `author.email` 做归属校验），插件本身不存 token。插件也不能替用户推代码：凭据、冲突、误推都在插件里，出了问题很难查，所以只提示「还没推」。

行上的「发布」只在 Host 解析出插件目录（`row.dir`）时出现。目录按「同名包就装在本 Host 旁边」解析——两者同处 profile 的 `node_modules`，用 `createRequire(import.meta.url)` 解析名字再回溯到 `package.json` 认名字；`DSH_PROFILE_DIR` 只作兜底，因为它只是注入给模型 shell 调用的事实，宿主进程里并没有。早期版本只认这个变量，git 装的插件全部拿不到目录，「发布」和「复制发布说明」两个按钮因此永远不出现。

## 界面

只有一页：平台目录。本机装了什么只用来给每行标「已装版本 / 状态」，不再单独列出 profile 里的其他插件——那些和平台无关的插件不该出现在这里。

- 顶栏：「打开平台」把内网站点用 iframe 开在面板里（跨域只影响读 DOM，不影响展示）；遮罩或「关闭」退出，右上角「新窗口打开」跳浏览器。CSP 若禁止 frame，页面会是空白，此时用「新窗口打开」。
- 卡片：「平台地址 + 保存并检查」、四个计数（可更新 / 未安装 / 已装条目 / 平台条目）、筛选胶囊、目录表。
- 底部：「发布新版本」常驻——填 changelog 后点行上的「发布」。

## 平台地址

默认取代码里的 `DEFAULT_HUB`，可用环境变量 `DSH_PLUGIN_CENTER_HUB` 覆盖初值；面板里改了会存到 `~/.dsh/storages/dsh-plugin-center/settings.json`。

## 验证

- `test/host-smoke.mjs`：假 `pluginManager` + 假平台 + 一个真 git 仓库，跑通 scan / update / publish / settings，并断言「link 装的不允许自动更新」「平台挂了只报错不抛」「上传体复用了原条目的截图」。
- `test/package-dir.mjs`：把 Host 真身放进一个和 profile 同构的 `node_modules` 里，删掉 `DSH_PROFILE_DIR`（宿主本来就没有），断言 git 装的邻居插件仍能解析出目录。
- `test/client-render.cjs`：用 React 替身渲染空态、有数据、平台不可达三种状态，断言状态徽章、按钮出现条件（可更新才有「更新」、有目录才有「复制/发布」）与文案。

都没覆盖到的：真实平台 + 真实 profile 的一次完整「更新 → 重启」链路，需要人工在 GUI 里点一次确认。