# ADR-007: Standalone `efra-custom-ui` Plugin Directory & Registry

- **Status**: Accepted (Approved by repository owner EFRA `@efracode`)
- **Date**: 2026-12-09

## Context
Installing **EFRA CUSTOM UI & EFRA HARNESS** into `~/.gemini/config/plugins/obsidian-prism` overwrote upstream `obsidian-prism` installations when both existed.

## Decision
1. Use `efra-custom-ui` as the standalone plugin ID and default install directory (`~/.gemini/config/plugins/efra-custom-ui`) in `plugin.json`, `tools/install-plugin.cjs`, `src/daemon/`, and native C#/Swift installers.
2. Never overwrite or delete an existing upstream `plugins/obsidian-prism` folder during `efra-custom-ui` install or uninstall.
3. Preserve all upstream `RMvdesi/obsidian-prism` `GPL-3.0-only` and MIT copyright notices in `LICENSE`, `NOTICE`, `THIRD_PARTY_NOTICES.md`, and UI credits.
