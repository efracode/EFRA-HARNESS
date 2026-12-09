# Version Control, Release & Engineering Rules / 版本控制与工程规范

> **Repository / 仓库**: [`efracode/EFRA-HARNESS`](https://github.com/efracode/EFRA-HARNESS)  
> **Version SSOT / 版本唯一真相源**: [`package.json`](../package.json) (`version`)  
> **Constitution & Contract / 宪法与合同**: [`.github/ARCHITECTURE.md`](../.github/ARCHITECTURE.md) · [`AGENTS.md`](../AGENTS.md) · [`.github/CONTRIBUTING.md`](../.github/CONTRIBUTING.md)

---

## 1. Git Workflow & Branch Discipline / Git 工作流与分支纪律

1. **Single Integration Branch (`main`)**:
   - `main` is the authoritative integration branch. Never force-push (`git push --force`) or rewrite published history on `main`.
   - Keep working trees clean before committing: exclude `.daemon.pid`, `*.log`, `.tmp-test/`, `dist/*.exe`, and local user config (`config.json`, custom wallpapers).
2. **Conventional Commits**:
   - Format: `<type>(<scope>): <imperative summary>`
   - Allowed types: `feat`, `fix`, `security`, `perf`, `refactor`, `docs`, `test`, `chore`, `build`.
   - When integrating community work, preserve `Co-authored-by:` trailers and update [`docs/CONTRIBUTORS.md`](./CONTRIBUTORS.md).
3. **Human Approval Gate for Remote Writes**:
   - All public remote writes (`git push`, `git tag`, GitHub Release publication, issue close/comment) require explicit maintainer approval.

---

## 2. Version Single Source of Truth (SSOT) / 版本号单一真相源

1. **Never hand-edit scattered version strings**: [`package.json`](../package.json)`#version` is the sole SSOT.
2. **Bump & Verify Commands**:
   ```bash
   node scripts/bump-version.mjs <newVersion>
   npm run version:check
   ```
   `bump-version.mjs` synchronizes all **37 static version anchors** across `plugin.json`, `CITATION.cff`, `README.md`, `docs/README.zh-CN.md`, C#/Swift defaults, and browser fallbacks.
   - **Bump on every release/update**: Never leave `package.json#version` static across shipped updates; bump at least the patch version (`x.y.z+1`) and publish a GitHub Release (`efra-harness-installer.exe` + `SHA256SUMS.txt`) so standalone `.exe` clients detect updates instead of reporting `Up to date`.
3. **Changelog Synchronization**:
   - Every user-facing feature, security hardening batch, or release MUST update [`CHANGELOG.md`](../CHANGELOG.md) under the active version heading (`## [x.y.z] - YYYY-MM-DD`).
   - Dock v2 **Update Log UI** (`About EFRA CUSTOM UI`) parses [`CHANGELOG.md`](../CHANGELOG.md) directly to display recent changes in-app.

---

## 3. Pre-Push & Delivery Verification Gates / 推送前与交付四态门禁

Every batch landed on `main` must satisfy the **4-State Delivery Contract** ([`AGENTS.md`](../AGENTS.md)):

1. **In-Repo + Gates Pass**:
   ```bash
   npm run test:gates
   npm run version:check
   node --test test/security-audit-fixes.test.mjs test/addon-registry.test.mjs test/omni-server.test.mjs
   ```
   Never relax thresholds in `test/gates/*`, delete assertions, or append bypass entries to `LEGACY_*` / `ALLOWED_*` allowlists without an approved ADR in [`docs/adr/README.md`](./adr/README.md).
2. **Hot-Sync via Auto-Detected `DevToolsActivePort`**:
   ```bash
   node tools/install-plugin.cjs --install
   ```
   - **Port Policy**: Always rely on Antigravity's dynamic `DevToolsActivePort` (`%APPDATA%\Antigravity\DevToolsActivePort` on Windows, `~/Library/Application Support/Antigravity/DevToolsActivePort` on macOS, `$XDG_CONFIG_HOME/Antigravity/DevToolsActivePort` on Linux).
   - **Avoid hardcoding `--cdp-port 10780`** unless Antigravity was explicitly launched with `--remote-debugging-port=10780`; otherwise self-check reports `unreachable` even when the live sidecar daemon is attached to the active `DevToolsActivePort`.
3. **Native Binary Rebuild**:
   - Whenever C# sources under `installer/` change (`installer/common/`, `installer/watcher/`, `installer/setup/`), rebuild `dist/efra-harness-installer.exe` with:
     ```bash
     npm run build:installer
     ```
   - Whenever Swift sources under `installer/macos/` change, rebuild on macOS with `npm run build:macos` before cutting a release.
4. **Live CDP Verification**:
   - Verify live attachment in Antigravity (`daemon.log` shows `[✓] Attached & injected EFRA CUSTOM UI v...`) and confirm `0` console/RPC errors.

---

## 4. Security & Host-Safety Rules / 安全与宿主合规红线

All JS/Node and native C#/Swift code must uphold:
- **Fail-Closed Host Binding Auth**: All CDP bindings (`setting`, `repo`, `metrics`, `thought`, `usage`, `omni`, `inlineDiff`, `sidebar`, `wallpaper`, `suggester`, `partitions`, `dock`) require `isTrustedHostContext` (`sidebarHostVerified === true`, default main-frame context, matching `docGen`), and native watchers enforce fail-closed `IsTrustedMainFrameBinding` / `isTrustedMainFrameBinding` with `Runtime.removeBinding` + session close on `skipped-non-host`.
- **Loopback WebSocket & Origin Validation**: Native CDP clients validate `ws://(127.0.0.1|localhost|[::1]):<port>/devtools/...` via `IsTrustedCdpWsUrl` / `isTrustedCdpWsUrl` and use word-boundary `\bantigravity\b` matching for local page titles.
- **Explicit Confirmation for Privileged Actions**: Destructive or process-spawning RPC actions (`bootstrap-watcher`, `archive-and-restart`, `addons-install`) require `confirm: true`.
- **Zero Runtime Dependencies & Safe DOM/HTTP**: `0` runtime npm packages, `0` `innerHTML`, `0` `:has(`, `100%` ASCII CSS, `127.0.0.1`-only local HTTP servers, and strict symlink refusal on file/telemetry writes.
- **Brand & License Lock**: Preserve **EFRA** (`@efracode`), upstream `RMvdesi/obsidian-prism` (`GPL-3.0-only`), [`LICENSE`](../LICENSE), [`NOTICE`](../NOTICE), and [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md).
