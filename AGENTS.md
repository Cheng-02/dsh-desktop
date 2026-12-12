# DSH Desktop 维护手册（本仓库专用）

这是 `anywhere-labs/dsh-desktop` 的个人分支。**壳来自社区项目，内核来自官方 DeepSeek Harness**，两条更新线互不相干。

## 仓库形态

- 唯一产品：`dsh-plugin-desktop`。身份固定：产品名 `DSH Desktop`、appId `ai.deepseek.dsh.desktop`、数据目录 `~/.dsh`、更新通道 `stable`。
- **版本号 = harness 版本**：`dsh-plugin-desktop/package.json` 的 `version` 必须等于 `upstream.json` 的 `sourceVersion`。
- `upstream.json` 只有 `stable` 一条通道，`package` 指向 `dsh-plugin-desktop`。
- workspaces 只有 `dsh-plugin-desktop` 和 `dsh-community-market`。
- `origin` = `Cheng-02/dsh-desktop`；`upstream` = `anywhere-labs/dsh-desktop`。
- `deepseek-harness/` 是官方源码子模块（决定内核）；`vendor/dsh-runtime/<版本>/` 是从官方源码编出来的 tarball；`patches/<包>@<版本>.patch` 是按内核版本打的补丁。

## 流程 A：升级官方内核（日常，用户说「同步官方最新 pre」）

1. 查版本：`npm view @deepseek-ai/dsh dist-tags`，看 `alpha`；官方 tag 形如 `dsh-v0.3.0-alpha.1`。
2. 切源码：
   `cd deepseek-harness && git fetch --tags origin && git checkout dsh-v<版本>`
3. 改 `upstream.json` 的 `channels.stable`：`commit`（`git rev-parse HEAD`）、`sourceVersion`、`runtimePackageVersion`、`runtimeSource`（`vendor/dsh-runtime/<版本>/manifest.json`）。
4. 编译官方：`corepack yarn upstream:prepare-runtime`，产物在 `deepseek-harness/dist/npm`。
5. 同步 vendor：`node scripts/sync-vendored-runtime.mjs --write --channel stable`
   - 若报「no channel uses vendor/xxx、patches/*@<旧版本>.patch」：删除旧版本 vendor 目录与旧版本补丁，再重跑。
6. 上游若移除/改名了包，同步会报 `references absent runtime package <包名>`：从 `dsh-plugin-desktop/package.json` 删掉该依赖（及其 `dsh.optionalBundles` 条目）和对应源码引用后重跑。
7. 改 `dsh-plugin-desktop/package.json` 的 `version` 为新版本。
8. `corepack yarn install && corepack yarn build`，报错逐个修（见「已知坑」）。
9. 提交 → 推送 → `git tag v<版本> && git push origin v<版本>`（tag 触发云端出包并发 Release）。

## 流程 B：跟作者壳的更新（用户说「同步父仓库最新功能」）

1. `git fetch --depth=1 upstream master`
2. `git diff --stat <上次基准> FETCH_HEAD -- dsh-plugin-desktop-beta` 看规模。
3. 把 A/M 文件按去前缀后的路径写入 `dsh-plugin-desktop/`，D 文件删除。
4. 文本改名（只改这些文件）：`dsh-plugin-desktop-beta`→`dsh-plugin-desktop`、`DSH Desktop Beta`→`DSH Desktop`、`dsh-desktop-beta`→`dsh-desktop`、`DSH-Desktop-Beta-`→`DSH-Desktop-`、`.dsh-beta`→`.dsh`。
5. 上游 `package.json` 会覆盖身份：重新设回 name / version / description / desktopName / `build.appId` / `build.productName` / `repository.directory`，`icons:export|check` 用 `--channel stable`。
6. 依赖里出现新的 `file:vendor/...` 或删掉旧 tarball 时，同步 `vendor/` 与根 `package.json` 的 `resolutions`，再 install。
7. `corepack yarn build` 验证；不要引入 next / community-fabric 的 workspace。

## 发布

- **打 tag 发版**：`git tag v<版本>` → push → workflow `build` 出 Windows 安装包并发 Release。
- **只出 artifact 不发版**：Actions 里手动 `Run workflow`。
- Release 资产名：`DSH-Desktop-<版本>-x64-Setup.exe`（无 Beta 字样）。
- Windows 需要 .NET 10 SDK（Computer Use 辅助程序）；macOS job 目前会失败，见「已知坑」。

## 已知坑

- **0.3.0 的 preset 位置变了**：`dsh-agent-preset` 嵌在 `dsh/node_modules` 下，`src/host/agent-preset.ts` 已改成按实际路径映射到 asar 解包副本，不要再写死顶层路径。
- **macOS CI 失败**：上游 `dsh-cua-macos` 的 Swift 代码过不了 Xcode 16 的 Swift 6 检查，且 Intel runner 没有 Xcode 15。要修得在 CI 里给上游 Swift 打补丁。
- **补丁现状**：0.2.3 的 36 个版本补丁已删；0.3.0 目前裸跑（无版本补丁）。作者发布 0.3 的补丁后，把 `patches/<包>@<版本>.patch` 加回来再 sync。
- **`~/.dsh` 与官方 DSH Desktop 冲突**：官方版会把 profile 指向它自己的 app.asar，导致 preset 解析失败。用户已选择卸载官方版独占该目录，不要再把官方版装回来。
- **代理不稳**：GitHub 推送/拉取用 `-c http.version=HTTP/1.1 -c http.postBuffer=0`，失败就重试；443 直连不通，代理 `http://127.0.0.1:7897`。
- **构建环境**：Node `>= 24.22.3`；yarn 4.18 用 `corepack yarn`（`corepack enable` 可能因权限失败，不影响）；Windows 打包需要 MSVC 与 submodule 已初始化。

## 禁止事项

- 不要加回 `dsh-plugin-desktop-beta` 目录/workspace，也不要让 Beta 字样进入产品名、安装包名、数据目录。
- 不要跑 `yarn market:prepare` 改 dshmarket 版本。
- 不要改 appId / productName / 数据目录 / 更新通道。
- 不要提交 `node_modules`、`dist`、`*.log`。
