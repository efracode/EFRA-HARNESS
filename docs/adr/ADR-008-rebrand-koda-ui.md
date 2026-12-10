# ADR-008: Rebrand Plugin & Brand Identity to Koda UI (Author: EFRA)

- **Status**: Accepted (Approved by repository owner `@efracode`, 2026-12-10)
- **Context**: The project is rebranding its product name, plugin slug (`koda-ui`), and vector logo (`assets/logo.svg`, `assets/brand-mark-svg.js`) to **Koda UI**, while preserving author **EFRA (`@efracode`)**, upstream **RMvdesi / Obsidian Prism (`GPL-3.0-only`)** attribution, and seamless config migration from `efra-custom-ui`.
- **Decision**:
  1. Update plugin identity (`package.json#name = "koda-ui"`, `plugin.json#name = "koda-ui"`, `plugin.json#displayName = "Koda UI"`, `sidecars/daemon/sidecar.json#display_name = "Koda UI Daemon"`, `CITATION.cff#title = "Koda UI"`), default install path (`~/.gemini/config/plugins/koda-ui`), 9-locale UI titles, and Hacker ASCII banners (`KODA UI`).
  2. Replace `assets/logo.svg` and `assets/brand-mark-svg.js` with the geometric **Koda UI** vector monogram and update their SHA-256 locks in `test/gates/repo-hygiene.test.mjs`.
  3. Preserve full author attribution to **EFRA (`@efracode`)** and upstream **RMvdesi / Obsidian Prism (`GPL-3.0-only`)** + absorbed MIT notices across `LICENSE`, `NOTICE`, `THIRD_PARTY_NOTICES.md`, and UI Credits per GPL-3.0 Section 7.
  4. Retain `efra-custom-ui` in daemon owner recognition and config migration so existing `v1.0.10` installations upgrade cleanly without losing `config.json`.
- **Gate Guard**: [`test/gates/repo-hygiene.test.mjs`](../../test/gates/repo-hygiene.test.mjs) enforces `koda-ui` / `Koda UI` identity, new logo SHA-256 locks, `EFRA` author, and upstream copyright notices.
