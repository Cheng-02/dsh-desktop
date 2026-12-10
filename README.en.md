<h1 align="center">DSH Desktop</h1>

<p align="center"><sub>Personal build · based on <a href="https://github.com/anywhere-labs/dsh-desktop">anywhere-labs/dsh-desktop</a> · not affiliated with, endorsed by, or sponsored by DeepSeek or the upstream team</sub></p>

## What this is

A personal DSH Desktop build: the community edition's beta channel has been **promoted** to the stable identity, and the runtime is pinned to DeepSeek Harness **pre-releases**. When upstream publishes a new pre, this build is repackaged immediately instead of waiting for the community maintainer.

| Item | Value |
| --- | --- |
| Shell baseline | anywhere-labs/dsh-desktop `v2.0.24-beta.4` |
| Runtime version | `0.2.3-alpha.4` (recorded in `upstream.json`) |
| Product name / appId | `DSH Desktop` / `ai.deepseek.dsh.desktop` |
| Data directory | `~/.dsh` |
| Auto-update | Disabled; install new builds manually |

## Tracking upstream pre-releases

1. Check the `alpha` dist-tag on npm:
   `npm view @deepseek-ai/dsh@alpha version`
2. Update `sourceVersion` and `commit` under `channels.stable` in `upstream.json`.
3. Re-vendor the runtime and package:

   ```bash
   node scripts/sync-vendored-runtime.mjs --write --channel stable
   yarn install && yarn build && node scripts/package.ts win
   ```

4. Install the new Setup.exe over the previous version, and keep the last working installer as a fallback.

Prerequisites: Node `^24.22.3`, yarn 4.18 via corepack, and the upstream submodule (`git submodule update --init --recursive`).

## Pulling in community features

```bash
git fetch upstream
git merge upstream/master
```

Conflicts concentrate in `dsh-plugin-desktop-beta/`: this repository renamed that directory to `dsh-plugin-desktop`, so take the new features and keep this repository's directory names.

## Documentation

Ordinary users can start with the [user guide](docs/user-guide.en.md); the developer documentation is only needed when extending or maintaining the application.

### User documentation

| Goal | Entry point |
| --- | --- |
| Install and use the application | [User guide](docs/user-guide.en.md) |
| Check platforms, prerequisites, and product boundaries | [FAQ](docs/faq.en.md) |
| Understand data processing and privacy choices | [Privacy Policy](PRIVACY.md) |
| Understand why the project exists | [Why DSH Desktop](docs/why-desktop.en.md) |
| See the full documentation and README map | [Documentation index](docs/README.en.md) |

### Developer and maintainer documentation

| Goal | Entry point |
| --- | --- |
| Read the plugin ecosystem manifesto | [Plugin ecosystem manifesto](docs/plugin-ecosystem.en.md) |
| Build ordinary or Desktop plugins | [Plugin development](docs/plugin-development.en.md) |
| Join the unified plugin-contract discussion | [DSH Community Fabric Draft](dsh-community-fabric/README.md) |
| See the research behind the unified plugin framework | [Framework and real-plugin research](dsh-community-fabric/docs/research/mature-plugin-frameworks.md) |
| Read the plugin market product and safety design | [DSH Community Market](dsh-community-market/README.md) |
| See what Desktop plugins can use | [Desktop plugin API](dsh-plugin-desktop/docs/plugin-services.md) |
| Understand how the desktop works | [Architecture](docs/architecture.en.md) |
| Read package-level build and release details | [`dsh-plugin-desktop/README.md`](dsh-plugin-desktop/README.md) |

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>Desktop</h3>
      <p>Bring the upstream DeepSeek Harness local Web UI to a native desktop application. The app starts and manages the local Harness service, integrates the system tray and desktop window, and requires no Node.js installation or command-line setup.</p>
    </td>
    <td width="50%" valign="top">
      <h3><a href="https://www.agents-anywhere.com">Mobile Remote Control</a> <img src="https://img.shields.io/badge/BUILT_IN-2EA44F?style=flat-square" alt="Built in"></h3>
      <p>Connect to Desktop from iOS and Android to start tasks, monitor Agent progress, and send follow-ups from your phone. Built in since 2.0.9.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3><a href="dsh-community-market/README.md">Plugin Marketplace</a> <img src="https://img.shields.io/badge/BUILT_IN-2EA44F?style=flat-square" alt="Built in"></h3>
      <p>DSH Community Market is complete and built in, with plugin discovery, details, installation, and management. The market openly connects to a wide range of plugin data sources: anyone can provide, integrate, and use a source that follows the public schemas, while existing APIs can join as cooperating sources through a reviewed adapter.</p>
    </td>
    <td width="50%" valign="top">
      <h3>Co-build the Plugin Ecosystem</h3>
      <p>The DSH plugin ecosystem is built by the community. Upstream plugins, DSH Desktop plugins, and other community plugins follow shared conventions and can work together through the same composition mechanism. Join us — read the <a href="docs/plugin-ecosystem.en.md">DSH plugin ecosystem manifesto</a>.</p>
    </td>
  </tr>
</table>

### First-run setup, browser access, and LAN exposure

On the normal first launch of each uninitialized profile, Desktop shows its native Setup Wizard first. It can configure the window mode and system material, plugin marketplace, notifications, whether to open the system default browser automatically, and the Web access scope; it can also be skipped. The Host and main DSH window do not start until the wizard is completed or skipped. Completion or skip state is recorded separately for each profile; an explicit recovery launch still enters Recovery Assistant first.

The Web service listens on the local loopback interface by default. When **Open in browser** is enabled, Desktop hands the page to the system default browser after the Web service is actually ready; this preference does not change the listener exposure. **Desktop settings** shows the actual local URL below the control. LAN access is a separate opt-in setting and exposes the currently available LAN URLs when enabled.

> **Danger:** LAN exposure has no authentication. Anyone on the same local network can open DSH and directly operate your computer. Enable it only on a fully trusted network and with great care.

The automatic updater's fixed version-check request sends the installed version in the `X-DSH-Desktop-Version` header. On macOS and Windows it also sends a locally generated, persistently stored random UUID in the `X-DSH-Desktop-Installation-Id` header; the value is not derived from hardware information. Linux builds do not send this header. Package download requests and their download redirects do not receive these headers.

## Plugin Ecosystem

Plugins are extensions that add capabilities to DSH — models, tools, interfaces, and workflows can all be plugins, combined like building blocks.

DSH Desktop does not modify upstream source, and it is not a fixed, hardcoded shell. A pinned upstream DeepSeek Harness version runs unchanged; the desktop shell itself — the window, tray, terminal, updates, and work profiles — integrates as a DSH plugin through the plugin mechanism provided by DeepSeek Harness. From the core agent to the desktop shell, the whole product follows the same "everything is a plugin" rule: plugins compatible with the pinned upstream version can be used, while desktop capabilities are composed, replaced, and evolved in the same way.

We want the plugin ecosystem to work like a phone app store: every plugin is built against the same set of rules, so plugins can be installed together and work together without interfering with each other.

### For developers

Unlike many other projects, this project itself is a DSH [plugin](docs/plugin-development.en.md): the desktop shell uses the same plugin composition mechanism as third-party plugins. Desktop plugin capabilities are now available. We provide Desktop services so plugin developers can integrate their plugins with desktop capabilities: for example, viewing and switching work profiles, or installing, updating, and removing plugins in the active profile. See the [Desktop plugin API](dsh-plugin-desktop/docs/plugin-services.md) for complete usage details. See [Why DSH Desktop](docs/why-desktop.en.md) and [Plugin development](docs/plugin-development.en.md) for the reasoning and the third-party boundary.

## Relationship to DeepSeek Harness

This repository is a personal fork of [anywhere-labs/dsh-desktop](https://github.com/anywhere-labs/dsh-desktop). The shell code comes from that project (MIT); the runtime comes from [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness).

Upstream provides the agent, tools, sessions, Web UI and plugin system. This fork only does three things: promote the beta identity to stable, pin the runtime to upstream pre-releases, and package it.

## Thanks

Thanks to [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), [Cordis](https://github.com/cordiverse/cordis) and [anywhere-labs/dsh-desktop](https://github.com/anywhere-labs/dsh-desktop).

## Development

Desktop source lives in `dsh-plugin-desktop/`. The outer repository uses Yarn, while the pinned `deepseek-harness/` submodule keeps its own pnpm workspace. From the repository root:

```sh
git submodule update --init --recursive
corepack yarn install --immutable
corepack yarn dev
```

For faster local iteration without refreshing `dshmarket` and Agents Anywhere on every run, use `corepack yarn fast:dev` (`fast:dev:beta` for Beta, `fast:dev:next` for Next, `fast:dev:stable` for Stable) and `corepack yarn fast:build`. Use `corepack yarn check` for the headless gate. The [architecture](docs/architecture.en.md) and package [`README`](dsh-plugin-desktop/README.md) describe the full build, test, and release boundaries. See [CONTRIBUTING.en.md](CONTRIBUTING.en.md) for how to contribute.

### Local development and native toolchains (Windows / macOS)

Beta and Next compile 3 Node-API 8 shared-texture addons (`shared-texture-hop`, `shared-texture-ingress`, `frame-forwarding`) from the pinned upstream checkout for native Office read-only preview (cached under `.desktop-build/textures-cache/` in each workspace).

- **Windows full builds / checks / packaging**: `corepack yarn build`, `corepack yarn check`, and Windows packaging (`corepack yarn dist:win*`) require **Visual Studio 2022 Build Tools** (or Visual Studio) with the **"Desktop development with C++"** workload (`Microsoft.VisualStudio.Workload.VCTools`, architecture component `Microsoft.VisualStudio.Component.VC.Tools.x86.x64` for x64 or `Microsoft.VisualStudio.Component.VC.Tools.ARM64` for arm64, and a Windows 10/11 SDK). Windows installer and portable packaging also require the **.NET 10 SDK** to publish the official Windows Computer Use helper.
- **macOS**: full builds use `clang++` from Xcode Command Line Tools.
- **Local `dev` launches on Windows / macOS**: `corepack yarn dev` (as well as `dev:beta`, `dev:next`, and `fast:dev*`) compiles and caches the shared-texture addons when the C++ toolchain is present; if MSVC or Xcode Command Line Tools is missing, `dev` warns and continues launching (Office preview falls back to PDF and spreadsheet previews). Similarly, Windows `dev` launches skip the official Windows Computer Use helper when the .NET 10 SDK is absent. Stable (`dsh-plugin-desktop` / `dev:stable`) does not build shared-texture addons.

### macOS microphone permission

Stable, Beta, and Next sign the main application and the Electron Helpers directly with
`deepseek-harness/apps/desktop/scripts/macos-entitlements.plist` from the pinned upstream checkout. After a submodule update, packaging picks up the matching entitlements automatically, so no local copy is maintained; initialize the submodule before packaging. Each edition's macOS configuration keeps its own product-specific microphone usage description.

Voice input triggers system consent through the upstream recording flow. The voice plugin no longer has a separate permission button, and Stable/Beta no longer install a microphone permission request bridge or interceptor.

## License

This project is licensed under the [MIT License](LICENSE).

> “DeepSeek Harness” is a registered trademark of DeepSeek AI. The name is used here solely to accurately describe compatibility, technical origin, and this project's relationship to upstream software.

> DSH Desktop is an independent community project and is not affiliated with, sponsored by, authorized by, or endorsed by DeepSeek.

