# 重启 DeepSeek Harness Desktop

简体中文 | [English](README.en.md)

一个完整、可安装的 DSH Desktop 插件。它在左下角个人弹窗（账号菜单）中提供醒目的「重启」入口，并通过中文二次确认、防重复请求与可重试的错误反馈，安全地重新启动 DeepSeek Harness Desktop 及其 Harness Host。

插件只使用 DSH 的 bundle、Client slot 与 Host Web 路由扩展点，不改动 DSH Desktop 的核心文件；禁用或卸载后会自动恢复官方账号菜单并移除路由。

GitHub 仓库：<https://github.com/white-elephant-li/dsh-desktop-restart> · Releases：<https://github.com/white-elephant-li/dsh-desktop-restart/releases>

Windows 下，菜单中「设置」右侧会按官方格式显示快捷键提示 `Ctrl+,`。

![重启入口界面预览（设置快捷键提示为 Ctrl+,）](docs/preview.svg)

## 功能特性

- **与现有菜单一致**：沿用官方账号菜单的宽度、行高、图标栅格和圆角；「重启」与其他菜单项共用透明底色、文字与图标颜色，以及一致的悬停 / 键盘焦点反馈，并在账号操作前加入分隔线。
- **准确的快捷键提示**：直接使用 DSH 提供的键帽片段显示「设置」快捷键。官方在 Windows 上返回 `["Ctrl", "+", ","]`，其中 `"+"` 是独立分隔片段；插件不再二次拼接，因此显示为 `Ctrl+,`，不会出现 `Ctrl+++,`。
- **清晰的二次确认**：标题为「重启 Harness？」，使用带图标的品牌色标题块和警示说明，明确提示会中断正在运行的对话、任务和工具。
- **安全的取消语义**：「取消」、右上角关闭、`Esc` 和点击遮罩只关闭弹窗，不发送请求、不写文件、不退出进程；默认焦点位于「取消」。
- **完整的键盘与无障碍支持**：菜单支持方向键、`Home`/`End`、`Esc` 与自然的 `Tab` 离开；弹窗包含焦点约束、`aria-modal`、`aria-busy`、`aria-live` 与关闭后的焦点恢复。
- **单次执行**：Client 使用同步锁，Host 使用进程内的 `restarting` 状态；连续点击或重复请求不会启动多个重启中继。
- **可感知的失败反馈**：启动失败、退出失败或等待超时都会切换到「重启失败」弹窗，提供「关闭」「重试」；技术信息折叠在「查看技术细节」中。
- **精简、可清理的运行代码**：重启状态集中在 `useRestartController`，关闭弹窗或卸载时会中止未完成的请求与轮询；样式通过 `ctx.effect` 只注入一次并随插件卸载移除。
- **兼容性保护**：Host 在退出前校验父进程确实是当前安装的 DeepSeek Harness 可执行文件；重启中继从原主进程命令行还原参数，并清理只属于 Node 子进程的环境变量。

## 界面行为

1. 打开左下角个人弹窗，菜单依次提供「设置」「意见反馈」「重启」；「设置」右侧显示官方快捷键提示（Windows 为 `Ctrl+,`），分隔线之后是「退出登录」或「登录」。
2. 点击「重启」后出现确认框，标题为「重启 Harness？」，正文为：
   > 重启会中断当前正在运行的对话、任务和工具，并重新启动 DeepSeek Harness。确定现在重启吗？
3. 点击「取消」、关闭按钮、按 `Esc` 或点击遮罩：只关闭弹窗，无副作用。
4. 点击「确认」：Client 发送一次经过认证的 `POST /dsh-desktop-restart`；Host 返回 `202` 后请求 Desktop 主进程退出，由独立中继脚本启动新的 Desktop 实例。
5. 新实例启动后重新加载工作区。重启中会中断所有正在运行的对话、任务和工具。

## 安装与启用

### 通过 DSH Desktop 图形界面

1. 从 GitHub 下载本仓库源码 ZIP，或下载 Release 中的插件打包件并解压。
2. 打开 DSH Desktop 的「插件」页面，选择「添加插件」，指定本目录。
3. 在「已安装插件」中确认「重启 DeepSeek Harness」已启用。
4. 如页面尚未刷新，重新加载一次 Desktop 窗口。打开左下角个人弹窗即可看到「重启」。

### 通过 `plugin_manager`

```json
{
  "action": "install_bundle",
  "target": "path/to/dsh-desktop-restart"
}
```

安装后如被手动禁用，可在「插件」页面打开开关，或调用：

```json
{ "action": "set_plugin", "target": "dsh-desktop-restart", "enabled": true }
```

`target` 以插件列表显示的实际 entry id 为准。包名中的 `@local` 是 DSH 本地 bundle 的命名约定，不包含个人或机器信息；本仓库通过 GitHub 发布，不依赖 npm。如需发布到 npm，可改为自己的作用域并重新安装。

### 从源码进行本地验证

无需安装任何依赖，Node.js 24+ 即可运行检查与测试：

```powershell
npm run check
npm test
npm run audit:public
```

## 重启机制的接入点

DSH Desktop `0.4.0-rc.1` 与 `0.4.0-rc.2` 的 preload/API 都没有向插件暴露“重启应用”的方法，Host 也没有 `ctx.appExit` 或现成的重启服务。因此本插件在自身 Host 中提供完整接入点：

| 组成部分 | 位置 | 作用 |
| --- | --- | --- |
| 认证路由 | `index.js` 的 `createRestartRoute()` / `apply(ctx)` | 挂载 `GET/HEAD/POST /dsh-desktop-restart`，校验请求并启动中继 |
| 防重复状态 | `index.js` 的 `state.restarting` | 同一 Host 内只允许一个重启流程 |
| 中继脚本 | `restart-helper.mjs` | 等待旧主进程与旧 Host 退出，清理环境后启动新的 Desktop 实例 |
| 参数还原 | `windows-args.js` | 解析 Windows 主进程命令行并保留原启动参数 |
| Client 入口 | `client.js` 的 `useRestartController()` / `DesktopAccountMenu` | 单次触发、状态机、弹窗、轮询和错误展示 |

`POST /dsh-desktop-restart` 要求：

- DSH `webServer` 的默认认证（`auth: 'required'`），仅已准入的本机页面可调用；
- `Content-Type: application/json`；
- 自定义请求头 `x-dsh-desktop-restart: 1`，普通跨站表单无法设置。

`GET /dsh-desktop-restart` 返回 `{ ok, pid, mainPid, canRestart, restarting, error, errorCode, startedAt }`。

## 安全与隐私

- **不改核心文件**：不修改 DSH 应用包、profile 的 `cordis.patch.yml` 或官方账号插件源码。
- **不保存凭据**：不读取、不写入账号令牌、Cookie 或环境变量快照；启动描述文件不包含环境变量、命令行秘密或用户资料。
- **本地诊断日志**：`$DSH_HOME/dsh-desktop-restart/restart.log` 与 `last-restart.json` 只写入 PID、时间、启动结果与错误；路径和 PID 属于本机诊断信息，不应提交到版本库。
- **无额外遥测**：插件自身不发送遥测。账号姓名、头像、退出登录与「意见反馈」沿用 DSH 现有账号服务和官方反馈地址；只有用户主动点击「意见反馈」时才会打开官方问卷。
- **公开展示资源不含真实截图**：仓库中的 `docs/preview.svg` 与 `icon.svg` 是纯矢量原创示意图，不含真实账号、对话、主机名或本机路径。
- **发布前自检**：`npm run audit:public` 会动态读取当前机器的用户名、主目录和工作区父目录，并扫描绝对用户路径、静态回环端口、邮箱、手机号、令牌模式、日志与位图截图；该脚本不包含任何硬编码的个人信息。

## 禁用、卸载与清理

- **禁用**：在「插件」页面关闭「重启 DeepSeek Harness」开关，或调用：
  ```json
  { "action": "set_plugin", "target": "dsh-desktop-restart", "enabled": false }
  ```
  启用期间注册的 Client slot、Host 路由、样式表、账号快照订阅与未完成的轮询会随插件卸载而清理，官方账号菜单自动恢复。
- **卸载**：在插件详情页卸载，或调用：
  ```json
  { "action": "remove_bundle", "target": "@local/dsh-desktop-restart" }
  ```
- **残留文件**：仅 `$DSH_HOME/dsh-desktop-restart/` 下的诊断日志会保留，可手动删除；不会删除会话、设置或账号数据。

## 兼容性与已知限制

- 支持 **Windows 11 + DSH Desktop `0.4.0-rc.1` / `0.4.0-rc.2`**；`engines.dsh` 声明为 `^0.4.0-rc.1`。重启流程已在 `0.4.0-rc.2` 上实测成功。
- 普通 `dsh web` 不会渲染该入口；Host 路由会以 `501 unsupported` 拒绝重启。
- 官方账号菜单所在的 `settings.launcher` 是单占位槽，且没有单独的菜单项子槽。因此插件启用期间以兼容实现接管整个账号菜单，保留「设置」「意见反馈」「登录 / 退出登录」操作；禁用或卸载后立即恢复官方实现。「设置」快捷键提示直接使用 DSH 返回的键帽片段，由 `test/client.test.mjs` 覆盖 Windows 重复加号回归、多修饰键、macOS 符号和无快捷键场景；升级 DSH 后如官方菜单或快捷键数据结构有变化，需要同步适配。
- 该实现依赖 Desktop 主进程与 Harness Host 的父子进程关系，以及 Windows 进程命令行查询。若 Desktop 以不兼容的自定义外壳启动，会拒绝退出以避免误杀其他进程。
- 重启会关闭并重新打开整个 Desktop 窗口，正在运行的会话会被中断；建议先保存重要内容。

## 项目结构

```text
dsh-desktop-restart/
├─ client.js                 # Client slot、账号菜单、确认弹窗、重启状态机
├─ index.js                  # Host 认证路由与退出协调
├─ restart-helper.mjs        # 脱离进程树的重启中继
├─ windows-args.js           # Windows 命令行参数还原
├─ cordis.patch.yml          # DSH bundle 注册
├─ locale/{zh,en}.json       # 插件管理页元数据
├─ icon.svg                  # 插件图标
├─ docs/                     # 功能预览图与本地化详情文档
├─ scripts/audit-public.mjs  # 上传前隐私与发布检查
├─ test/                     # Client 快捷键回归、单元测试、路由测试与进程链端到端测试
├─ .github/workflows/ci.yml  # Windows CI
├─ LICENSE                   # MITNC-1.0
├─ CHANGELOG.md              # 版本更新记录
├─ README.en.md              # English README
└─ package.json
```

## 更新记录

当前版本 `1.1.2` 支持 DSH Desktop `0.4.0-rc.1` 与 `0.4.0-rc.2`：更新版本要求、将 Client 的关联服务注入键迁移为当前规范的 `remote:account`，并在 `0.4.0-rc.2` 上验证认证重启流程成功。原有菜单、确认弹窗、重启状态机和进程中继行为不变。完整变更见 [CHANGELOG.md](CHANGELOG.md)，各版本的 GitHub Release 见 [Releases](https://github.com/white-elephant-li/dsh-desktop-restart/releases)。

## English

A complete English README is available at [README.en.md](README.en.md).

`dsh-desktop-restart` adds a polished **Restart** action to the DSH Desktop account popup. It uses the same compact menu language as the shipped launcher, preserves the official Settings shortcut hint (`Ctrl+,` on Windows), gives the restart row the same transparent resting surface, icon color, and hover/focus feedback as every other menu row, and opens a confirmation dialog that clearly explains running chats, tasks, and tools will be interrupted. Cancel, close, Escape, and mask clicks perform no action. Confirm starts a single-flight, authenticated Host route that launches a detached relauncher and restarts the Desktop app with its original executable arguments.

Windows DSH Desktop `0.4.0-rc.1` and `0.4.0-rc.2` are supported. Because the account launcher is a single-occupant slot, the plugin supplies a compatible account menu while enabled; disabling or removing it restores the shipped menu automatically. Version `1.1.2` supports both DSH versions, migrates the Client's associated service injection key to `remote:account`, and has verified the authenticated restart flow on `0.4.0-rc.2`; the account menu, confirmation dialog, restart state machine, and process helper behavior are unchanged. Logs contain only local PIDs, timestamps, and startup results and are stored under `$DSH_HOME/dsh-desktop-restart/`.

Run `npm run check`, `npm test`, and `npm run audit:public` before publishing; the test suite includes a regression check for the Settings shortcut hint. See [CHANGELOG.md](CHANGELOG.md) for changes and [LICENSE](LICENSE) for license terms.

## 许可

本项目以 [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE) 发布。
