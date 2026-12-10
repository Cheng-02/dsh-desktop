<h1 align="center">DSH Desktop</h1>

<p align="center"><sub>个人构建版 · 基于 <a href="https://github.com/anywhere-labs/dsh-desktop">anywhere-labs/dsh-desktop</a> · 与深度求索及其上游团队无隶属、合作或背书关系</sub></p>

## 这是什么

一个自用的 DSH Desktop 构建：把社区版的预发布通道统一为正式版身份，内核固定到 DeepSeek Harness 的**预发布版**。官方一发 pre 就自己重新打包，不等社区作者发布。

| 项 | 值 |
| --- | --- |
| 壳的基线 | anywhere-labs/dsh-desktop `v2.0.24-beta.4` |
| 内核版本 | `0.2.3-alpha.4`（记录在 `upstream.json`） |
| 产品名 / appId | `DSH Desktop` / `ai.deepseek.dsh.desktop` |
| 数据目录 | `~/.dsh` |
| 自动更新 | 关闭，手动换包 |

## 跟随官方预发布版

1. 查看 npm 上 `alpha` tag 的版本：
   `npm view @deepseek-ai/dsh@alpha version`
2. 修改 `upstream.json` 中 `channels.stable` 的 `sourceVersion` 与 `commit`。
3. 同步运行时并打包：

   ```bash
   node scripts/sync-vendored-runtime.mjs --write --channel stable
   yarn install && yarn build && node scripts/package.ts win
   ```

4. 覆盖安装新生成的 Setup.exe，并保留上一个可用安装包作为回退。

构建前置：Node `^24.22.3`、corepack 提供的 yarn 4.18、上游子模块（`git submodule update --init --recursive`）。

## 跟随社区版的新功能

```bash
git fetch upstream
git merge upstream/master
```

冲突集中在 `dsh-plugin-desktop/`：本仓库已把该目录改名为 `dsh-plugin-desktop`，合并时保留新功能、目录名按本仓库。

## 文档

普通用户从[用户指南](docs/user-guide.md)开始即可；开发者文档只在需要扩展或维护时才需要阅读。

### 用户文档

| 目标 | 入口 |
| --- | --- |
| 安装和日常使用 | [用户指南](docs/user-guide.md) |
| 快速确认平台、环境和使用边界 | [常见问题](docs/faq.md) |
| 了解数据处理与隐私选择 | [隐私政策](PRIVACY.zh.md) |
| 了解项目为什么存在 | [为什么做 DSH Desktop](docs/why-desktop.md) |
| 查看全部文档与 README 分工 | [文档索引](docs/README.md) |

### 开发

    corepack yarn install
    corepack yarn build
    node scripts/package.ts win

前置：Node >= 24.22、yarn 4.18（走 corepack）、submodule 已初始化（`git submodule update --init --recursive`）；Windows 打包还需要 MSVC（原生纹理插件）与 .NET 10 SDK（Computer Use 辅助程序）。

只发一个产品：`dsh-plugin-desktop`。

## License

本项目遵循 [MIT License](LICENSE)，版权归原作者所有。

> “DeepSeek Harness”是深度求索公司的注册商标。本文仅为准确说明兼容性、技术来源及与上游软件的关系而使用该名称。

