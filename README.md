# DSH Shell

一个自用的 DeepSeek Harness 桌面壳：**薄壳 + 内核 CLI + 本地 Web UI**。

```
┌ DSH Shell (Electron) ────────────────────────┐
│ 主进程：单实例 / 托盘 / 向导 / 错误页         │
│   └─ spawn: resources/runtime/bin/node.exe   │
│        └─ @deepseek-ai/dsh --profile web     │
│             └─ 本地 HTTP + Web UI            │
└──────────────────────────────────────────────┘
```

壳不实现任何 AI 功能，也不修改内核。它只做四件事：起进程、拿 URL、装窗口、兜底。

## 目录

```
src/
  caps.ts        ★ 唯一知道内核长什么样的文件（版本、CLI 路径、profile 名）
  main.ts        单实例、托盘、生命周期、IPC
  host/spawn.ts  启动 CLI、解析 URL、日志
  windows.ts     主窗口 / 向导 / 错误页
  settings.ts    shell-settings.json 读写
  preload.ts     本地页面的桥
pages/           向导页与错误页（本地 HTML）
scripts/         prepare-runtime.mjs：把内核装进 resources/runtime
vendor/          内核 tarball（来自官方 deepseek-harness 构建）
deepseek-harness 官方源码子模块（编译新内核时用，运行不需要）
```

## 开发

```bash
npm install
node scripts/prepare-runtime.mjs   # 首次：把内核装进 resources/runtime
npm run dev
```

要求：Node ≥ 24.22、GitHub/npm 可达（国内可用代理 `HTTPS_PROXY=http://127.0.0.1:7897`）。

## 打包

```bash
npm run package
```

产物在 `release/`，NSIS 安装包。安装包内置运行时，用户机器不用装 Node。

## 升级内核

1. 切 `deepseek-harness` 到官方 tag，编译出 tarball，放进 `vendor/dsh-runtime/<版本>/`
2. 改 `src/caps.ts` 的 `KERNEL_VERSION`
3. `node scripts/prepare-runtime.mjs && npm run package`

**除了 `caps.ts`，其他代码都不该出现内核版本号或内核包路径。**

## 已知取舍

- 用 `web` profile，不是官方私有 `desktop` profile。内核自带的终端、插件页、agent preset 都在；少的是桌面专属桥接（原生文件对话框、拖拽、系统快捷键、共享纹理、更新 UI）。
- 不打补丁：行为与上游一致。上游修了再用，不自己改。
