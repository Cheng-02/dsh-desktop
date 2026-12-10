> **本仓库的维护规矩（优先级高于下文；下文是上游原文，部分已过时）**
>
> 这是 `anywhere-labs/dsh-desktop` 的个人分支：壳取自 tag `v2.0.24-beta.4`，并把 beta 转正为 stable 身份；内核跟官方 DeepSeek Harness 的预发布版。

## 仓库现状

- 只有一个产品：`dsh-plugin-desktop`（原 beta 包改名而来）。身份固定为：产品名 `DSH Desktop`、appId `ai.deepseek.dsh.desktop`、数据目录 `~/.dsh`、更新通道 `stable`。
- `upstream.json` 只有 `stable` 一条通道，`package` 指向 `dsh-plugin-desktop`。
- workspaces 只有 `dsh-plugin-desktop` 和 `dsh-community-market`；`dsh-desktop-next`、`dsh-community-fabric` 已删除。
- `origin` = 用户自己的 GitHub 仓库；`upstream` = `anywhere-labs/dsh-desktop`，只在用户要求同步作者功能时使用。

## 任务一：同步官方 pre（日常，用户说“同步官方最新 pre”）

1. `cd deepseek-harness && git fetch origin && git checkout <官方提交或 tag>`
2. `cd .. && corepack yarn upstream:prepare-runtime`（从官方源码编译，不用作者 vendor 的缓存）
3. 改 `upstream.json` 里 `channels.stable` 的 `sourceVersion` / `commit` / `runtimeSource`
4. `node scripts/sync-vendored-runtime.mjs --write --channel stable`
5. `corepack yarn build && node scripts/package.ts win`
6. 启动验证；提醒用户保留上一个可用安装包

## 任务二：同步父仓库的 beta 新功能（用户说“同步最新的 beta 内容”）

1. `git fetch upstream`
2. 对比 `upstream/master` 中 `dsh-plugin-desktop-beta/` 相对上次同步的改动
3. 把改动搬进 `dsh-plugin-desktop/`：路径按本仓库改名后的，productName / appId / 数据目录 / 更新通道保持本仓库的值
4. 冲突原则：**功能照收，身份按本仓库**
5. `corepack yarn build` 验证；不要因此把 next / community-fabric 的 workspace 带回来

## 禁止事项

- 不要把 `dsh-plugin-desktop-beta` 目录或 workspace 加回来（除非用户明确要求）
- 不要跑 `yarn market:prepare` 去改 dshmarket 版本
- 不要改 appId / productName / 数据目录 / 更新通道
- 不要提交 `node_modules`、`dist`、`_*.log`

## 环境

- Node `>= 24.22.3`；yarn 4.18 用 `corepack yarn`（`corepack enable` 可能因权限失败，不影响使用）
- 代理 `http://127.0.0.1:7897` 用于 GitHub 与 npm
- Windows 构建需要 submodule 已初始化 + MSVC（原生纹理插件）

---

# 上游原文（部分已过时）

# DSH Desktop repository rules

This repository owns the desktop product around an unmodified DeepSeek Harness checkout.

## Prerequisites and setup

- Use Node.js `^24.22.3` and the root Yarn `4.18.0` release through Corepack.
- Initialize the pinned upstream checkout with `git submodule update --init --recursive`.
- Install root dependencies with `corepack yarn install --immutable`.
- On Windows, Beta and Next compile three Node-API 8 shared-texture addons (`shared-texture-hop`, `shared-texture-ingress`, `frame-forwarding`) from the pinned upstream checkout via `scripts/build-desktop-textures.mjs`:
  - Full builds (`corepack yarn build`, `corepack yarn fast:build`, `corepack yarn check`, `check:next`, `check:beta`) and Windows packaging (`dist:win*`) require Visual Studio Build Tools with the **"Desktop development with C++"** workload (`Microsoft.VisualStudio.Workload.VCTools`, `Microsoft.VisualStudio.Component.VC.Tools.x86.x64` for x64 or `Microsoft.VisualStudio.Component.VC.Tools.ARM64` for arm64, and a Windows 10/11 SDK). Windows packaging also requires the **.NET 10 SDK** on `PATH` for the official Windows Computer Use helper.
  - Local `dev` / `fast:dev*` launches run workspace `build:dev` (`scripts/build-desktop-textures.mjs --optional`): when MSVC (or Xcode Command Line Tools on macOS) is absent, `dev` logs a clear warning and continues using PDF/spreadsheet preview fallbacks. `scripts/prepare-payload.ts` always calls `buildDesktopTextures(..., { optional: false })` so packaging remains strictly gated regardless of environment variables.

## Build, run, and verify

- Start the desktop development workflow with `corepack yarn dev` (launches Next; `corepack yarn dev:next` is an alias, `corepack yarn dev:beta` launches Beta, and `corepack yarn dev:stable` launches Stable). For faster local iteration without refreshing `dshmarket` and Agents Anywhere, use `corepack yarn fast:dev` / `fast:dev:beta` / `fast:dev:next` / `fast:dev:stable`.
- Build the desktop packages with `corepack yarn build` (or `corepack yarn fast:build` to skip `market:prepare` and reuse cached unchanged workspaces/native addons).
- Root build, dev/start, and packaging commands refresh `dshmarket` from npm `latest` for Stable, Beta, and Next via `corepack yarn market:prepare`. Commit its exact dependency versions, Desktop compatibility patch, and lockfile together. `corepack yarn market:check` verifies freshness without writes; offline lookups or incompatible patches fail rather than silently retaining an old market. Installed apps do not hot-update executable plugins on launch.
- Before each release, run `corepack yarn aa:prepare-release` to build the latest official Agents Anywhere `main` for both Desktop channels. Commit the resulting artifact, provenance, manifests, and lockfile before packaging. Signed macOS releases and root Windows distribution commands verify freshness and installed versions; `DSH_AA_SOURCE_REF=pinned` is no longer supported.
- Run unit tests with `corepack yarn test`.
- Run type checking with `corepack yarn typecheck`.
- Run the complete headless gate with `corepack yarn check`.
- `corepack yarn dev` (or `corepack yarn dev:next`) explicitly launches the experimental Next app; `corepack yarn check:next` validates it without a graphical application. Next uses the official published Web frontend and the recorded upstream Desktop presentation, with product capabilities composed as a separate bundle.
- Develop and validate Desktop feature changes in `dsh-plugin-desktop-beta/` first, then synchronize shared changes into `dsh-plugin-desktop/` while preserving declared variant differences. Before committing or pushing shared Desktop changes, run `corepack yarn check:desktop-variants` and validate both affected packages; neither package automatically inherits the other's source edits.
- Next and Beta may follow different upstream releases: the `next` and `beta` channels in `upstream.json`. `scripts/verify-desktop-variants.mjs` lets each variant keep its own product version (the `package.json` `version` and the version pin in `tests/package.spec.ts`) whichever releases they follow, so Beta can release on its own. While the two upstream versions differ, it also treats the runtime version as a declared pair, lets each variant keep its own upstream-family pins (`@deepseek-ai/dsh*`, Cordis, Schemastery, Cosmokit) and upstream-family `dsh.optionalBundles` entries in `package.json` and its own `src/upstream-family.ts`, `src/upstream-family-labels.ts`, `src/upstream-family-preload.ts`, `src/client/upstream-family.ts`, `scripts/upstream-family.ts` and `tests/upstream-family.ts`, lets files below `src/upstream-family/`, `scripts/upstream-family/` and `tests/upstream-family/` exist in one variant only, and keeps lines between `// next-lead:start` and `// next-lead:end` in Next only. Keep every other upstream API difference behind those files or regions. A feature that needs the newer release keeps its modules, scripts and specs below those directories; the other variant's upstream-family files export the same names as `undefined`, and the shared code skips the feature. Once both follow the same release they must mirror again, apart from their product versions.
- Run upstream operations through the root scripts, such as `corepack yarn upstream:build`.

- `deepseek-harness/` is a pinned upstream Git submodule. Never edit files inside it from a desktop feature branch.
- `dsh-plugin-desktop/` owns the Cordis Host and Client faces, Electron bootstrap, packaging, and release tests.
- `dsh-desktop-next/` owns the separate experimental Desktop shell, Profiles and recovery, and adapters for the existing AA bridge and Community Market. Next-only changes do not belong in the Stable/Beta variant mirror. Keep its upstream reference and published runtime versions aligned; do not fork the official main frontend.
- `dsh-community-fabric/` owns the community interoperability RFC. Until schemas and a reviewed reference adapter exist, it remains a private documentation scaffold and must not declare loadable DSH or package entry points.
- `dsh-community-market/` owns the community-market shell. Until its runtime is implemented, it remains a private documentation scaffold and must not declare loadable DSH or package entry points.
- The outer repository and all owned packages use the root Yarn release with `nodeLinker: node-modules`.
- The upstream submodule keeps its own pnpm workspace. Run upstream commands through the root `upstream:*` scripts, whose Yarn portable-shell commands enter the submodule before invoking Corepack.
- Compatibility mode must run the upstream default client without overrides. Advanced presentation belongs to desktop-owned client plugins and may replace documented slots or services through profile composition.
- Keep graphical application launch explicit. Builds, typechecks, unit tests, and Loader smokes must remain headless-safe.
- Commit before major changes of direction and keep the submodule pin update separate from desktop behavior changes.
- Keep the repository topology and package-manager split consistent with the [owning Agent Note](.agents/notes/implemented/process/2026-08-15-pinned-upstream-and-isolated-yarn-workspace.md).

## 已知坑（2026-12-10 实测）

- **beta 包不是完整产品**：它有 318 个文件不带实现，直接引用 `../../dsh-plugin-desktop/...`（stable 包）。把 beta 改名顶替 stable 后，必须从 tag `a880319` 把 stable 的缺失文件补回同一目录，否则大批 `Module not found`。
- **`src/system-proxy.ts` 同名不同职**：beta 版是宿主侧探测，stable 版是主进程 PAC 解析。合并后变成 self-import（`buildDesktopProxyOverlay is not exported`）。已把 stable 版拆成 `src/system-proxy-shared.ts`，beta 版只改引用路径。
- 以后同步作者的 beta 内容时，先做一次“跨包引用检查”，再构建；不要直接 `git merge` 后编译。
