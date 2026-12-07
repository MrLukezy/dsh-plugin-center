# dsh-plugin-center

内网插件平台的客户端：看平台上有哪些插件、一键安装/更新、把新版本登记回平台。

![插件中心面板](assets/panel.png)

## 面板里有什么

只有一页：平台上的**所有**条目，一行一个。

| 列 | 含义 |
|---|---|
| 已装 | 本地版本 + profile 里固定的提交号（只有 git 安装才有） |
| 平台 | 平台记录的版本 + 提交号 |
| 状态 | 可更新 / 可安装 / 已最新 / 需手动 / 不可自动 / Skill |
| 操作 | 安装（本机没装）、更新（可更新时）、发布（已登记的）、复制发布说明（还没登记的） |

右上角两个按钮：「打开平台」把内网站点直接开在面板里（点遮罩或「关闭」退出，右上角可跳新窗口），「重新检查」重扫平台与本机版本。

面板不统计、也不列出本机其他插件——只显示平台登记过的条目，以及本机对应装了没有、装的是哪一版。

「打开平台」把内网站点直接开在面板里（遮罩或「关闭」退出，右上角可跳浏览器新窗口）：

![平台站点开在面板里](assets/panel-hub.png)

「安装」会用平台记录的固定提交 spec 调 `pluginManager.installBundle`——装完就是可一键更新的形态。Skill 不是插件包，标成 `Skill` 不给安装按钮，按平台教程放目录。

列表上方的筛选胶囊：全部 / 未安装 / 只看可更新，数字是当前计数。

底部「发布新版本」区常驻：填这一版改了什么，点行上的「发布」把当前版本登记回平台；`发布源目录` 用于 link 安装、目录里没有 git 历史的情况。

右上角可改平台地址（默认是代码里的 `DEFAULT_HUB`，也可用环境变量 `DSH_PLUGIN_CENTER_HUB` 覆盖），存到 `~/.dsh/storages/dsh-plugin-center/settings.json`。

侧边栏那一格用的是包图标本身（icon.png 的 128px 版本以 data URL 内嵌进 client.js），和会话清理、hfsy 工作台一样是彩色图标，不是单色字形。sidebar.panellist 是宿主的扁平列表，一个插件只能占一格，没法嵌套子项。

样式与会话清理共用一套：`--dsw-alias-*` 主题变量、玻璃卡片、胶囊按钮、表头小字大写，深浅色跟随宿主主题。

## 为什么有的插件不能一键更新

能不能自动更新，取决于**安装方式**，不是插件本身：

| 安装方式 | 能否一键更新 |
|---|---|
| `plugin_manager install_bundle "git+ssh://…#<40位提交>&path:/子目录"` | ✅ |
| `npm` 包（registry 依赖） | ✅ |
| `install_bundle <本地目录>`（`link:` / `file:`） | ❌ 本地目录不会自动更新，改完重启即可 |

所以平台的安装步骤优先给固定提交的 git spec，装完就是可更新形态。

## 发布

![发布区](assets/panel-publish.png)

**已登记的插件**：面板里点对应行的「发布」（填一句这一版改了什么），插件读 `version` 与 `git rev-parse HEAD` 登记回平台。

`link:` 装出来的插件目录往往只是开发时的一份普通目录，没有 git 历史，直接发布会报「不是 git 仓库」。这时在**发布源目录**里填它的仓库工作副本——填仓库根也行，会自己找 `dsh-plugins/<name>` 和 `<name>` 两种位置——填一次就记住，下次直接用：

```
D:\repos\aitools                                  # 仓库根，所有插件共用
D:\repos\aitools\dsh-plugins\dsh-plugin-center    # 或者精确到某个插件
```

**还没登记的插件**：那一行只给「复制发布说明」，不假装能一键上传——平台要求至少一张真实截图，这一步没法代劳。复制出来的是一段现成的话：

```
把这个插件登记到内网分享平台（<你的平台地址>）：
1. 先读上传教程：<你的平台地址>/api/upload-guide.md
2. 插件目录：D:\...\dsh-foo
3. 包名：dsh-foo，版本：0.1.0，提交：<40 位>
4. 截图必填：… POST /api/media/dsh-foo
5. 条目里带上 commit，平台会据此拼 installSpec
```

发布区顶部还有「上传教程」链接和「复制教程链接」按钮，粘给任意 AI 就能照着传。

### 发布新版本的老流程

1. 改代码、改 `package.json` 的 `version`、提交并 **push**；
2. 面板里点对应行的「发布」（填一句这一版改了什么）；
3. 插件读 `version` 与 `git rev-parse HEAD`，把两者连同条目原有的作者、截图一起登记到平台；
4. 别人打开插件中心就能看到「可更新」。

工作区有未提交改动、或者这个提交还没推到远端时，面板会给出警告——那种情况下发出去的是「别人拿不到」的版本。

## 安装

```powershell
plugin_manager install_bundle "<你的仓库地址>#<40位提交>&path:/dsh-plugins/dsh-plugin-center"
```

开发时也可以直接装本地目录（但那样就不能自我更新了）：

```powershell
plugin_manager install_bundle "D:\lukezy\deepseek_harness\chat\dsh-plugin-center"
```

## 测试

```powershell
node test/host-smoke.mjs     # 假 pluginManager + 假平台 + 真 git 仓库
node test/client-render.cjs  # React 替身渲染空态 / 有数据 / 平台不可达
```

## 目录

```
index.js            Host：scan / update / publish / settings 四个动作，一条 api/plugin-center 路由
client.js           浏览器：侧边栏入口 + 面板
icon.png            包图标（拼图 + 向上箭头，与会话清理同一套 3D 白模风格）
locale/zh.json      展示文案（标题、描述、详情入口）
docs/DETAIL.md      设计说明：状态判定、更新链路、发布边界
assets/panel.png    面板截图（平台条目用）
assets/panel-hub.png 「打开平台」把站点开在面板里
test/               上面两条测试
```