> **本仓库的维护规矩（优先级高于下文；下文是上游原文，部分已过时）**
>
> 这是 `anywhere-labs/dsh-desktop` 的个人分支：壳取自上游提交 `a880319`，并统一为 stable 身份；内核跟官方 DeepSeek Harness 的预发布版。

## 仓库现状

- 只有一个产品：`dsh-plugin-desktop`（由上游预发布包改名而来）。身份固定为：产品名 `DSH Desktop`、appId `ai.deepseek.dsh.desktop`、数据目录 `~/.dsh`、更新通道 `stable`。
- `upstream.json` 只有 `stable` 一条通道，`package` 指向 `dsh-plugin-desktop`。
- **版本号 = 官方 harness 版本**：`dsh-plugin-desktop/package.json` 的 `version` 必须等于 `upstream.json` 的 `sourceVersion`；每次同步官方 pre 时一起改，不用自己的版本序列。
- workspaces 只有 `dsh-plugin-desktop` 和 `dsh-community-market`；`dsh-desktop-next`、`dsh-community-fabric` 已删除。
- `origin` = 用户自己的 GitHub 仓库；`upstream` = `anywhere-labs/dsh-desktop`，只在用户要求同步作者功能时使用。

## 任务一：同步官方 pre（日常，用户说“同步官方最新 pre”）

1. `cd deepseek-harness && git fetch origin && git checkout <官方提交或 tag>`
2. `cd .. && corepack yarn upstream:prepare-runtime`（从官方源码编译，不用作者 vendor 的缓存）
3. 改 `upstream.json` 里 `channels.stable` 的 `sourceVersion` / `commit` / `runtimeSource`
4. `node scripts/sync-vendored-runtime.mjs --write --channel stable`
5. `corepack yarn build && node scripts/package.ts win`
6. 启动验证；提醒用户保留上一个可用安装包

## 任务二：同步父仓库的新功能（用户说“同步父仓库最新功能”）

1. `git fetch upstream`
2. 对比 `upstream/master` 中 `dsh-plugin-desktop/` 相对上次同步的改动
3. 把改动搬进 `dsh-plugin-desktop/`：路径按本仓库改名后的，productName / appId / 数据目录 / 更新通道保持本仓库的值
4. 冲突原则：**功能照收，身份按本仓库**
5. `corepack yarn build` 验证；不要因此把 next / community-fabric 的 workspace 带回来

## 禁止事项

- 不要把 `dsh-plugin-desktop` 目录或 workspace 加回来（除非用户明确要求）
- 不要跑 `yarn market:prepare` 去改 dshmarket 版本
- 不要改 appId / productName / 数据目录 / 更新通道
- 不要提交 `node_modules`、`dist`、`_*.log`

## 环境

- Node `>= 24.22.3`；yarn 4.18 用 `corepack yarn`（`corepack enable` 可能因权限失败，不影响使用）
- 代理 `http://127.0.0.1:7897` 用于 GitHub 与 npm
- Windows 构建需要 submodule 已初始化 + MSVC（原生纹理插件）

---
