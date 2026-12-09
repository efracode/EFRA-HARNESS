// EFRA CUSTOM UI - Channel 20 EFRA Dock Client Runtime (0 innerHTML, Lazy Shadow DOM, Drag-Safe)
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const WIN = typeof window !== 'undefined' ? window : G;
  const DOC = typeof document !== 'undefined' ? document : WIN.document || null;
  if (!DOC || !DOC.documentElement) return;

  const TRIG_ID = 'ag-prism-dock-trigger';
  const THEME_BTN_ID = 'ag-prism-theme-toggle';
  const TRIG_CSS_ID = 'ag-prism-dock-trigger-css';
  const HOST_ID = 'ag-prism-dock-host';
  const STORE_UI_KEY = 'ag-efra-dock-ui-v1';
  const STORE_TH_KEY = 'ag-efra-theme-override';
  const RAIL_TABS = ['appearance', 'wallpaper', 'workspace', 'mascot', 'ai', 'system'];
  const OPT_TABS = new Set(['wallpaper', 'mascot', 'ai']);

  const isF = (v) => typeof v === 'function';
  const q = (n, s) => { try { return n?.querySelector?.(s) || null; } catch { return null; } };
  const ga = (n, k) => { try { return n?.getAttribute?.(k) ?? null; } catch { return null; } };
  const sa = (n, k, v) => { try { if (n && isF(n.setAttribute) && ga(n, k) !== String(v)) n.setAttribute(k, String(v)); } catch {} };
  const ra = (n, k) => { try { if (n && isF(n.removeAttribute) && ga(n, k) !== null) n.removeAttribute(k); } catch {} };

  function mountPrismDock(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const doc = o.document || DOC;
    const win = o.window || WIN;
    const html = doc.documentElement;
    const existing = win.__agPrismDock || G.__agPrismDock;
    if (existing && !existing.isDestroyed?.()) {
      existing.sync(o.config || null);
      return existing;
    }

    const i18n = o.i18n || win.__agPrismDockI18n || G.__agPrismDockI18n;
    const styles = o.styles || win.__agPrismDockStyles || G.__agPrismDockStyles;
    const tabsMod = o.tabs || win.__agPrismDockTabs || G.__agPrismDockTabs;
    if (!i18n || !styles || !tabsMod) return null;

    let destroyed = false;
    let open = false;
    let peek = false;
    let pinned = false;
    let widthPx = 420;
    let activeTab = 'appearance';
    let searchQuery = '';
    let themeOverride = 'auto';
    let hostBaselineDark = null;
    let cfg = Object.assign({}, (win.__agPrism?.getState?.()?.cfg) || o.config || {});
    let wpState = { enabled: false, mediaPath: '', opacity: 0.28, blurPx: 4, dimOverlay: 0.45, convOverlay: 0.52, fit: 'cover', pauseOnBlur: true, bridgeOnline: false };

    let trigBtn = null, themeBtn = null, hostEl = null, shadow = null, ui = null, tabsUi = null;
    let bodyMo = null, htmlMo = null, trigTimer = null, toastTimer = null, wpUnsub = null, dragClean = null;
    let unsubWpRetry = 0;

    try {
      const rawUi = JSON.parse(win.localStorage?.getItem?.(STORE_UI_KEY) || '{}');
      if (rawUi && typeof rawUi === 'object') {
        pinned = Boolean(rawUi.pinned);
        const w = Number(rawUi.widthPx);
        if (Number.isFinite(w)) widthPx = Math.max(380, Math.min(560, Math.round(w)));
        if (RAIL_TABS.includes(rawUi.tab)) activeTab = rawUi.tab;
      }
      const rawTh = String(win.localStorage?.getItem?.(STORE_TH_KEY) || 'auto');
      if (rawTh === 'dark' || rawTh === 'light' || rawTh === 'auto') themeOverride = rawTh;
    } catch {}

    const saveUiPrefs = () => {
      try { win.localStorage?.setItem?.(STORE_UI_KEY, JSON.stringify({ pinned, widthPx, tab: activeTab })); } catch {}
    };

    const getCfg = () => Object.assign({}, cfg, win.__agPrism?.getState?.()?.cfg || {});
    const getStrings = () => {
      const c = getCfg();
      const s = i18n.getDockStrings(c.language || c.lang || 'auto', doc, win);
      const ext = (win.__agPrismI18nExtBeta4 || G.__agPrismI18nExtBeta4)?.getStrings?.(s._lang);
      const base = (win.__agCsLocales || G.__agCsLocales)?.getUiStrings?.(s._lang);
      return Object.assign({}, base || {}, ext || {}, s);
    };

    const isHostCurrentlyDark = () => {
      const bcl = doc.body?.classList;
      if (bcl) {
        if (['theme-light', 'light-theme', 'light'].some((c) => bcl.contains(c))) return false;
        if (['theme-dark', 'dark', 'dark-theme'].some((c) => bcl.contains(c))) return true;
      }
      return ga(html, 'data-ag-cs-theme') !== 'light';
    };

    const applyThemeMode = (mode) => {
      if (destroyed) return;
      if (hostBaselineDark === null) hostBaselineDark = isHostCurrentlyDark();
      themeOverride = mode === 'dark' || mode === 'light' ? mode : 'auto';
      try { win.localStorage?.setItem?.(STORE_TH_KEY, themeOverride); } catch {}
      const targetDark = themeOverride === 'auto' ? hostBaselineDark : themeOverride === 'dark';
      const b = doc.body;
      if (b && b.classList) {
        const rm = targetDark ? ['light', 'light-theme', 'theme-light'] : ['dark', 'dark-theme', 'theme-dark'];
        const add = targetDark ? ['dark', 'dark-theme', 'theme-dark'] : ['light', 'light-theme', 'theme-light'];
        for (const c of rm) b.classList.remove(c);
        for (const c of add) b.classList.add(c);
      }
      if (html.style) html.style.colorScheme = themeOverride === 'auto' ? '' : (targetDark ? 'dark' : 'light');
      try { win.__agPrism?.sync?.(); } catch {}
      syncVisualState();
    };

    const toggleDarkLight = () => {
      applyThemeMode(isHostCurrentlyDark() ? 'light' : 'dark');
    };

    const save = (k, v) => {
      cfg[k] = v;
      const b = win.__agPrismSetting || win.__agClaudeStyleSetting;
      if (isF(b)) try { b(JSON.stringify({ key: k, value: v })); } catch {}
      const pr = win.__agPrism;
      if (isF(pr?.refreshConfig)) try { pr.refreshConfig({ [k]: v }); } catch {}
      sync(cfg);
    };

    const saveBatch = (patch) => {
      Object.assign(cfg, patch);
      const b = win.__agPrismSetting || win.__agClaudeStyleSetting;
      if (isF(b)) try { b(JSON.stringify({ action: 'patch-batch', entries: patch })); } catch {}
      const pr = win.__agPrism;
      if (isF(pr?.saveSettingsBatch)) try { pr.saveSettingsBatch(patch); } catch {}
      else if (isF(pr?.refreshConfig)) try { pr.refreshConfig(patch); } catch {}
      sync(cfg);
    };

    const readWpLive = () => {
      const cl = win.__agPrismWallpaper || G.__agPrismWallpaper;
      const br = win.__agPrismWallpaperBridge || G.__agPrismWallpaperBridge || cl?.bridge;
      const st = isF(cl?.getState) ? cl.getState() : null;
      wpState = Object.assign({}, wpState, st || {}, { bridgeOnline: Boolean(isF(br?.isOnline) ? br.isOnline() : st?.bridgeOnline) });
      if (cl && isF(cl.subscribe) && !wpUnsub) {
        try {
          wpUnsub = cl.subscribe((next) => {
            if (destroyed) return;
            wpState = Object.assign({}, wpState, next || {});
            syncVisualState();
          });
        } catch {}
      }
      return wpState;
    };

    const applyWpResp = (cl, res) => {
      if (res && res.ok && res.config) {
        const applied = isF(cl?.applyConfig) ? cl.applyConfig(res.config) : res.config;
        wpState = Object.assign({}, wpState, applied || res.config);
      }
      syncVisualState();
    };

    const wpAction = (act, val) => {
      const cl = win.__agPrismWallpaper || G.__agPrismWallpaper;
      const br = win.__agPrismWallpaperBridge || G.__agPrismWallpaperBridge || cl?.bridge;
      if (act === 'preview') { cl?.previewVisualVars?.(val); return; }
      if (!br || !isF(br.isOnline) || !br.isOnline()) {
        if (act === 'setEnabled') {
          const nextEn = Boolean(val);
          if (isF(cl?.applyConfig)) cl.applyConfig({ enabled: nextEn });
          wpState = Object.assign({}, wpState, { enabled: nextEn });
        }
        showToast(getStrings().wpHintOffline);
        syncVisualState();
        return;
      }
      const saveCfg = (patch) => {
        const fn = br.saveConfig || br.setConfig;
        if (!isF(fn)) return;
        Promise.resolve(fn.call(br, patch)).then((r) => applyWpResp(cl, r)).catch(() => syncVisualState());
      };
      if (act === 'setEnabled') {
        const nextEn = Boolean(val);
        wpState = Object.assign({}, wpState, { enabled: nextEn });
        syncVisualState();
        saveCfg({ enabled: nextEn });
      } else if (act === 'pick') {
        const fn = br.pickMedia || br.pickFile;
        if (isF(fn)) Promise.resolve(fn.call(br, { autoEnable: true })).then((r) => applyWpResp(cl, r)).catch(() => syncVisualState());
      } else if (act === 'apply') {
        const p = String(val || '').trim();
        saveCfg(p ? { mediaPath: p, enabled: true } : { mediaPath: '', enabled: false });
      } else if (act === 'clear') {
        const fn = br.clearMedia || br.clear;
        if (isF(fn)) Promise.resolve(fn.call(br)).then((r) => applyWpResp(cl, r)).catch(() => syncVisualState());
      } else if (act === 'patch') {
        saveCfg(val || {});
      }
    };

    const showToast = (msg) => {
      if (!ui?.toast) return;
      ui.toast.textContent = String(msg || '');
      ui.toast.hidden = !msg;
      if (toastTimer) clearTimeout(toastTimer);
      if (msg) toastTimer = setTimeout(() => { if (ui?.toast) ui.toast.hidden = true; }, 2600);
    };

    const isOptTabVisible = (tabId, liveCfg, wp) => {
      if (!OPT_TABS.has(tabId)) return true;
      if (tabId === 'wallpaper') return Boolean(wp.enabled);
      if (tabId === 'mascot') return Boolean(liveCfg?.mascot && liveCfg.mascot !== 'off');
      if (tabId === 'ai') return Boolean(liveCfg?.thoughtTranslate && liveCfg.thoughtTranslate !== 'off');
      return true;
    };

    const ensureTriggerCss = () => {
      let st = doc.getElementById?.(TRIG_CSS_ID) || q(doc, '#' + TRIG_CSS_ID);
      if (!st) {
        st = doc.createElement('style');
        st.id = TRIG_CSS_ID;
        sa(st, 'data-ag-owned', '1');
        st.textContent = styles.TRIGGER_CSS;
        (doc.head || doc.documentElement).appendChild(st);
      } else if (st.textContent !== styles.TRIGGER_CSS) {
        st.textContent = styles.TRIGGER_CSS;
      }
    };

    const mkToolbarBtn = (id, iconName, ariaText, onClick, onCtx) => {
      const b = doc.createElement('button');
      b.type = 'button';
      b.id = id;
      b.className = 'agy-button agy-button-icon-lg inline-flex items-center font-medium transition-colors select-none outline-none cursor-pointer h-7 w-7 shrink-0 flex items-center justify-center rounded-lg bg-transparent text-secondary-foreground hover:text-foreground hover:bg-secondary';
      sa(b, 'data-ag-owned', '1');
      sa(b, 'data-ag-no-i18n', '1');
      sa(b, 'aria-label', ariaText);
      sa(b, 'title', ariaText);
      b.appendChild(tabsMod.svgIcon(doc, iconName, 16));
      b.addEventListener('click', (e) => { e?.preventDefault?.(); e?.stopPropagation?.(); onClick(e); });
      if (onCtx) b.addEventListener('contextmenu', (e) => { e?.preventDefault?.(); e?.stopPropagation?.(); onCtx(e); });
      return b;
    };

    // @host-compat Antigravity v2.38 pane-titlebar-toolbar (fallback toggle-aux-sidebar on Home)
    const reconcileTriggers = () => {
      if (destroyed) return false;
      ensureTriggerCss();
      const s = getStrings();
      const tb = q(doc, '[data-testid="pane-titlebar-toolbar"]');
      let hostRow = null, refBefore = null;
      if (tb) {
        const ov = q(tb, '[data-testid="toggle-overview-panel"]');
        hostRow = (ov && ov.parentElement) || q(tb, '.flex.items-center') || tb;
      } else {
        const aux = q(doc, '[data-testid="toggle-aux-sidebar"]');
        if (aux && aux.parentElement) {
          hostRow = aux.parentElement;
          refBefore = aux;
        }
      }
      if (!hostRow) return false;

      if (!themeBtn) {
        themeBtn = mkToolbarBtn(THEME_BTN_ID, isHostCurrentlyDark() ? 'moon' : 'sun', s.themeToggleTip, toggleDarkLight, () => applyThemeMode('auto'));
      }
      if (!trigBtn) {
        trigBtn = mkToolbarBtn(TRIG_ID, 'prism', s.dockTriggerTip, () => toggle());
        sa(trigBtn, 'data-testid', TRIG_ID);
      }

      const dupT = q(doc, `[data-testid="${TRIG_ID}"]`);
      if (dupT && dupT !== trigBtn) try { dupT.remove(); } catch {}
      const dupTh = q(doc, `#${THEME_BTN_ID}`);
      if (dupTh && dupTh !== themeBtn) try { dupTh.remove(); } catch {}

      if (refBefore && refBefore.parentElement === hostRow) {
        if (themeBtn.parentElement !== hostRow || themeBtn.nextElementSibling !== trigBtn) hostRow.insertBefore(themeBtn, refBefore);
        if (trigBtn.parentElement !== hostRow || trigBtn.nextElementSibling !== refBefore) hostRow.insertBefore(trigBtn, refBefore);
      } else {
        if (themeBtn.parentElement !== hostRow) hostRow.appendChild(themeBtn);
        if (trigBtn.parentElement !== hostRow || themeBtn.nextElementSibling !== trigBtn) hostRow.appendChild(trigBtn);
      }

      const tbRect = (tb || hostRow).getBoundingClientRect?.();
      const topPx = tbRect && tbRect.height > 0 && tbRect.bottom >= 24 && tbRect.bottom <= 64 ? Math.round(tbRect.bottom + 4) : 42;
      html.style?.setProperty?.('--ag-dock-top', `${topPx}px`);
      return true;
    };

    const ensureHostShell = () => {
      if (hostEl && hostEl.isConnected) return;
      hostEl = doc.getElementById?.(HOST_ID) || q(doc, '#' + HOST_ID);
      if (!hostEl) {
        hostEl = doc.createElement('div');
        hostEl.id = HOST_ID;
        sa(hostEl, 'data-ag-owned', '1');
        sa(hostEl, 'data-ag-no-i18n', '1');
        sa(hostEl, 'translate', 'no');
        (doc.body || html).appendChild(hostEl);
      }
      shadow = hostEl.shadowRoot || (isF(hostEl.attachShadow) ? hostEl.attachShadow({ mode: 'open' }) : hostEl);
    };

    const ensureLazyUi = () => {
      ensureHostShell();
      if (ui) return;
      const stEl = doc.createElement('style');
      stEl.textContent = styles.SHADOW_CSS;
      shadow.appendChild(stEl);

      const shell = doc.createElement('div');
      shell.className = 'dock-shell';
      const grip = doc.createElement('div');
      grip.className = 'dock-resize-grip';
      const main = doc.createElement('div');
      main.className = 'dock-main';

      const hdr = doc.createElement('div');
      hdr.className = 'dock-hdr';
      const title = doc.createElement('h3');
      title.className = 'dock-hdr-title';
      const acts = doc.createElement('div');
      acts.className = 'dock-hdr-acts';

      const mkHdrBtn = (iconName, onClick, onCtx) => {
        const b = doc.createElement('button');
        b.type = 'button';
        b.className = 'dock-icon-btn';
        b.appendChild(tabsMod.svgIcon(doc, iconName, 15));
        b.addEventListener('click', (e) => { e?.stopPropagation?.(); onClick(); });
        if (onCtx) b.addEventListener('contextmenu', (e) => { e?.preventDefault?.(); e?.stopPropagation?.(); onCtx(); });
        return b;
      };
      const hTheme = mkHdrBtn('moon', toggleDarkLight, () => applyThemeMode('auto'));
      const hPin = mkHdrBtn('pin', () => { pinned = !pinned; saveUiPrefs(); syncVisualState(); });
      const hPeek = mkHdrBtn('peek', () => { peek = !peek; syncVisualState(); });
      const hClose = mkHdrBtn('close', () => close());
      acts.appendChild(hTheme); acts.appendChild(hPin); acts.appendChild(hPeek); acts.appendChild(hClose);
      hdr.appendChild(title); hdr.appendChild(acts);

      const sWrap = doc.createElement('div');
      sWrap.className = 'dock-search-wrap';
      sWrap.appendChild(tabsMod.svgIcon(doc, 'search', 14));
      const sInp = doc.createElement('input');
      sInp.type = 'search';
      sInp.className = 'dock-search-inp';
      const modBadge = doc.createElement('span');
      modBadge.className = 'dock-mod-badge';
      sWrap.appendChild(sInp); sWrap.appendChild(modBadge);

      const body = doc.createElement('div');
      body.className = 'dock-body';
      const emptyEl = doc.createElement('div');
      emptyEl.className = 'dock-empty';
      emptyEl.hidden = true;
      const toast = doc.createElement('div');
      toast.className = 'dock-toast';
      toast.hidden = true;

      tabsUi = tabsMod.buildDockTabs({
        doc, save, saveBatch, getCfg, getStrings, getWpState: readWpLive, wpAction, showToast,
        resetAllDefaults: () => {
          saveBatch({
            palette: 'obsidian', lightPreset: 'crystal', accentTone: 'follow', cornerStyle: 'balanced',
            motionLevel: 'ultra', performanceMode: 'balanced', targetFps: 'native', homeLayout: 'studio',
            homePromptPrefix: '', homeRipple: true, homeGlow: true, darkAura: 'balanced',
            darkAuraStyle: 'prism', convRipple: 'subtle', ambientIntensity: '100', logoInk: 'accent',
            ignoreReducedMotion: false, chatFont: 'default', chatFontCustom: '', codeFont: 'default',
            codeFontCustom: '', codeLigatures: true, telemetryModule: 'auto', telemetryQuotaMode: 'compact', telemetryContextMode: 'vial', telemetryAutoCompact: 'off',
            effortSliderModule: 'auto', effortMemory: 'on', periodicModelPicker: 'standard',
            composerRestyle: true, modelIcons: false, shortModelName: false, placeholderStyle: 'studio', smoothCaret: true, scrollBottomMotion: 'smooth',
            contextMenu: true, sidebarRestyle: true, sidebarCompact: false, sidebarNavFold: 'on',
            projectPartitions: 'on', sidebarStudio: 'on', omniModule: 'on', linkTarget: 'builtin',
            mascot: 'off', language: 'auto', hostLocalization: 'auto', thoughtTranslate: 'off',
            thoughtTrigger: 'preload', thoughtView: 'immersive', promptSuggestEnabled: false,
            autoArchiveOnExit: true, prismDock: 'on',
          });
        },
        buildSafeExportJson: () => {
          const raw = getCfg() || {}, out = {};
          for (const [k, v] of Object.entries(raw)) {
            if (/secret|token|password|passwd|pwd|api_?key|access_?key|private_?key|signing_?key|credential|auth|bearer|cookie|session_?key|dsn|connection_?string|hmac|proxy|__proto__|constructor|prototype/i.test(k)) continue;
            out[k] = v;
          }
          return JSON.stringify(out, null, 2);
        },
      });
      for (const id of RAIL_TABS) body.appendChild(tabsUi.panes[id]);
      body.appendChild(emptyEl);

      sInp.addEventListener('input', () => {
        searchQuery = String(sInp.value || '');
        syncVisualState();
      });

      main.appendChild(hdr); main.appendChild(sWrap); main.appendChild(toast); main.appendChild(body);

      const rail = doc.createElement('div');
      rail.className = 'dock-rail';
      rail.setAttribute('role', 'tablist');
      const railBtns = {};
      const TAB_KEYS = { appearance: 'tabAppearance', wallpaper: 'tabWallpaper', workspace: 'tabWorkspace', mascot: 'tabMascot', ai: 'tabAi', system: 'tabSystem' };
      for (const id of RAIL_TABS) {
        if (id === 'system') {
          const sp = doc.createElement('div');
          sp.className = 'dock-rail-spacer';
          rail.appendChild(sp);
        }
        const rb = doc.createElement('button');
        rb.type = 'button';
        rb.className = 'dock-rail-btn';
        rb.setAttribute('role', 'tab');
        rb.setAttribute('data-dock-tab', id);
        rb.appendChild(tabsMod.svgIcon(doc, id, 17));
        rb.addEventListener('click', () => {
          activeTab = id;
          if (searchQuery) { searchQuery = ''; sInp.value = ''; }
          saveUiPrefs();
          syncVisualState();
        });
        rail.appendChild(rb);
        railBtns[id] = rb;
      }

      grip.addEventListener('pointerdown', (ev) => {
        if (!open) return;
        ev?.preventDefault?.();
        const startX = Number(ev?.clientX) || 0, startW = widthPx;
        sa(html, 'data-ag-cs-resizing', '1');
        sa(hostEl, 'data-resizing', '1');
        const onMove = (me) => {
          const dx = startX - (Number(me?.clientX) || 0);
          widthPx = Math.max(380, Math.min(560, Math.round(startW + dx)));
          syncDockGeometry();
        };
        const onUp = () => {
          ra(html, 'data-ag-cs-resizing');
          ra(hostEl, 'data-resizing');
          win.removeEventListener?.('pointermove', onMove);
          win.removeEventListener?.('pointerup', onUp);
          dragClean = null;
          saveUiPrefs();
          syncVisualState();
        };
        win.addEventListener?.('pointermove', onMove, { passive: true });
        win.addEventListener?.('pointerup', onUp, { passive: true });
        dragClean = onUp;
      });

      shell.appendChild(grip); shell.appendChild(main); shell.appendChild(rail);
      shadow.appendChild(shell);
      ui = { title, hTheme, hPin, hPeek, hClose, sInp, modBadge, emptyEl, toast, railBtns, TAB_KEYS };
    };

    const syncDockGeometry = () => {
      if (!hostEl) return;
      const holeActive = ga(doc.body, 'data-has-browser-hole') === 'true' || Boolean(q(doc, '[data-browser-hole]:not([data-browser-hole="false"])'));
      let rightPx = 8;
      if (holeActive) {
        const splitR = q(doc, '[data-testid="aux-pane-split"]')?.getBoundingClientRect?.();
        if (splitR && splitR.width > 80) rightPx = Math.max(8, Math.min(560, Math.round(splitR.width + 10)));
      }
      hostEl.style?.setProperty?.('--ag-dock-w', `${widthPx}px`);
      hostEl.style?.setProperty?.('--ag-dock-right', `${rightPx}px`);
      if (open && pinned && !holeActive) {
        sa(html, 'data-ag-dock-pinned', '1');
        html.style?.setProperty?.('--ag-dock-push-right', `${widthPx + 14}px`);
      } else {
        ra(html, 'data-ag-dock-pinned');
        html.style?.removeProperty?.('--ag-dock-push-right');
      }
    };

    const syncVisualState = () => {
      if (destroyed) return;
      const s = getStrings();
      const liveCfg = getCfg();
      const wp = readWpLive();
      const darkNow = isHostCurrentlyDark();

      if (trigBtn) {
        sa(trigBtn, 'aria-label', s.dockTriggerTip);
        sa(trigBtn, 'title', s.dockTriggerTip);
        sa(trigBtn, 'aria-expanded', open ? 'true' : 'false');
        sa(trigBtn, 'data-dock-open', open ? '1' : '0');
      }
      if (themeBtn) {
        sa(themeBtn, 'aria-label', s.themeToggleTip);
        sa(themeBtn, 'title', s.themeToggleTip);
        sa(themeBtn, 'data-theme-override', themeOverride);
        const targetIcon = darkNow ? 'moon' : 'sun';
        if (ga(themeBtn, 'data-icon') !== targetIcon) {
          sa(themeBtn, 'data-icon', targetIcon);
          while (themeBtn.firstChild) themeBtn.removeChild(themeBtn.firstChild);
          themeBtn.appendChild(tabsMod.svgIcon(doc, targetIcon, 16));
        }
      }

      if (!hostEl) return;
      sa(hostEl, 'data-open', open ? '1' : '0');
      sa(hostEl, 'data-peek', peek ? '1' : '0');
      sa(hostEl, 'data-theme', darkNow ? 'dark' : 'light');
      const pal = ga(html, 'data-ag-cs-palette') || liveCfg.palette || 'obsidian';
      sa(hostEl, 'data-palette', pal === 'claude' ? 'warm' : pal);
      sa(hostEl, 'data-accent', ga(html, 'data-ag-cs-accent') || liveCfg.accentTone || 'follow');
      sa(hostEl, 'data-perf', ga(html, 'data-ag-cs-perf-mode') || liveCfg.performanceMode || 'balanced');
      sa(hostEl, 'data-motion', ga(html, 'data-ag-cs-motion') || liveCfg.motionLevel || 'ultra');
      if (!open) {
        if (ga(html, 'data-ag-dock-pinned') !== null) ra(html, 'data-ag-dock-pinned');
        html.style?.removeProperty?.('--ag-dock-push-right');
        return;
      }
      syncDockGeometry();

      if (!ui || !tabsUi) return;
      if (!isOptTabVisible(activeTab, liveCfg, wp)) activeTab = 'system';
      for (const id of RAIL_TABS) {
        const rb = ui.railBtns[id];
        rb.hidden = !isOptTabVisible(id, liveCfg, wp);
        const lbl = s[ui.TAB_KEYS[id]] || id;
        sa(rb, 'aria-label', lbl);
        sa(rb, 'title', lbl);
        sa(rb, 'aria-selected', String(id === activeTab && !searchQuery.trim()));
      }
      tabsUi.syncAll(s, liveCfg, activeTab);
      const fil = tabsUi.applyFilter(searchQuery, activeTab, s.noMatch);
      ui.title.textContent = fil.searchMode ? s.dockTitle : (s[ui.TAB_KEYS[activeTab]] || s.dockTitle);
      ui.sInp.placeholder = s.searchPh;
      ui.modBadge.textContent = String(s.modBadge || '{n} mod').replace('{n}', String(fil.searchMode ? fil.matchCount : tabsUi.modCount));
      ui.emptyEl.textContent = s.noMatch;
      ui.emptyEl.hidden = !(fil.searchMode && fil.matchCount === 0);
      sa(ui.hPin, 'data-active', pinned ? '1' : '0');
      sa(ui.hPin, 'aria-label', pinned ? s.unpinTip : s.pinTip);
      sa(ui.hPin, 'title', pinned ? s.unpinTip : s.pinTip);
      sa(ui.hPeek, 'data-active', peek ? '1' : '0');
      sa(ui.hPeek, 'aria-label', s.peekTip);
      sa(ui.hPeek, 'title', s.peekTip);
      sa(ui.hClose, 'aria-label', s.closeTip);
      sa(ui.hClose, 'title', s.closeTip);
      sa(ui.hTheme, 'aria-label', s.themeToggleTip);
      sa(ui.hTheme, 'title', s.themeToggleTip);
      sa(ui.hTheme, 'data-active', themeOverride === 'auto' ? '0' : '1');
    };

    function openDock(tab) {
      if (destroyed) return;
      if (tab && RAIL_TABS.includes(tab)) activeTab = tab;
      ensureLazyUi();
      open = true;
      peek = false;
      syncVisualState();
    }

    function close() {
      if (destroyed) return;
      open = false;
      peek = false;
      syncVisualState();
    }

    function toggle() {
      if (open) close();
      else openDock();
    }

    function sync(nextCfg) {
      if (destroyed) return;
      if (nextCfg && typeof nextCfg === 'object') Object.assign(cfg, nextCfg);
      reconcileTriggers();
      syncVisualState();
    }

    const onKeyDown = (ev) => {
      if (destroyed || !open) return;
      if (ev?.key === 'Escape' && !pinned) { close(); return; }
      const tag = String(ev?.target?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || ev?.target?.isContentEditable) return;
      const n = Number(ev?.key);
      if (n >= 1 && n <= RAIL_TABS.length) {
        const visible = RAIL_TABS.filter((id) => isOptTabVisible(id, getCfg(), readWpLive()));
        if (visible[n - 1]) {
          activeTab = visible[n - 1];
          searchQuery = '';
          if (ui?.sInp) ui.sInp.value = '';
          saveUiPrefs();
          syncVisualState();
        }
      }
    };

    const onOutsideDown = (ev) => {
      if (destroyed || !open || pinned) return;
      const path = isF(ev?.composedPath) ? ev.composedPath() : [ev?.target];
      if (path.includes(hostEl) || path.includes(trigBtn)) return;
      close();
    };

    const onResize = () => { if (!destroyed) { reconcileTriggers(); if (open) syncDockGeometry(); } };

    const scheduleReconcile = () => {
      if (destroyed || trigTimer) return;
      trigTimer = setTimeout(() => {
        trigTimer = null;
        if (!destroyed) sync();
      }, 120);
    };

    const MO = win.MutationObserver || G.MutationObserver;
    const observeToolbar = () => {
      if (!MO || !doc.body || destroyed) return;
      try { bodyMo?.disconnect?.(); } catch {}
      bodyMo = new MO(() => {
        if (!trigBtn?.isConnected || !themeBtn?.isConnected) scheduleReconcile();
      });
      const hostBar = trigBtn?.isConnected && trigBtn.parentElement ? trigBtn.parentElement : doc.body;
      bodyMo.observe(hostBar, { childList: true, subtree: hostBar === doc.body });
    };
    if (MO && html) {
      htmlMo = new MO(() => { syncVisualState(); });
      htmlMo.observe(html, { attributes: true, attributeFilter: ['data-ag-cs-theme', 'data-ag-cs-palette', 'data-ag-cs-accent', 'data-ag-cs-perf-mode', 'data-ag-cs-motion', 'data-ag-cs-lang'] });
    }

    win.addEventListener?.('keydown', onKeyDown, true);
    win.addEventListener?.('pointerdown', onOutsideDown, true);
    win.addEventListener?.('resize', onResize, { passive: true });

    if (themeOverride === 'dark' || themeOverride === 'light') applyThemeMode(themeOverride);
    reconcileTriggers();
    observeToolbar();
    syncVisualState();
    unsubWpRetry = setTimeout(() => { if (!destroyed) { readWpLive(); syncVisualState(); } }, 600);
    if (typeof unsubWpRetry?.unref === 'function') unsubWpRetry.unref();

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      if (trigTimer) { clearTimeout(trigTimer); trigTimer = null; }
      if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
      if (unsubWpRetry) { clearTimeout(unsubWpRetry); unsubWpRetry = 0; }
      try { dragClean?.(); } catch {}
      try { wpUnsub?.(); } catch {}
      try { bodyMo?.disconnect?.(); } catch {}
      try { htmlMo?.disconnect?.(); } catch {}
      win.removeEventListener?.('keydown', onKeyDown, true);
      win.removeEventListener?.('pointerdown', onOutsideDown, true);
      win.removeEventListener?.('resize', onResize);
      ra(html, 'data-ag-dock-pinned');
      html.style?.removeProperty?.('--ag-dock-push-right');
      html.style?.removeProperty?.('--ag-dock-top');
      if (hostBaselineDark !== null && themeOverride !== 'auto') {
        try {
          if (html.style) html.style.colorScheme = '';
          const b = doc.body;
          if (b && b.classList) {
            const rm = hostBaselineDark ? ['light', 'light-theme', 'theme-light'] : ['dark', 'dark-theme', 'theme-dark'];
            const add = hostBaselineDark ? ['dark', 'dark-theme', 'theme-dark'] : ['light', 'light-theme', 'theme-light'];
            for (const c of rm) b.classList.remove(c);
            for (const c of add) b.classList.add(c);
          }
        } catch {}
      }
      try { trigBtn?.remove?.(); } catch {}
      try { themeBtn?.remove?.(); } catch {}
      try { hostEl?.remove?.(); } catch {}
      try { doc.getElementById?.(TRIG_CSS_ID)?.remove?.(); } catch {}
      trigBtn = themeBtn = hostEl = shadow = ui = tabsUi = null;
      try { delete win.__agPrismDock; } catch { win.__agPrismDock = undefined; }
      if (G !== win) try { delete G.__agPrismDock; } catch { G.__agPrismDock = undefined; }
    }

    const api = { open: openDock, close, toggle, sync, setTab: openDock, setThemeMode: applyThemeMode, isOpen: () => open, isDestroyed: () => destroyed, getHost: () => hostEl, getShadowRoot: () => shadow, getTriggerBtn: () => trigBtn, getThemeBtn: () => themeBtn, destroy };
    win.__agPrismDock = api;
    G.__agPrismDock = api;
    return api;
  }

  const factory = { mountPrismDock };
  G.__agPrismDockFactory = factory;
  if (typeof window !== 'undefined') window.__agPrismDockFactory = factory;
  if (typeof module === 'object' && module.exports) module.exports = factory;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
