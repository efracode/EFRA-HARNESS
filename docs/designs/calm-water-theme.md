# Calm Water Theme (Built-in Palette)

* **Author:** Efra
* **Date:** 2026-12-09

## Overview

Calm Water is a built-in theme palette for EFRA CUSTOM UI & EFRA HARNESS (`efra-harness`) aimed at long, low-eye-strain sessions on modest hardware (including 4GB RAM PCs).

- **Dark Mode (Mid-Dark Deep Water)**: A desaturated mid-dark slate-blue surface ladder—lighter than Obsidian (`#0B0B0E`) to soften dark-background text halation, while staying dark enough to avoid glare—paired with soft misty-blue foreground ink and restrained sea-blue accents.
- **Light Mode (Low-Glare Mist Water)**: A cool-tinted misty-water daylight surface ladder that avoids harsh `#FFFFFF` glare while keeping body and muted text readable (WCAG AA and Prism Dock APCA `>= 72` body / `>= 64` muted).
- **Zero-Extra-Overhead Runtime**: No bubble animation, particle system, or new Canvas/WebGL/CSS animation loop. Calm Water aligns existing visual surfaces only: host CSS tokens, Prism Dock (`Ch20`) Shadow DOM tokens, `homeRipple` glyph spectrum, `prism-rim-canvas` hover glow, sidebar running bar and spinner rings, config schema, and all 9 locales.

## Analysis

### Codebase Constraints & Ratchets

1. **`style.css` Legacy Ratchet (`<= 209,554 B`)**:
   - `style.css` is near its immutable size ratchet (`AGENTS.md` Section 四). Adding a full dark + light palette block directly to `style.css` risks breaking `test/gates/*`.
   - **Resolution**: `src/compiler/css-pack.cjs` (`packCssJsExpr`) already appends palette-scoped CSS (`hackerRunVars`) before single-block LZSS compression. Injecting Calm Water's host CSS through `css-pack.cjs` adds **0 B** to `style.css` and compresses into `Ch1` (`ui-runtime.js` W6 ratchet `<= 389,200 B`, current baseline `378,896 B`, leaving ~`10.3 KB` headroom; LZSS-packed palette tokens cost ~`0.6–1.2 KB`).

2. **Existing Visual Hooks Ready to Reuse (0 New Loops)**:
   - **`ripple-core.js`**: `GLYPH_SPECTRA_DARK` and `GLYPH_SPECTRA_LIGHT` use indices `0, 1, 2, 3, 4, 5, 7, 8`. **Index `6` is free.** Assigning Calm Water to slot `6` gives `homeRipple` a deep-water blue/teal spectrum without colliding with `cobalt` (slot `2`). `home-ripple-host.js` (`specMode` and `defTok`) must also map the new palette so fallback colors do not flash hacker green (`[0, 230, 82]`) before CSS variables resolve.
   - **`prism-rim-canvas.js`**: `RIM_PALETTES` falls back to `'default'` (neon green `#00FF66`) for every palette except `warm`/`claude` (`toneKeyOf`). Calm Water requires its own entry in `RIM_PALETTES` and routing in `toneKeyOf` to prevent neon-green hover edges.
   - **Hardcoded Non-Token Accents**: `style.css` contains hardcoded accents (such as `.agy-scroll-bottom::after` `#39FF888C` and `.agy-toast::before` `#4285F4`). Calm Water overrides in `css-pack.cjs` must neutralize or re-tint these selectors so neon green or harsh cobalt does not leak into the water palette.

3. **Critical UX Risks Found in Prism Dock (`Ch20`)**:
   - **Light Mode Hides `palette`**: In `vendor/prism-dock/dock-tab-appearance.js`, the `palette` selector is hidden whenever `rT === 'light'` (`palette: lt` in `getSearchItems`), showing only `lightPreset` (`crystal` | `alabaster`). Users currently in Light Mode cannot discover or select Calm Water's Light Mode variant without switching to Dark Mode first. Showing `palette` in both modes—and showing `lightPreset` only when `palette === 'obsidian'` in Light Mode—fixes this gap for Calm Water, `hacker`, and `sakura` at once.
   - **Segmented Control Overflow**: `palette` currently uses a horizontal `K.segmentRow` with 5 items inside a `340–420px` dock. Adding a 6th item (`Calm Water`) will cramp or wrap labels in longer locales (`de`, `fr`, `es`, `tr`). Switching `palette` to `selectRow` (matching `chatFont` and `codeFont`) removes the width ceiling.

4. **Governance, i18n & Native Sync**:
   - **Freeze Zone**: `settings-panel.js` (`Ch9`) is feature-frozen (`docs/ROADMAP.md` Section 0). Expose Calm Water in `prismDock` (`Ch20`) only.
   - **9-Locale Lockstep**: `vendor/prism-dock/dock-i18n-cjk.js` and `dock-i18n-latin.js` store labels in positional pipe-delimited arrays (`K` and `R`). All 9 locales (`zh-CN`, `zh-TW`, `en`, `ja`, `ko`, `es`, `fr`, `de`, `tr`) must stay index-aligned with **0 CJK characters in non-CJK locales**.
   - **Native Validators**: `installer/common/CdpClient.cs` and `installer/macos/Common/CdpClient.swift` keep fallback validator lists. Updating them requires recompiling native binaries to complete Four-State Delivery Stage 3 (otherwise live native binaries stay stale until rebuilt).

### Inventive Contradiction & Ideal Final Result

- **Contradiction**: Deliver a complete Dark + Light deep-water theme across host UI, dock, ripple, and hover rim while adding `0 B` to `style.css`, staying under `Ch1` budget, and adding zero RAM/GPU cost on 4GB machines.
- **Ideal Final Result**: Reuse every existing rendering pipeline (`css-pack.cjs` compile-time CSS, `ripple-core.js` free slot `6`, `prism-rim-canvas.js` palette map, `dock-tokens.css` Shadow DOM tokens) with **0 new DOM nodes**, **0 new timers**, **0 new Canvas/WebGL contexts**, and **+0 B** to `style.css`.

## Goals vs. Non-Goals

* **In-Scope Goals:**
  * Mid-dark deep-water Dark Mode and low-glare misty Light Mode CSS token ladders.
  * Compile-time host CSS injection in `src/compiler/css-pack.cjs` (`+0 B` to `style.css`), plus Shadow DOM tokens in `vendor/prism-dock/dock-tokens.css`.
  * Zero-extra-loop alignment of `homeRipple` (spectrum slot `6`), `home-ripple-host.js`, `prism-rim-canvas.js`, and sidebar running bar / spinner rings.
  * Schema registration (`src/config/schema.cjs`, `ui-runtime.js`), 9-locale labels, and Prism Dock appearance UI support in both Dark and Light modes.
  * Passing all 28/28 repo gates (`style.css` ratchet, `Ch1 < 390,000 B`, pure ASCII CSS, 0 `:has(`, 0 `innerHTML`, Brand Lock) and domain-named unit tests.
* **Out-of-Scope Non-Goals:**
  * Any bubble animation, particle effect, or new Canvas/WebGL/CSS animation loop.
  * Any new `Ch18+` channel (Calm Water is a core palette, not a separate channel).
  * Any UI additions to feature-frozen `settings-panel.js` (`Ch9`).
  * Any relaxation of `test/gates/*` thresholds or edits to brand/copyright files.

## Alternatives Weighed

- **Custom Bubble Animation Overlay (Canvas or CSS)**: Rejected by author to avoid RAM/GPU overhead on 4GB PCs and visual clutter over existing `homeRipple`.
- **Single-Word Config Key `'water'`**: Rejected by author because `'water'` implies generic bright/plain blue rather than a calm mid-dark deep-water palette; canonical key locked to `'calm-water'`.
- **Append Calm Water CSS directly into `style.css`**: Rejected because `style.css` is near its immutable `209,554 B` legacy ratchet; compile-time injection in `src/compiler/css-pack.cjs` avoids the ratchet cleanly.
- **Ship Calm Water only as a future Theme DLC (`v1.1.0+`)**: Deferred; Calm Water costs ~`0.6–1.2 KB` compressed in `Ch1` and is intended as a built-in low-eye-strain option now.
- **Keep `palette` hidden in Light Mode**: Rejected because Calm Water explicitly includes a harmonized low-glare Light Mode that users in Light Mode could not otherwise reach.

## Key Decisions & Staging for Next Steps

### Resolved Decisions (Carry Forward to `/egm-draft`)
1. **Canonical Config Enum Key**: `'calm-water'` (display name: `Calm Water`).
2. **Dock Control Layout for `palette`**: Switch `palette` in `vendor/prism-dock/dock-tab-appearance.js` from `segmentRow` to `selectRow` so 6 options never wrap or truncate at `340px` across all 9 locales.
3. **Light Mode `palette` Visibility**: Show `palette` in both Dark and Light modes, and show `lightPreset` (`crystal` | `alabaster`) only when `palette === 'obsidian'` in Light Mode.
4. **Native C#/Swift Validator Sync**: Update fallback validator lists in `installer/common/CdpClient.cs` and `installer/macos/Common/CdpClient.swift` and rebuild native binaries to satisfy Four-State Delivery Stage 3 (or explicitly defer native rebuild to the next release build if untouched).

### Proposed Implementation Staging (for `/egm-draft`)
- **Stage 1 (Schema & Visual Hooks)**: `src/config/schema.cjs`, `ui-runtime.js`, `ripple-core.js` (slot `6`), `home-ripple-host.js`, `prism-rim-canvas.js`.
- **Stage 2 (CSS & Prism Dock)**: `src/compiler/css-pack.cjs` (dark/light tokens + hardcoded accent neutralization), `vendor/prism-dock/dock-tokens.css`, `dock-tab-appearance.js`, `dock-i18n-cjk.js`, `dock-i18n-latin.js`.
- **Stage 3 (Native Sync & Tests)**: `CdpClient.cs`/`CdpClient.swift` sync + domain test `test/palette-calm-water.test.mjs`.
- **Stage 4 (Verification & Four-State Delivery)**: `npm run test:gates`, `npm run version:check`, `node scripts/run-tests.mjs --all`, live hot-sync + CDP DOM/CSSOM + Dark/Light screenshots + `profile-live-perf.mjs` (`HEALTHY`) + `probe-host-compat.mjs --live`.
