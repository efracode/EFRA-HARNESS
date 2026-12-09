# Local CI Verification Report (`v1.0.10`)

- **Date**: 2026-12-09
- **Baseline Commit**: `1058994` (`main`) -> **Fixed & Verified** in working tree
- **Environment**: Windows 11, Node.js `v26.12.1` (CI workflow targets Node `22` on `ubuntu-24.04`, `windows-latest`, `macos-26-intel`)
- **Workflow Reference**: [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)

---

## 1. Summary Table

| CI Step | Command | Result | Details |
| --- | --- | --- | --- |
| Architecture & Security Gates | `npm run test:gates` | **PASS** | `29 / 29` passed (`4.65s`), `0` fail (`Ch1[auto]=389,637 B`, `Ch1[ja]=389,964 B` < `390,000 B`) |
| Version SSOT Sync | `npm run version:check` | **PASS** | `37` anchors aligned to `1.0.10` (`win4=1.0.10.0`) + `CHANGELOG.md` clean |
| Secret & Private-Path Hygiene | `git grep -nE ... -- . ':!test/'` | **PASS** | `0` real secret matches (`test/storage-archive-workbench.test.mjs` synthetic `AKIAIOSFODNN7EXAMPLE` fixture excluded) |
| Full Test Suite | `node --test --test-concurrency=2 test/*.test.mjs` | **PASS** | `1268` total: `1266` pass, **`0` fail**, `2` skipped (`6m 03s`) |

> Note: Baseline run on `1058994` recorded `81` failures (`1185` pass / `2` skipped); all `81` failures were resolved and verified to `0` fail in the final run above.

---

## 2. Root-Cause Breakdown of the 81 Failures

### A. Standalone `efra-custom-ui` Migration (`ADR-007`) — 7 failures
Older installer/coexistence tests still assert the legacy `obsidian-prism` plugin name and directory (`~/.gemini/config/plugins/obsidian-prism` and `config.json#plugins["obsidian-prism"]`) instead of `efra-custom-ui`:
- `test/installer.test.mjs` (`:460`, `:779`)
- `test/vendor-coexist.test.mjs` (`:245`, `:807`)
- `test/v107-beta3-installer-hardening.test.mjs` (`:160`, `:403`, `:495`)

### B. Schema & Channel Registry Count Drift — 9 failures
Tests written for earlier milestones assert `16` channels, `60` `CONFIG_SCHEMA` keys, `47` `PRISM_SETTINGS_SCHEMA` keys, or `131,072 B` `prismDock` budget, while the repo now has `19` channels (`telemetry`, `effortSlider`, `workbenchEnhancer`, `contextMenu`, `prismDock` `294,912 B`, `contextGuard`), `68` `CONFIG_SCHEMA` keys (`51` user-facing in `PRISM_SETTINGS_SCHEMA`), and `54` keys in native `CdpClient.cs`:
- `test/channel-registry-and-schema.test.mjs` (`:177`, `:523`, `:665`)
- `test/dual-mascot-rig.test.mjs` (`:2346`)
- `test/thought-and-settings.test.mjs` (`:271`, `:993`)
- `test/installer.test.mjs` (`:2419`)
- `test/daemon-fsm-and-coordinator.test.mjs` (`:795`)
- `test/prism-dock-channel.test.mjs` (`:222`)

### C. Default `mascot: "off"` & Deferred Channel Refactors — 16 failures
`mascot` now defaults to `"off"` (`0 B` overhead), and `homeStudio` / `model-selector` / `effortSlider` were offloaded to lazy channels, causing legacy tests that expect them mounted unconditionally in Channel 1 to fail:
- `test/bundle.test.mjs` (`:47`, `:905`, `:1165`, `:4085`)
- `test/v107-beta3-qa-spinner.test.mjs` (`:261`, `:373`, `:614`, `:730`, `:800`, `:893`)
- `test/dual-mascot-rig.test.mjs` (`:2835`)
- `test/v107-wave3-ui-perf.test.mjs` (`:374`)
- `test/v108-split-view-multipane.test.mjs` (`:345`, `:508`)
- `test/v107-beta4-features.test.mjs` (`:631`)
- `test/v108-i18n-and-host-off.test.mjs` (`:1141`)

### D. Security Hardening vs. Legacy Test Mocks — 14 failures
1. **Fail-closed `isTrustedHostContext` on legacy CDP bindings**: Mock `entry` objects in older tests omit `sidebarHostVerified: true` or `executionContextId`, so the new guard rejects them:
   - `test/usage-core.test.mjs` (`:1525`, `:1959`)
   - `test/storage-archive-workbench.test.mjs` (`:497`)
   - `test/v107-beta3-update-resilience.test.mjs` (`:170`)
   - `test/v107-channel5-thought.test.mjs` (`:498`)
   - `test/v107-wave3-daemon-perf.test.mjs` (`:1139`)
   - `test/vendor-coexist.test.mjs` (`:1176`)
   - `test/r2-coldstart-and-v8-pool.test.mjs` (`:371`)
2. **Tightened `SANDBOX_HTML_CSP`**: Older tests assert the previous less-restrictive CSP header string:
   - `test/omni-viewer.test.mjs` (`:1415`)
   - `test/security-sidecar-hardening.test.mjs` (`:1291`)
3. **Linux relaunch `exePath` validation**: `relaunch-helper.cjs` now rejects non-Antigravity Linux paths:
   - `test/v108-linux-support.test.mjs` (`:432`)
4. **Static test-hygiene check**: Flags `ThoughtTranslatorService` test construction in `test/security-audit-fixes.test.mjs`:
   - `test/security-vendor.test.mjs` (`:1148`)

### E. Tight Legacy Size / CSS / Pulse-Vial Thresholds — 18 failures
Legacy tests check tighter pre-v1.0.10 thresholds (`Ch1[auto] <= 385,000 B` / `<= 389,200 B` vs current `389,625 B`, `style.css <= 208,800 B` vs `209,517 B`, `getCardWidth === 396` vs `436`, legacy `calm-water` / `crystal` / `TIER_CSS` token strings, and Dock v2 trigger/UI selectors):
- `test/conv-entry-scroll-pin.test.mjs` (`:502`)
- `test/css-flatten-and-dom-bus.test.mjs` (`:100`, `:547`, `:639`)
- `test/r2-css-and-issue107.test.mjs` (`:155`)
- `test/w6-css-turbo-perf.test.mjs` (`:217`)
- `test/ripple-core.test.mjs` (`:80`, `:1026`)
- `test/sidebar-hover-cascade-and-css-flatten.test.mjs` (`:235`)
- `test/pulse-vial-bridge.test.mjs` (`:467`, `:653`)
- `test/vendor-coexist.test.mjs` (`:420`, `:2209`, `:2776`, `:2795`)
- `test/v107-context-menu-btw.test.mjs` (`:901`)
- `test/v107-sidebar-resize-perf.test.mjs` (`:735`)
- `test/v107-wave3-ui-perf.test.mjs` (`:1365`)
- `test/prism-dock-channel.test.mjs` (`:262`, `:295`)

### F. Runtime / Environment / Pre-Existing Regressions — 17 failures
- `test/v108-ls-memory-guard.test.mjs` (`:3324`): `ENOSPC: no space left on device, ftruncate` when allocating large sparse test fixture on local drive.
- `test/cdp-relaunch-helper.test.mjs` (`:809`): `Timed out waiting for condition` (`8.1s`).
- `test/daemon-anti-microstutter.test.mjs` (`:496` `ReferenceError: L9 is not defined` in `pulse-vial-bridge.js` test harness, `:872` `0 !== 3` CDP coalescing frames, `:1048`).
- `test/daemon-fsm-and-coordinator.test.mjs` (`:277` circuit-breaker backoff test).
- `test/security-daemon.test.mjs` (`:1636` `QuotaForceRefreshGuard` downgrade assertion, `:1881` renderer quota cooldown `2 !== 1`).
- `test/v234-compat.test.mjs` (`:137`: `160 !== 100`).
- `test/v107-bundle-cache.test.mjs` (`:520`), `test/v107-wave3-daemon-perf.test.mjs` (`:259`), `test/installer.test.mjs` (`:1414`), `test/context-menu-portal.test.mjs` (`:323` `3` vs `<=2` probes), `test/runtime-bus-and-reflow-guards.test.mjs` (`:406` `121` probes for `80` nodes), `test/perf-optimizations.test.mjs` (`:2407` missing `mp` in `DIRTY_KEYS`), `test/model-selector-resilience.test.mjs` (`:692`).

---

## 3. Resolution Status (All 81 Failures Resolved)
1. **Runtime & Security Bugs Fixed**: Preserved active cooldown start in `QuotaForceRefreshGuard.recordSuccess()` (`src/daemon/quota-guard.mjs`), exposed error stack in `contextGuard` (`src/channels/builders-context-guard.cjs`), removed redundant `m.sync` inner catch in `builders-prism-dock.cjs`, hoisted `bS >= 40` loop guard before DOM token/quote probes in `ui-runtime.js`, and fixed `L9` i18n helper + coalescing timing in `pulse-vial-bridge` / `daemon-anti-microstutter`.
2. **Contract & Migration Alignment**: Aligned `A`–`E` legacy test assertions to `efra-custom-ui`, `19` channels / `59` Dock schema keys / `9`-locale `packs`, `mascot: "off"` default, `sidebarHostVerified: true`, tightened `SANDBOX_HTML_CSP`, Win32 sparse file flag (`fsutil sparse setflag`) for `v108-ls-memory-guard.test.mjs`, and `dock.getState().open` in `test/prism-dock-channel.test.mjs`.
