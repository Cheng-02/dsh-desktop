<h1 align="center">DSH Desktop</h1>

<p align="center"><sub>个人构建版 · 基于 <a href="https://github.com/anywhere-labs/dsh-desktop">anywhere-labs/dsh-desktop</a> · 与深度求索及其上游团队无隶属、合作或背书关系</sub></p>

## 这是什么

一个自用的 DSH Desktop 构建：把社区版的 beta 通道**转正**为正式版身份，内核固定到 DeepSeek Harness 的**预发布版**。官方一发 pre 就自己重新打包，不等社区作者发布。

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

冲突集中在 `dsh-plugin-desktop-beta/`：本仓库已把该目录改名为 `dsh-plugin-desktop`，合并时保留新功能、目录名按本仓库。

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

### 开发者与维护者文档

| 目标 | 入口 |
| --- | --- |
| 阅读插件生态倡议书 | [插件生态倡议书](docs/plugin-ecosystem.md) |
| 编写普通或 Desktop 插件 | [插件开发](docs/plugin-development.md) |
| 参与统一插件 contract 讨论 | [DSH Community Fabric Draft](dsh-community-fabric/README.zh.md) |
| 了解统一插件框架为什么这样设计 | [成熟框架与真实插件调研](dsh-community-fabric/docs/research/mature-plugin-frameworks.zh.md) |
| 查看插件市场的产品与安全设计 | [DSH Community Market](dsh-community-market/README.zh.md) |
| 了解桌面插件可以使用的能力 | [桌面插件接口说明](dsh-plugin-desktop/docs/plugin-services.zh.md) |
| 了解桌面应用如何工作 | [架构说明](docs/architecture.md) |
| 查阅包级构建与发布细节 | [`dsh-plugin-desktop/README.md`](dsh-plugin-desktop/README.md) |

## 主要功能

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>Desktop</h3>
      <p>把上游 DeepSeek Harness 的本地 Web UI 带到原生桌面。应用自动启动和管理本地 Harness 服务，集成系统托盘与桌面窗口，无需安装 Node.js 或执行命令。</p>
    </td>
    <td width="50%" valign="top">
      <h3><a href="https://www.agents-anywhere.com">手机远程控制</a> <img src="https://img.shields.io/badge/%E5%B7%B2%E5%86%85%E7%BD%AE-2EA44F?style=flat-square" alt="已内置"></h3>
      <p>通过 iOS 和 Android 远程连接 Desktop，在手机上发起任务、查看 Agent 进度，并在需要时继续跟进。已在2.0.9及以上版本中内置</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3><a href="dsh-community-market/README.zh.md">插件市场</a> <img src="https://img.shields.io/badge/%E5%B7%B2%E5%86%85%E7%BD%AE-2EA44F?style=flat-square" alt="已内置"></h3>
      <p>DSH Community Market 已完成并内置，提供插件发现、详情、安装与管理。市场以开放方式连接各种插件数据源：任何人都可以提供、接入和使用符合公开 Schema 的来源，已有 API 也可以通过受审 adapter 加入合作数据源。</p>
    </td>
    <td width="50%" valign="top">
      <h3>共建插件生态</h3>
      <p>DSH 的插件生态由社区共同建设。上游插件、DSH Desktop 插件和其他社区插件遵循统一的约定，可以通过相同的组合机制共同工作；欢迎加入共建，详见 <a href="docs/plugin-ecosystem.md">DSH 插件生态倡议书</a>。</p>
    </td>
  </tr>
</table>

### 首次设置、浏览器与局域网访问

每个尚未初始化的 profile 正常首次启动时，会先显示由 Desktop 自己提供的原生 Setup Wizard。它可以设置窗口模式与系统材质、插件市场、通知、是否用系统默认浏览器自动打开，以及 Web 访问范围；也可以直接跳过。向导完成或跳过以前，Host 和主 DSH 窗口都不会启动。完成或跳过状态按 profile 分别记录；显式恢复启动仍优先进入恢复助手。

Web 服务默认仅监听本机回环地址。开启“用浏览器打开”后，Desktop 会在 Web 服务实际就绪时交给系统默认浏览器打开；这个选项不会改变网络暴露范围。“桌面设置”会在选项下显示实际的本机 URL。局域网访问是一个独立的可选设置，开启后还会显示当前可用的局域网 URL。

> **危险：** 向局域网开放不提供鉴权；所有与你处于同一局域网的人都能直接打开 DSH 并操作你的电脑。请只在完全信任的网络中谨慎开启。

自动更新的固定版本检查请求会在 `X-DSH-Desktop-Version` header 中携带当前安装版本，在 `X-DSH-Desktop-Channel` 中携带 `stable` 或 `beta`；macOS 和 Windows 版还会在 `X-DSH-Desktop-Installation-Id` header 中携带一个由本机生成并持久保存的随机 UUID，它不是从硬件信息推导出的标识，Linux 版不发送这个 header。安装包下载会携带通道和 `X-DSH-Desktop-Target-Version`，但下载请求及其重定向不会携带安装标识或当前版本。

## 插件生态

插件是给 DSH 添加能力的扩展包——模型、工具、界面、工作流都可以做成插件，像搭积木一样自由组合。

DSH Desktop 没有修改上游源码，也不是一个固定写死的外壳。固定版本的上游 DeepSeek Harness 原样运行；桌面壳本身——窗口、托盘、终端、更新、工作配置——作为 DSH 插件接入，并通过 DeepSeek Harness 提供的插件机制与上游能力组合进同一个运行时。从核心 agent 到桌面外壳，整个产品遵守同一条"一切皆插件"的规则：与所固定上游版本兼容的插件可以使用，桌面能力也按插件的方式组合、替换和演进。

我们希望插件生态像手机应用一样：每个插件按同一套规则开发，装在一起也能一起工作、互不干扰。

### 给开发者

与许多其他项目不同，这个项目本身就是一个 DSH [插件](docs/plugin-development.md)：桌面壳与第三方插件使用相同的插件组合机制。Desktop 的插件能力已经可以使用。我们提供了 Desktop 服务，让插件开发者能够把插件与桌面能力集成起来：例如查看和切换工作配置，或在当前配置中安装、更新和移除插件。完整用法见[桌面插件接口说明](dsh-plugin-desktop/docs/plugin-services.zh.md)。为什么选择这样的边界、哪些能力不会暴露给第三方插件，见[为什么做 DSH Desktop](docs/why-desktop.md)和[插件开发指南](docs/plugin-development.md)。

## 与 DeepSeek Harness 的关系

本仓库是 [anywhere-labs/dsh-desktop](https://github.com/anywhere-labs/dsh-desktop) 的个人 fork，壳层代码来自该项目（MIT），内核来自 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)。

上游提供智能体、工具、会话、Web UI 和插件系统；本仓库只做三件事：把 beta 身份转正、把内核钉到官方预发布版、自己打包分发。

## 致谢

感谢 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)、[Cordis](https://github.com/cordiverse/cordis) 和 [anywhere-labs/dsh-desktop](https://github.com/anywhere-labs/dsh-desktop)。没有这些开源项目，就没有这个构建。

<a id="run-from-source"></a>

## 开发

稳定版与 Beta 桌面包分别位于 `dsh-plugin-desktop/` 和 `dsh-plugin-desktop-beta/`。外层仓库使用 Yarn，固定的 `deepseek-harness/` 子模块继续使用自己的 pnpm workspace。从仓库根目录执行：

```sh
git submodule update --init --recursive
corepack yarn install --immutable
corepack yarn dev
```

日常本地迭代不想每次等待刷新 `dshmarket` 和 Agents Anywhere 时，可使用 `corepack yarn fast:dev`（Beta 用 `fast:dev:beta`，Next 用 `fast:dev:next`，稳定版用 `fast:dev:stable`）与 `corepack yarn fast:build`。headless 检查使用 `corepack yarn check`；完整的构建、测试和发布边界见[架构说明](docs/architecture.md)和包级 [`README`](dsh-plugin-desktop/README.md)。如何参与贡献见 [CONTRIBUTING.md](CONTRIBUTING.md)。

### 本地开发与原生工具链（Windows / macOS）

Beta 与 Next 会在构建时从固定版本的上游 checkout 编译 3 个 Node-API 8 共享纹理模块（`shared-texture-hop`、`shared-texture-ingress`、`frame-forwarding`），用于桌面端原生 Office 只读预览（产物缓存在各工作区的 `.desktop-build/textures-cache/`）。

- **Windows 完整构建 / 检查 / 打包**：`corepack yarn build`、`corepack yarn check` 以及 Windows 安装包构建（`corepack yarn dist:win*`）要求安装 **Visual Studio 2022 Build Tools**（或 Visual Studio）及 **“使用 C++ 的桌面开发”** 工作负载（包含 `Microsoft.VisualStudio.Workload.VCTools`、对应架构的 VC 工具组件 `Microsoft.VisualStudio.Component.VC.Tools.x86.x64` 或 `Microsoft.VisualStudio.Component.VC.Tools.ARM64`，以及 Windows 10/11 SDK）。打包 Windows 安装包与绿色版还要求安装 **.NET 10 SDK**，用于发布官方 Windows Computer Use 的 helper。
- **macOS**：完整构建使用 Xcode Command Line Tools 的 `clang++`。
- **Windows / macOS 本地 `dev` 启动**：`corepack yarn dev`（以及 `dev:beta`、`dev:next`、`fast:dev*`）会在本机已安装 C++ 工具链时自动编译并缓存上述共享纹理模块；如果缺少 MSVC 或 Xcode Command Line Tools，则输出提示警告并继续启动（Office 预览自动回退到现有的 PDF/表格预览）。Windows 上缺少 .NET 10 SDK 时也会在 `dev` 中跳过官方 Computer Use helper 继续启动。稳定版（`dsh-plugin-desktop` / `dev:stable`）不编译共享纹理模块。

### macOS 麦克风权限

Stable、Beta、Next 的主应用和 Electron Helper 签名直接使用固定上游 checkout 中的
`deepseek-harness/apps/desktop/scripts/macos-entitlements.plist`。更新子模块版本后，打包会自动使用对应的权限文件，无需维护本地副本；打包前须初始化子模块。各版本的 macOS 配置保留产品自己的麦克风用途说明。

语音输入沿用上游录音流程触发系统授权，语音插件旁不再提供额外权限按钮，Stable/Beta 也不再安装麦克风权限请求桥接或拦截器。

## License

本项目遵循 [MIT License](LICENSE)，版权归原作者所有。

> “DeepSeek Harness”是深度求索公司的注册商标。本文仅为准确说明兼容性、技术来源及与上游软件的关系而使用该名称。

