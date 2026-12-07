# Changelog / 更新日志

All notable changes to **EFRA CUSTOM UI & EFRA HARNESS** (by **EFRA**) are documented in this file.
This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html) and [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

本项目遵循语义化版本（SemVer）规范，自 **EFRA** 主导维护周期起记录各版本的新增功能、架构变更、安全加固与缺陷修复。

## [1.0.9-beta.2] - 2026-12-07

### English Summary

Initial **EFRA CUSTOM UI & EFRA HARNESS** release baseline maintained by **EFRA** ([@efracode](https://github.com/efracode)), forked and rebranded from [`RMvdesi/obsidian-prism`](https://github.com/RMvdesi/obsidian-prism) (`Copyright (C) 2026 RMvdesi`, `GPL-3.0-only` — full upstream attributions preserved in [`NOTICE`](./NOTICE) and [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md)).

#### Brand Identity, UI & Tooling
- **EFRA CUSTOM UI & EFRA HARNESS Rebrand**: Introduced the Hacker-Green Optical UI theme polish, Doom/Terminal ASCII overlay banner, and custom vector brand mark ([`assets/logo.svg`](./assets/logo.svg) & [`assets/brand-mark-svg.js`](./assets/brand-mark-svg.js)).
- **3-Layer Brand & Copyright Integrity Lock**: Locked core EFRA identity files, logo SHA-256 checksums, [`LICENSE`](./LICENSE), [`NOTICE`](./NOTICE), and upstream [`RMvdesi/obsidian-prism`](https://github.com/RMvdesi/obsidian-prism) notices across [`AGENTS.md`](./AGENTS.md), [`.github/CODEOWNERS`](./.github/CODEOWNERS), and `test/gates/repo-hygiene.test.mjs`.
- **Installer & Runtime Harness Verification**: Fixed C# UTF-8/DPI test probes and verified zero-dependency runtime channels (`Ch1–Ch17`), loopback daemon services, and offline conversation archive CLI (`npm run archive:conversations`).

### 中文更新摘要

**EFRA CUSTOM UI & EFRA HARNESS**（作者：**EFRA**）首个独立维护基线版本，基于 [`RMvdesi/obsidian-prism`](https://github.com/RMvdesi/obsidian-prism)（`Copyright (C) 2026 RMvdesi`，`GPL-3.0-only`）分支重构与品牌升级，完整上游版权归属保留于 [`NOTICE`](./NOTICE) 与 [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md)。

- **EFRA 品牌重塑与极客绿光学界面**：上线 EFRA 矢量品牌徽标（[`assets/logo.svg`](./assets/logo.svg)、[`assets/brand-mark-svg.js`](./assets/brand-mark-svg.js)）、极客绿终端叠加视觉与 Doom ASCII 横幅。
- **三层品牌与上游版权保护锁**：在 [`AGENTS.md`](./AGENTS.md)、[`.github/CODEOWNERS`](./.github/CODEOWNERS) 与 `test/gates/repo-hygiene.test.mjs` 中锁定核心标识、徽标 SHA-256 校验与 GPL-3.0 / MIT 版权声明。
- **安装器与运行底座校验**：修复 Windows C# UTF-8/DPI 探针测试，校验 17 条按需通道、本地回环守护进程与离线对话归档命令（`npm run archive:conversations`）。
