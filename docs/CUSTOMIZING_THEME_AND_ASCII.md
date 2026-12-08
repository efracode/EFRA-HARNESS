# Agent Guide: Customizing Themes, Colors & ASCII

> **Purpose**: Fast map for AI agents modifying colors, palettes, horizon waves, or ASCII banners without reading the entire codebase.
> Always obey [`AGENTS.md`](../AGENTS.md) (especially **Immutable Gates Lock** and **Brand & Core Identity Lock**).

---

## 1. Hard Constraints (Check Before Editing)

1. **Pure ASCII CSS only**: No non-ASCII characters in CSS, **0 `:has(`**, **0 `innerHTML`**.
2. **Budget & Ratchets**: [`style.css`](../style.css) is near its legacy size ratchet (`<= 209,554 B`) and `Ch1` (`ui-runtime.js`) must stay `< 390,000 B`.
   - If [`style.css`](../style.css) has no byte headroom, inject palette-scoped CSS rules in [`src/compiler/css-pack.cjs`](../src/compiler/css-pack.cjs) inside `packCssJsExpr` (e.g. `paletteHacker` / `paletteSakura` buckets) instead of growing `style.css`.
3. **Brand Lock**: Never remove or replace [`assets/logo.svg`](../assets/logo.svg), [`assets/brand-mark-svg.js`](../assets/brand-mark-svg.js), `EFRA CUSTOM UI`, or upstream `RMvdesi/obsidian-prism` copyright notices.

---

## 2. Where to Edit Colors & Palettes

| Target | File | What to Change |
| :--- | :--- | :--- |
| **CSS Theme Tokens** (`obsidian`, `warm`, `hacker`, `sakura`) | [`style.css`](../style.css) | `--background`, `--content`, `--sidebar`, `--card`, `--primary`, `--foreground`, `--ag-cs-ripple-ink`, `--ag-cs-ripple-wave`, etc. (both dark & `[data-ag-cs-theme="light"]` blocks). |
| **Sidebar Running Bar & Spinner Rings** | [`src/compiler/css-pack.cjs`](../src/compiler/css-pack.cjs) | Palette-scoped CSS vars (`--_rb`, `--_rr`, `--_x4`, `--_ro`, `--_rs`, `--ag-cs-run-*`) in `packCssJsExpr`. |
| **Bottom Horizon Wave & Glyph Spectrum** | [`ripple-core.js`](../ripple-core.js), [`home-ripple-host.js`](../home-ripple-host.js), [`ui-runtime.js`](../ui-runtime.js) | Add/edit spectrum table (`0..8` in `ripple-core.js`) and map `palette` name -> spectrum index in `home-ripple-host.js` & `ui-runtime.js`. |
| **Prism Rim Hover Glow** | [`prism-rim-canvas.js`](../prism-rim-canvas.js) | `RIM_PALETTES` (`dark` and `light` gradient stops). |
| **Right-Hand Dock (`Ch20`)** | [`vendor/prism-dock/dock-styles.js`](../vendor/prism-dock/dock-styles.js) | Dock-specific CSS tokens and theme overrides. |
| **Add a New Palette Name** | [`src/config/schema.cjs`](../src/config/schema.cjs), [`config.example.json`](../config.example.json), [`ui-runtime.js`](../ui-runtime.js), [`i18n-locales.js`](../i18n-locales.js), [`vendor/prism-dock/dock-i18n.js`](../vendor/prism-dock/dock-i18n.js) | Register enum value in schema/runtime and add labels across all **9 locales** (`zh-CN`, `zh-TW`, `en`, `ja`, `ko`, `es`, `fr`, `de`, `tr`; 0 CJK chars in non-CJK locales). |

---

## 3. Where to Edit ASCII Art & Prompt Prefix

| Target | File | What to Change |
| :--- | :--- | :--- |
| **Home ASCII Banner** | [`style.css`](../style.css) (or [`src/compiler/css-pack.cjs`](../src/compiler/css-pack.cjs) if ratchet is tight) | Selector `.agy-home .ag-cs-home-panel-body::before` inside `html[data-ag-cs-style][data-ag-cs-palette="hacker"]`. Use `\A` for newlines and escape backslashes (`\\`). |
| **Sidebar & Chat TTY Headers** | [`style.css`](../style.css) | `.agy-shell aside.bg-sidebar::before` and `[data-testid="conversation-view"]::before` in the `hacker` palette block. |
| **Settings ASCII Banner** | [`settings-panel.js`](../settings-panel.js) & [`style.css`](../style.css) | `.efra-settings-ascii` element/content and styling. |
| **Home Prompt Prefix (`efra@harness:~$`)** | [`home-studio-panel.js`](../home-studio-panel.js) | Default fallback in `syncGreeting` (`'efra@harness:~$ '`), or configure `homePromptPrefix` in user `config.json` without code edits. |

---

## 4. Mandatory Verification After Edits

Run from repo root:

```bash
npm run test:gates
```

If syncing to local Antigravity plugin:

```bash
node tools/install-plugin.cjs --install --cdp-port 10780
```
