# ADR-008: Rebrand Display Identity to Koda UI (Retaining `efra-custom-ui` Slug)

- **Status**: Accepted (Approved by repository owner `@efracode`, 2026-12-10)
- **Context**: The project is rebranding its user-facing product name from `EFRA CUSTOM UI & EFRA HARNESS` to **Koda UI**, while keeping existing installations (`~/.gemini/config/plugins/efra-custom-ui`, `efra-harness-installer.exe`) and auto-updates seamless for `v1.0.10` users.
- **Decision**:
  1. Update all user-facing display titles, About/Update UI, manifests (`plugin.json#displayName`, `sidecars/daemon/sidecar.json#display_name`, `CITATION.cff#title`), and Hacker theme ASCII banners to **Koda UI** (`KODA UI`).
  2. Retain technical package/plugin slug `efra-custom-ui` (`package.json#name`, `plugin.json#name`, plugin directory, installer filename) and existing vector logo marks (`assets/logo.svg`, `assets/brand-mark-svg.js`) with SHA-256 locks unchanged.
  3. Preserve full author attribution to **EFRA (`@efracode`)** and upstream **RMvdesi / Obsidian Prism (`GPL-3.0-only`)** + absorbed MIT notices across `LICENSE`, `NOTICE`, `THIRD_PARTY_NOTICES.md`, and UI Credits per GPL-3.0 Section 7.
- **Gate Guard**: [`test/gates/repo-hygiene.test.mjs`](../../test/gates/repo-hygiene.test.mjs) enforces the `Koda UI` display identity, unchanged logo/LICENSE SHA-256 locks, `efra-custom-ui` slug, and upstream copyright notices.
