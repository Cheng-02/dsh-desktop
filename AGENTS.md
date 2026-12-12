# 本仓库规矩

这是一个**自研**的 DeepSeek Harness 桌面壳。不是任何上游壳的 fork，不含上游壳代码。

## 必须遵守

- 内核细节只允许出现在 `src/caps.ts`。其他文件不得写死内核版本号、包名、目录布局。升级内核 = 改 `caps.ts` 的 `KERNEL_VERSION` + 换 `vendor/dsh-runtime/<版本>/`。
- 壳只做：起 CLI → 解析 `dsh web: <url>` → 装窗口 → 兜底（超时/崩溃/错误页）。不要往壳里塞 AI 功能。
- 用 `web` profile。不要尝试 `desktop` profile（CLI 拒绝）。
- 不做自动更新、不做多通道、不打补丁。
- 身份固定：`DSH Shell` / `com.banpingcu.dshshell` / 数据目录 `~/.dshshell`。

## 开发与验证

```bash
npm install
node scripts/prepare-runtime.mjs
npm run build && npm run start
```

- 手动杀 Host 进程：看门狗应在 3 次内自动重拉，超过就显示错误页。
- 托盘「重启服务」应能原地重启 Host。
- 改坏 `caps.ts` 的路径应出现错误页，不得白屏。

## 打包

`npm run package` → `release/`。CI 只做 Windows 构建并上传 artifact，不发 Release。

## 禁止

- 不要把上游壳的补丁、`upstream.json`、双通道结构带回来。
- 不要提交 `node_modules`、`dist`、`release`、`resources/runtime`。
