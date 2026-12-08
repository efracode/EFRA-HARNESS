// Beta.4 设置面板独立扩展模块（Issue #98 自定义正文/代码字体 + Issue #101 忽略系统减弱动效）
// 严格遵循 0 HTML-sink 写入规范，按需挂载于 Ch9 设置面板，不挤占老文件棘轮
(function (root, factory) {
  const api = factory(root);
  if (root) root.__agPrismSettingsExtBeta4 = api;
  if (typeof window !== 'undefined' && window && window !== root) {
    window.__agPrismSettingsExtBeta4 = api;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window, function (G) {
  'use strict';

  const STYLE_ID = 'ag-prism-settings-ext-beta4-css';
  const DATALIST_ID = 'ag-prism-local-fonts-list';
  const PERF_MODES = Object.freeze(['performance', 'balanced', 'quality']);
  const PERF_MODE_OPT_KEYS = Object.freeze({
    performance: 'optPerfPerformance',
    balanced: 'optPerfBalanced',
    quality: 'optPerfQuality',
  });
  const QUOTA_MODES = Object.freeze(['compact', 'both']);
  const QUOTA_MODE_OPT_KEYS = Object.freeze({
    compact: 'optQuotaCompact',
    both: 'optQuotaBoth',
  });
  const CHAT_FONT_MODES = Object.freeze(['default', 'system-sans', 'noto-sans', 'inter', 'harmony', 'custom']);
  const CHAT_FONT_OPT_KEYS = Object.freeze({
    default: 'optChatFontDefault',
    'system-sans': 'optChatFontSystemSans',
    'noto-sans': 'optChatFontNotoSans',
    inter: 'optChatFontInter',
    harmony: 'optChatFontHarmony',
    custom: 'optFontCustom',
  });

  const L = 'html[data-ag-cs-theme="light"] ';
  const EXT_CSS = [
    '.ag-cs-font-select{min-width:148px;max-width:210px;height:28px;padding:0 8px;border-radius:var(--ag-cs-r-sm,6px);border:1px solid var(--ag-cs-border-1,rgba(148,163,184,.26));background-color:var(--ag-cs-tonal-2,#13161E);color:var(--foreground,#F2F2F5);font-size:12px;font-weight:500;outline:0;cursor:pointer}',
    `.ag-cs-font-select option{background-color:var(--ag-cs-tonal-2,#13161E);color:var(--foreground,#F2F2F5)}${L}.ag-cs-font-select,${L}.ag-cs-font-select option{background-color:#FFF;color:#0F172A;border-color:rgba(15,23,42,.18)}`,
    '.ag-cs-font-custom-box{margin:0 0 10px;padding:8px 10px;border-radius:8px;border:1px solid var(--ag-cs-border-1,rgba(148,163,184,.22));background:var(--ag-cs-tonal-1,rgba(148,163,184,.06));display:flex;flex-direction:column;gap:6px}.ag-cs-font-custom-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
    `.ag-cs-font-input{flex:1 1 200px;min-width:140px;height:28px;padding:0 9px;border-radius:6px;border:1px solid var(--ag-cs-border-1,rgba(148,163,184,.28));background:var(--ag-cs-tonal-0,rgba(0,0,0,.22));color:var(--foreground,#F2F2F5);font-size:12px;outline:0}${L}.ag-cs-font-input{background:#FFF;color:#0F172A;border-color:rgba(15,23,42,.18)}.ag-cs-font-input:focus{border-color:var(--primary,#669DF6)}`,
    `.ag-cs-font-act-btn{height:28px;padding:0 9px;border-radius:6px;border:1px solid var(--ag-cs-border-1,rgba(148,163,184,.28));background:var(--ag-cs-tonal-3,rgba(148,163,184,.12));color:var(--foreground,#F2F2F5);font-size:11.5px;font-weight:500;cursor:pointer;white-space:nowrap}${L}.ag-cs-font-act-btn{background:#F1F5F9;color:#0F172A;border-color:rgba(15,23,42,.16)}.ag-cs-font-act-btn:hover{border-color:var(--primary,#669DF6)}`,
    '.ag-cs-font-hint{font-size:11px;line-height:1.4;color:var(--muted-foreground,#94A3B8)}.ag-cs-font-hint[data-tone="warn"]{color:var(--warning,#F2B84B)}',
  ].join('');

  const sa = (el, k, v = '') => el && el.setAttribute && el.setAttribute(k, String(v));
  const ga = (el, k) => (el && el.getAttribute ? el.getAttribute(k) : null);
  const ra = (el, k) => el && el.removeAttribute && el.removeAttribute(k);
  const qs = (el, s) => (el && el.querySelector ? el.querySelector(s) : null);
  const setBtnAct = (b, act) => { sa(b, 'aria-pressed', act ? 'true' : 'false'); if (act) sa(b, 'data-pressed'); else ra(b, 'data-pressed'); };
  const setDim = (row, dim) => { if (row.style) row.style.opacity = dim ? '0.55' : ''; if (dim) sa(row, 'data-ag-cs-dimmed', '1'); else ra(row, 'data-ag-cs-dimmed'); };
  const mk = (doc, tag, cls, txt) => {
    const el = doc.createElement(tag);
    if (cls) el.className = cls;
    if (txt !== undefined && txt !== null) el.textContent = String(txt);
    return el;
  };

  function getExtStrings(lang, baseUi) {
    const mod = G.__agPrismI18nExtBeta4 || (typeof window !== 'undefined' ? window.__agPrismI18nExtBeta4 : null);
    if (mod && typeof mod.mergeIntoUiStrings === 'function') {
      return mod.mergeIntoUiStrings(baseUi, lang);
    }
    return Object.assign({}, baseUi || {});
  }

  function ensureStyle(doc) {
    if (!doc || !doc.head) return;
    let st = typeof doc.getElementById === 'function' ? doc.getElementById(STYLE_ID) : null;
    if (!st) {
      st = doc.createElement('style');
      st.id = STYLE_ID;
      st.textContent = EXT_CSS;
      doc.head.appendChild(st);
    } else if (st.textContent !== EXT_CSS) {
      st.textContent = EXT_CSS;
    }
  }

  function ensureLocalFontDatalist(doc, rootEl) {
    let dl = typeof doc.getElementById === 'function' ? doc.getElementById(DATALIST_ID) : qs(rootEl, '#' + DATALIST_ID);
    if (!dl) {
      dl = doc.createElement('datalist');
      dl.id = DATALIST_ID;
      sa(dl, 'id', DATALIST_ID);
      (rootEl || doc.body || doc.documentElement).appendChild(dl);
    }
    return dl;
  }

  function populateDatalist(doc, dl, families) {
    if (!dl) return;
    while (dl.firstChild) dl.removeChild(dl.firstChild);
    for (let i = 0; i < families.length; i++) {
      const opt = doc.createElement('option');
      opt.value = families[i];
      sa(opt, 'value', families[i]);
      dl.appendChild(opt);
    }
  }

  function readLiveCfg(ctx, key, fallback) {
    try {
      if (typeof ctx.effVal === 'function') {
        const v = ctx.effVal(key, ctx.lang);
        if (v !== undefined && v !== null) return v;
      }
    } catch {}
    try {
      const st = (ctx.win || G).__agPrism?.getState?.();
      if (st && st.cfg && Object.prototype.hasOwnProperty.call(st.cfg, key)) {
        return st.cfg[key];
      }
    } catch {}
    return fallback;
  }

  function applyLiveFontPreview(win, doc, patch) {
    const fc = (win && win.__agPrismFontCustomizer) || G.__agPrismFontCustomizer;
    if (!fc || typeof fc.applyCustomFonts !== 'function') return;
    let curCfg = {};
    try {
      curCfg = (win || G).__agPrism?.getState?.()?.cfg || {};
    } catch {}
    fc.applyCustomFonts(Object.assign({}, curCfg, patch), doc);
  }

  function createCustomFontBox(doc, kind, ctx) {
    const customKey = kind === 'code' ? 'codeFontCustom' : 'chatFontCustom';
    const modeKey = kind === 'code' ? 'codeFont' : 'chatFont';
    const box = mk(doc, 'div', 'ag-cs-font-custom-box');
    sa(box, 'data-ag-cs-ext-custom', kind);

    const row = mk(doc, 'div', 'ag-cs-font-custom-row');
    const inp = mk(doc, 'input', 'ag-cs-font-input');
    inp.type = 'text';
    inp.maxLength = 160;
    sa(inp, 'type', 'text');
    sa(inp, 'maxlength', '160');
    sa(inp, 'list', DATALIST_ID);
    sa(inp, 'data-ag-cs-ext-input', customKey);

    const loadBtn = mk(doc, 'button', 'ag-cs-font-act-btn');
    loadBtn.type = 'button';
    sa(loadBtn, 'type', 'button');
    sa(loadBtn, 'data-ag-cs-ext-action', 'load-local-fonts');

    const resetBtn = mk(doc, 'button', 'ag-cs-font-act-btn');
    resetBtn.type = 'button';
    sa(resetBtn, 'type', 'button');
    sa(resetBtn, 'data-ag-cs-ext-action', kind === 'code' ? 'reset-code-font' : 'reset-chat-font');

    const hint = mk(doc, 'div', 'ag-cs-font-hint');
    sa(hint, 'data-ag-cs-ext-hint', kind);
    hint.hidden = true;
    sa(hint, 'hidden', '');

    row.appendChild(inp);
    row.appendChild(loadBtn);
    row.appendChild(resetBtn);
    box.appendChild(row);
    box.appendChild(hint);

    let saveTimer = null;
    const commitInput = (immediate) => {
      const raw = String(inp.value || '').slice(0, 160);
      const fc = (ctx.win && ctx.win.__agPrismFontCustomizer) || G.__agPrismFontCustomizer;
      const check = fc && typeof fc.sanitizeFontFamilyList === 'function' ? fc.sanitizeFontFamilyList(raw) : { hadRejected: false };
      if (check.hadRejected) {
        const s = box.__extStrings || {};
        hint.textContent = s.fontSanitizedNotice || 'Unsafe characters were stripped; only valid font family names are applied';
        sa(hint, 'data-tone', 'warn');
        hint.hidden = false;
        ra(hint, 'hidden');
      } else if (ga(hint, 'data-tone') === 'warn') {
        hint.textContent = '';
        hint.hidden = true;
        sa(hint, 'hidden', '');
        ra(hint, 'data-tone');
      }
      applyLiveFontPreview(ctx.win, doc, { [modeKey]: 'custom', [customKey]: raw });
      const persist = () => {
        if (typeof ctx.saveSetting === 'function') ctx.saveSetting(customKey, raw);
      };
      if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
      if (immediate) persist();
      else saveTimer = setTimeout(persist, 180);
    };

    inp.addEventListener('input', () => commitInput(false));
    inp.addEventListener('change', () => commitInput(true));

    loadBtn.addEventListener('click', async (ev) => {
      ev?.stopPropagation?.();
      const s = box.__extStrings || {};
      const fc = (ctx.win && ctx.win.__agPrismFontCustomizer) || G.__agPrismFontCustomizer;
      hint.textContent = s.fontLocalLoading || 'Loading local fonts...';
      ra(hint, 'data-tone');
      hint.hidden = false;
      ra(hint, 'hidden');
      if (!fc || typeof fc.listLocalFontFamilies !== 'function') {
        hint.textContent = s.fontLocalUnsupported || 'Local font enumeration is unavailable here';
        return;
      }
      const res = await fc.listLocalFontFamilies(ctx.win);
      if (res && res.ok) {
        const dl = ensureLocalFontDatalist(doc, box.__extRootEl);
        populateDatalist(doc, dl, res.families);
        hint.textContent = String(s.fontLocalLoaded || 'Loaded {n} local fonts').replace('{n}', String(res.families.length));
      } else if (res && res.denied) {
        hint.textContent = s.fontLocalDenied || 'Font permission was declined; you can still enter font names manually';
      } else {
        hint.textContent = s.fontLocalUnsupported || 'Local font enumeration is unavailable here; type font names manually';
      }
    });

    resetBtn.addEventListener('click', (ev) => {
      ev?.stopPropagation?.();
      if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
      inp.value = '';
      hint.textContent = '';
      hint.hidden = true;
      sa(hint, 'hidden', '');
      ra(hint, 'data-tone');
      applyLiveFontPreview(ctx.win, doc, { [modeKey]: 'default', [customKey]: '' });
      if (typeof ctx.saveSettingsBatch === 'function') {
        ctx.saveSettingsBatch({ [modeKey]: 'default', [customKey]: '' });
      } else if (typeof ctx.saveSetting === 'function') {
        ctx.saveSetting(modeKey, 'default');
        ctx.saveSetting(customKey, '');
      }
      if (typeof box.__extResync === 'function') box.__extResync();
    });

    return { box, inp, loadBtn, resetBtn, hint };
  }

  function normPerfMode(raw) {
    const bus = G.__agPrismDomBus || (typeof window !== 'undefined' ? window.__agPrismDomBus : null);
    if (bus && typeof bus.normalizePerformanceMode === 'function') return bus.normalizePerformanceMode(raw);
    const low = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    if (low === 'performance' || low === 'eco') return 'performance';
    if (low === 'quality') return 'quality';
    return 'balanced';
  }

  function applyPerfMode(win, doc, val) {
    const bus = (win && win.__agPrismDomBus) || G.__agPrismDomBus;
    if (bus && typeof bus.applyPerformanceMode === 'function') {
      bus.applyPerformanceMode(val, doc, win);
    } else if (doc && doc.documentElement) {
      try { if (doc.documentElement.dataset) doc.documentElement.dataset.agCsPerfMode = val; } catch {}
      sa(doc.documentElement, 'data-ag-cs-perf-mode', val);
    }
  }

  function applyIgnoreRm(win, doc, val) {
    const applyFn = (win && win.__agPrismApplyIgnoreReducedMotion) || G.__agPrismApplyIgnoreReducedMotion;
    if (typeof applyFn === 'function') applyFn(val, doc, win);
  }

  function applyTelQuota(win, doc, val) {
    if (doc && doc.documentElement) sa(doc.documentElement, 'data-ag-cs-telemetry-quota', val);
    const tel = (win && win.__agPrismTelemetry) || G.__agPrismTelemetry;
    if (tel && typeof tel.sync === 'function') {
      let curCfg = {};
      try { curCfg = (win || G).__agPrism?.getState?.()?.cfg || {}; } catch {}
      try { tel.sync(Object.assign({}, curCfg, { telemetryQuotaMode: val })); } catch {}
    }
  }

  const SEG_BTN_CLS = 'ag-cs-seg-btn data-[pressed]:bg-secondary data-[pressed]:text-foreground';

  function createExtRowShell(doc, key, anchorRow, before, ctrlEl) {
    const row = mk(doc, 'div');
    sa(row, 'data-ag-cs-row', key);
    sa(row, 'data-ag-cs-ext-owned', '1');
    const inner = mk(doc, 'div', 'py-2');
    const textCol = mk(doc, 'div', 'flex-1');
    const titleLine = mk(doc, 'div', 'ag-cs-settings-title-line');
    const tSpan = mk(doc, 'span'); sa(tSpan, 'data-k', 't');
    const dSpan = mk(doc, 'span', 'whitespace-pre-wrap'); sa(dSpan, 'data-k', 'd');
    titleLine.appendChild(tSpan); textCol.appendChild(titleLine); textCol.appendChild(dSpan);
    const ctrlWrap = mk(doc, 'div', 'shrink-0');
    ctrlWrap.appendChild(ctrlEl);
    inner.appendChild(textCol); inner.appendChild(ctrlWrap); row.appendChild(inner);
    const parent = anchorRow.parentElement;
    const refNode = before ? anchorRow : anchorRow.nextSibling;
    if (refNode && typeof parent.insertBefore === 'function') parent.insertBefore(row, refNode);
    else parent.appendChild(row);
    return row;
  }

  function ensurePerformanceModeRow(rootEl, doc, ctx) {
    let row = qs(rootEl, '[data-ag-cs-row="performanceMode"]');
    if (row) return row;
    const motionRow = qs(rootEl, '[data-ag-cs-row="motionLevel"]');
    if (!motionRow || !motionRow.parentElement) return null;
    const grp = mk(doc, 'div', 'ag-cs-seg-group');
    sa(grp, 'role', 'group');
    row = createExtRowShell(doc, 'performanceMode', motionRow, true, grp);
    for (let i = 0; i < PERF_MODES.length; i++) {
      const val = PERF_MODES[i];
      const btn = mk(doc, 'button', SEG_BTN_CLS);
      btn.type = 'button'; sa(btn, 'type', 'button');
      sa(btn, 'data-ag-cs-ext-key', 'performanceMode');
      sa(btn, 'data-ag-cs-ext-val', JSON.stringify(val));
      sa(btn, 'data-ag-cs-ext-perf', val);
      btn.addEventListener('click', (ev) => {
        ev?.stopPropagation?.();
        applyPerfMode(ctx.win, doc, val);
        if (typeof ctx.saveSetting === 'function') ctx.saveSetting('performanceMode', val);
        if (typeof row.__extResync === 'function') row.__extResync();
      });
      grp.appendChild(btn);
    }
    return row;
  }

  function ensureSwitchRow(rootEl, doc, key, anchorKey, onPick, options = [[true, 'on'], [false, 'off']]) {
    let row = qs(rootEl, `[data-ag-cs-row="${key}"]`);
    if (row) return row;
    const anchorRow = qs(rootEl, `[data-ag-cs-row="${anchorKey}"]`);
    if (!anchorRow || !anchorRow.parentElement) return null;
    const grp = mk(doc, 'div', 'ag-cs-seg-group');
    sa(grp, 'role', 'group'); sa(grp, 'data-ui-kind', 'switch'); sa(grp, 'data-switch-on', '0');
    const thumb = mk(doc, 'span', 'ag-cs-switch-thumb'); sa(thumb, 'aria-hidden', 'true');
    grp.appendChild(thumb);
    row = createExtRowShell(doc, key, anchorRow, false, grp);
    for (const [val, roleTag] of options) {
      const btn = mk(doc, 'button', SEG_BTN_CLS);
      btn.type = 'button'; sa(btn, 'type', 'button');
      sa(btn, 'data-ag-cs-ext-key', key); sa(btn, 'data-ag-cs-ext-val', JSON.stringify(val)); sa(btn, 'data-ag-cs-ext-role', roleTag);
      btn.addEventListener('click', (ev) => {
        ev?.stopPropagation?.();
        onPick(val, row);
      });
      grp.appendChild(btn);
    }
    return row;
  }

  function ensureHomePromptRow(rootEl, doc, ctx) {
    let row = qs(rootEl, '[data-ag-cs-row="homePromptPrefix"]');
    if (row) return row;
    const anchorRow = qs(rootEl, '[data-ag-cs-row="homeLayout"]');
    if (!anchorRow || !anchorRow.parentElement) return null;
    const wrap = mk(doc, 'div', 'ag-cs-font-custom-row'), inp = mk(doc, 'input', 'ag-cs-font-input'), rst = mk(doc, 'button', 'ag-cs-font-act-btn');
    inp.type = 'text'; sa(inp, 'type', 'text'); sa(inp, 'maxlength', '160'); sa(inp, 'data-ag-cs-ext-input', 'homePromptPrefix'); sa(inp, 'placeholder', 'efra@harness:~$ ');
    rst.type = 'button'; sa(rst, 'type', 'button'); sa(rst, 'data-ag-cs-ext-reset', 'homePromptPrefix');
    let tm = null;
    const commit = (imm) => {
      const v = String(inp.value ?? '').replace(/[\0\r\n]/g, '').slice(0, 160);
      if (inp.value !== v) inp.value = v;
      if (tm) { clearTimeout(tm); tm = null; }
      const push = () => { if (typeof ctx.saveSetting === 'function') ctx.saveSetting('homePromptPrefix', v); };
      if (imm) push(); else tm = setTimeout(push, 220);
    };
    inp.addEventListener('input', () => commit(false));
    inp.addEventListener('change', () => commit(true));
    rst.addEventListener('click', (ev) => {
      ev?.stopPropagation?.(); if (tm) { clearTimeout(tm); tm = null; } inp.value = '';
      if (typeof ctx.saveSetting === 'function') ctx.saveSetting('homePromptPrefix', '');
      if (typeof row.__extResync === 'function') row.__extResync();
    });
    wrap.appendChild(inp); wrap.appendChild(rst);
    row = createExtRowShell(doc, 'homePromptPrefix', anchorRow, false, wrap);
    row.__extInp = inp; row.__extRst = rst;
    return row;
  }

  function ensureIgnoreRmRow(rootEl, doc, ctx) {
    return ensureSwitchRow(rootEl, doc, 'ignoreReducedMotion', 'motionLevel', (val, row) => {
      applyIgnoreRm(ctx.win, doc, val);
      if (typeof ctx.saveSetting === 'function') ctx.saveSetting('ignoreReducedMotion', val);
      if (typeof row.__extResync === 'function') row.__extResync();
    });
  }

  function ensureHomeGlowRow(rootEl, doc, ctx) {
    return ensureSwitchRow(rootEl, doc, 'homeGlow', 'homeRipple', (val, row) => {
      if (typeof ctx.saveSetting === 'function') ctx.saveSetting('homeGlow', val);
      if (typeof row.__extResync === 'function') row.__extResync();
    });
  }

  function ensureProjectPartitionsRow(rootEl, doc, ctx) {
    return ensureSwitchRow(rootEl, doc, 'projectPartitions', 'sidebarNavFold', (val, row) => {
      if (typeof ctx.saveSetting === 'function') ctx.saveSetting('projectPartitions', val);
      if (typeof row.__extResync === 'function') row.__extResync();
    }, [['on', 'on'], ['off', 'off']]);
  }

  function ensurePrismDockRow(rootEl, doc, ctx) {
    return ensureSwitchRow(rootEl, doc, 'prismDock', 'contextMenu', (val, row) => {
      if (typeof ctx.saveSetting === 'function') ctx.saveSetting('prismDock', val);
      if (typeof row.__extResync === 'function') row.__extResync();
    }, [['on', 'on'], ['off', 'off']]);
  }

  function syncSwitchRow(row, key, val, dimmed, titleText, descText, extUi, resyncNow) {
    if (!row) return;
    row.__extResync = resyncNow;
    const tEl = qs(row, '[data-k="t"]'), dEl = qs(row, '[data-k="d"]');
    if (tEl && tEl.textContent !== titleText) tEl.textContent = titleText;
    if (dEl && dEl.textContent !== descText) dEl.textContent = descText;
    setDim(row, dimmed);
    const grp = qs(row, '.ag-cs-seg-group');
    if (!grp) return;
    sa(grp, 'data-switch-on', val ? '1' : '0');
    const btns = grp.querySelectorAll ? grp.querySelectorAll(`button[data-ag-cs-ext-key="${key}"]`) : [];
    for (let i = 0; i < btns.length; i++) {
      const b = btns[i], isOnBtn = ga(b, 'data-ag-cs-ext-role') === 'on';
      const lbl = isOnBtn ? (extUi.onLabel || 'On') : (extUi.offLabel || 'Off');
      if (b.textContent !== lbl) b.textContent = lbl;
      const act = isOnBtn === val;
      setBtnAct(b, act);
      b.tabIndex = act ? -1 : 0; sa(b, 'tabindex', act ? '-1' : '0');
    }
  }

  function ensureChatFontRow(rootEl, doc, ctx) {
    let row = qs(rootEl, '[data-ag-cs-row="chatFont"]');
    if (row) return row;
    const codeRow = qs(rootEl, '[data-ag-cs-row="codeFont"]');
    if (!codeRow || !codeRow.parentElement) return null;
    const sel = mk(doc, 'select', 'ag-cs-font-select');
    sa(sel, 'data-ag-cs-ext-select', 'chatFont');
    for (let i = 0; i < CHAT_FONT_MODES.length; i++) {
      const m = CHAT_FONT_MODES[i], opt = mk(doc, 'option');
      opt.value = m; sa(opt, 'value', m); sel.appendChild(opt);
    }
    const customUi = createCustomFontBox(doc, 'chat', ctx);
    customUi.box.__extRootEl = rootEl;
    row = createExtRowShell(doc, 'chatFont', codeRow, true, sel);
    sel.addEventListener('change', () => {
      const val = String(sel.value || 'default');
      applyLiveFontPreview(ctx.win, doc, { chatFont: val, chatFontCustom: String(customUi.inp.value || '') });
      if (typeof ctx.saveSetting === 'function') ctx.saveSetting('chatFont', val);
      if (typeof row.__extResync === 'function') row.__extResync();
    });
    row.appendChild(customUi.box);
    row.__extCustomUi = customUi;
    row.__extSelect = sel;
    return row;
  }

  function ensureCodeFontCustomExtension(rootEl, doc, ctx) {
    const codeRow = qs(rootEl, '[data-ag-cs-row="codeFont"]');
    if (!codeRow) return null;

    const grp = qs(codeRow, '.ag-cs-seg-group');
    let customBtn = grp ? qs(grp, 'button[data-ag-cs-code-custom="1"]') : null;
    if (grp && !customBtn) {
      customBtn = mk(doc, 'button', 'ag-cs-seg-btn data-[pressed]:bg-secondary data-[pressed]:text-foreground');
      customBtn.type = 'button';
      sa(customBtn, 'type', 'button');
      sa(customBtn, 'data-ag-cs-key', 'codeFont');
      sa(customBtn, 'data-ag-cs-val', '"custom"');
      sa(customBtn, 'data-ag-cs-code-custom', '1');
      sa(customBtn, 'data-ag-cs-ext-owned', '1');
      sa(customBtn, 'aria-pressed', 'false');
      customBtn.addEventListener('click', (ev) => {
        ev?.stopPropagation?.();
        const sibs = grp.querySelectorAll ? grp.querySelectorAll('button[data-ag-cs-key="codeFont"]') : [];
        for (let i = 0; i < sibs.length; i++) {
          const isCur = sibs[i] === customBtn;
          sibs[i].__agOn = isCur;
          setBtnAct(sibs[i], isCur);
        }
        const curCustom = String(codeRow.__extCustomUi?.inp?.value || '');
        applyLiveFontPreview(ctx.win, doc, { codeFont: 'custom', codeFontCustom: curCustom });
        if (typeof ctx.saveSetting === 'function') ctx.saveSetting('codeFont', 'custom');
        if (typeof codeRow.__extResync === 'function') codeRow.__extResync();
      });
      grp.appendChild(customBtn);
    }

    let customUi = codeRow.__extCustomUi || null;
    if (!customUi) {
      customUi = createCustomFontBox(doc, 'code', ctx);
      customUi.box.__extRootEl = rootEl;
      codeRow.appendChild(customUi.box);
      codeRow.__extCustomUi = customUi;
    }
    return { codeRow, customBtn, customUi };
  }

  function ensurePaletteSakuraExtension(rootEl, doc, ctx) {
    const paletteRow = qs(rootEl, '[data-ag-cs-row="palette"]');
    if (!paletteRow) return null;
    const grp = qs(paletteRow, '.ag-cs-seg-group');
    let sakuraBtn = grp ? qs(grp, 'button[data-ag-cs-palette-sakura="1"]') : null;
    if (grp && !sakuraBtn) {
      sakuraBtn = mk(doc, 'button', SEG_BTN_CLS);
      sakuraBtn.type = 'button'; sa(sakuraBtn, 'type', 'button');
      sa(sakuraBtn, 'data-ag-cs-key', 'palette'); sa(sakuraBtn, 'data-ag-cs-val', '"sakura"');
      sa(sakuraBtn, 'data-ag-cs-palette-sakura', '1'); sa(sakuraBtn, 'data-ag-cs-ext-owned', '1'); sa(sakuraBtn, 'aria-pressed', 'false');
      sakuraBtn.addEventListener('click', (ev) => {
        ev?.stopPropagation?.();
        const sibs = grp.querySelectorAll ? grp.querySelectorAll('button[data-ag-cs-key="palette"]') : [];
        for (let i = 0; i < sibs.length; i++) {
          const isCur = sibs[i] === sakuraBtn; sibs[i].__agOn = isCur;
          setBtnAct(sibs[i], isCur);
        }
        if (typeof ctx.saveSetting === 'function') ctx.saveSetting('palette', 'sakura');
        if (typeof paletteRow.__extResync === 'function') paletteRow.__extResync();
      });
      grp.appendChild(sakuraBtn);
    }
    return { paletteRow, sakuraBtn };
  }

  function ensureTelemetryQuotaModeRow(rootEl, doc, ctx) {
    let row = qs(rootEl, '[data-ag-cs-row="telemetryQuotaMode"]');
    if (row) return row;
    const telRow = qs(rootEl, '[data-ag-cs-row="telemetryModule"]');
    if (!telRow || !telRow.parentElement) return null;
    const grp = mk(doc, 'div', 'ag-cs-seg-group');
    sa(grp, 'role', 'group');
    row = createExtRowShell(doc, 'telemetryQuotaMode', telRow, false, grp);
    for (let i = 0; i < QUOTA_MODES.length; i++) {
      const val = QUOTA_MODES[i];
      const btn = mk(doc, 'button', SEG_BTN_CLS);
      btn.type = 'button'; sa(btn, 'type', 'button');
      sa(btn, 'data-ag-cs-ext-key', 'telemetryQuotaMode');
      sa(btn, 'data-ag-cs-ext-val', JSON.stringify(val));
      sa(btn, 'data-ag-cs-ext-qmode', val);
      btn.addEventListener('click', (ev) => {
        ev?.stopPropagation?.();
        applyTelQuota(ctx.win, doc, val);
        if (typeof ctx.saveSetting === 'function') ctx.saveSetting('telemetryQuotaMode', val);
        if (typeof row.__extResync === 'function') row.__extResync();
      });
      grp.appendChild(btn);
    }
    return row;
  }

  function sync(rootEl, rawCtx) {
    if (!rootEl || ga(rootEl, 'data-body-built') !== '1') return false;
    const doc = (rawCtx && rawCtx.doc) || rootEl.ownerDocument || (typeof document !== 'undefined' ? document : null);
    if (!doc) return false;
    const win = (rawCtx && rawCtx.win) || doc.defaultView || (typeof window !== 'undefined' ? window : G);
    const lang = (rawCtx && rawCtx.lang) || ga(rootEl, 'data-ag-cs-lang') || 'en';
    const extUi = getExtStrings(lang, rawCtx && rawCtx.ui);
    const ctx = Object.assign({}, rawCtx || {}, { doc, win, lang, ui: extUi });
    const runMut = typeof ctx.runGuardedMut === 'function' ? ctx.runGuardedMut : (fn) => fn();

    const rc = (k, d) => readLiveCfg(ctx, k, d);
    const rawPalette = String(rc('palette', 'obsidian') || 'obsidian');
    const palette = rawPalette === 'claude' ? 'warm' : rawPalette;
    const perfMode = normPerfMode(rc('performanceMode', 'balanced'));
    const rawIgRm = rc('ignoreReducedMotion', false);
    const ignoreRm = rawIgRm === true || rawIgRm === 'on' || rawIgRm === 'true';
    const motionOff = rc('motionLevel', 'ultra') === 'off';
    const homeLayoutVal = rc('homeLayout', 'studio');
    const homeLayoutOff = homeLayoutVal === 'off';
    const homePromptNonStudio = homeLayoutVal !== 'studio';
    const homePromptPrefix = String(rc('homePromptPrefix', '') || '');
    const homeGlow = rc('homeGlow', true) !== false;
    const chatFont = String(rc('chatFont', 'default') || 'default');
    const chatFontCustom = String(rc('chatFontCustom', '') || '');
    const codeFont = String(rc('codeFont', 'default') || 'default');
    const codeFontCustom = String(rc('codeFontCustom', '') || '');
    const telOff = rc('telemetryModule', 'auto') === 'off';
    const telQuotaMode = rc('telemetryQuotaMode', 'compact') === 'both' ? 'both' : 'compact';
    const rawPart = rc('projectPartitions', 'off');
    const partOn = rawPart === 'on' || rawPart === true;
    const rawDock = rc('prismDock', 'on');
    const dockOn = rawDock !== 'off' && rawDock !== false;

    const sumEl = qs(rootEl, '[data-ag-cs-fold-summary]');
    const sumCur = sumEl ? String(sumEl.textContent || '') : '';
    const sakLbl = extUi.optSakura || 'Sakura';
    const sumNeedsFix = palette === 'sakura' && sakLbl !== 'Sakura' && (sumCur === 'Sakura' || sumCur.startsWith('Sakura · '));
    const syncFoldSummary = () => { if (sumNeedsFix && sumEl) sumEl.textContent = sakLbl + sumCur.slice(6); };

    const extSig = `${lang}|${palette}|${perfMode}|${ignoreRm ? 1 : 0}|${motionOff ? 1 : 0}|${homeLayoutVal}|${homePromptPrefix}|${homeGlow ? 1 : 0}|${chatFont}|${chatFontCustom}|${codeFont}|${codeFontCustom}|${telOff ? 1 : 0}|${telQuotaMode}|${partOn ? 1 : 0}|${dockOn ? 1 : 0}`;
    if (
      rootEl.__extBeta4Sig === extSig &&
      (!qs(rootEl, '[data-ag-cs-row="palette"]') || qs(rootEl, 'button[data-ag-cs-palette-sakura="1"]')) &&
      (!qs(rootEl, '[data-ag-cs-row="homeLayout"]') || qs(rootEl, '[data-ag-cs-row="homePromptPrefix"]')) &&
      qs(rootEl, '[data-ag-cs-row="performanceMode"]') &&
      qs(rootEl, '[data-ag-cs-row="ignoreReducedMotion"]') &&
      (!qs(rootEl, '[data-ag-cs-row="homeRipple"]') || qs(rootEl, '[data-ag-cs-row="homeGlow"]')) &&
      qs(rootEl, '[data-ag-cs-row="chatFont"]') &&
      qs(rootEl, 'button[data-ag-cs-code-custom="1"]') &&
      (!qs(rootEl, '[data-ag-cs-row="telemetryModule"]') || qs(rootEl, '[data-ag-cs-row="telemetryQuotaMode"]')) &&
      (!qs(rootEl, '[data-ag-cs-row="sidebarNavFold"]') || qs(rootEl, '[data-ag-cs-row="projectPartitions"]')) &&
      (!qs(rootEl, '[data-ag-cs-row="contextMenu"]') || qs(rootEl, '[data-ag-cs-row="prismDock"]'))
    ) {
      if (sumNeedsFix) runMut(syncFoldSummary);
      return true;
    }

    const resyncNow = () => { rootEl.__extBeta4Sig = ''; sync(rootEl, rawCtx); };

    runMut(() => {
      ensureStyle(doc);
      ensureLocalFontDatalist(doc, rootEl);
      syncFoldSummary();

      // 0a. 配色方案扩展「樱花」选项按钮（不挤占 settings-panel.js 棘轮）
      const palExt = ensurePaletteSakuraExtension(rootEl, doc, ctx);
      if (palExt) {
        palExt.paletteRow.__extResync = resyncNow;
        if (palExt.sakuraBtn) {
          const lbl = extUi.optSakura || 'Sakura';
          if (palExt.sakuraBtn.textContent !== lbl) palExt.sakuraBtn.textContent = lbl;
          const act = palette === 'sakura';
          palExt.sakuraBtn.__agOn = act;
          setBtnAct(palExt.sakuraBtn, act);
        }
      }

      // 0. 无损性能模式分段选择器（动效区顶部，不改写动效/波纹/宠物设置）
      const perfRow = ensurePerformanceModeRow(rootEl, doc, ctx);
      if (perfRow) {
        perfRow.__extResync = resyncNow;
        const tEl = qs(perfRow, '[data-k="t"]');
        const dEl = qs(perfRow, '[data-k="d"]');
        if (tEl && tEl.textContent !== extUi.setPerformanceModeTitle) tEl.textContent = extUi.setPerformanceModeTitle || 'Performance Mode';
        if (dEl && dEl.textContent !== extUi.setPerformanceModeDesc) dEl.textContent = extUi.setPerformanceModeDesc || '';
        const grp = qs(perfRow, '.ag-cs-seg-group');
        if (grp) {
          const btns = grp.querySelectorAll ? grp.querySelectorAll('button[data-ag-cs-ext-key="performanceMode"]') : [];
          for (let i = 0; i < btns.length; i++) {
            const b = btns[i];
            const val = ga(b, 'data-ag-cs-ext-perf') || 'balanced';
            const optKey = PERF_MODE_OPT_KEYS[val];
            const lbl = (optKey && extUi[optKey]) || val;
            if (b.textContent !== lbl) b.textContent = lbl;
            const act = val === perfMode;
            setBtnAct(b, act);
          }
        }
      }

      // 1. 忽略系统减弱动效开关（动效区）与首页底部光晕独立开关（紧随 homeRipple）
      syncSwitchRow(ensureIgnoreRmRow(rootEl, doc, ctx), 'ignoreReducedMotion', ignoreRm, motionOff, extUi.setIgnoreReducedMotionTitle || 'Ignore System Reduced Motion', extUi.setIgnoreReducedMotionDesc || '', extUi, resyncNow);
      syncSwitchRow(ensureHomeGlowRow(rootEl, doc, ctx), 'homeGlow', homeGlow, motionOff || homeLayoutOff, extUi.setHomeGlowTitle || 'Home Horizon Glow', extUi.setHomeGlowDesc || '', extUi, resyncNow);
      syncSwitchRow(ensureProjectPartitionsRow(rootEl, doc, ctx), 'projectPartitions', partOn, false, extUi.setProjectPartitionsLabel || 'Project Partitions', extUi.setProjectPartitionsDesc || '', extUi, resyncNow);
      syncSwitchRow(ensurePrismDockRow(rootEl, doc, ctx), 'prismDock', dockOn, false, extUi.setPrismDockTitle || 'Right-Hand Prism Dock', extUi.setPrismDockDesc || '', extUi, resyncNow);
      const hpRow = ensureHomePromptRow(rootEl, doc, ctx);
      if (hpRow) {
        hpRow.__extResync = resyncNow;
        const tE = qs(hpRow, '[data-k="t"]'), dE = qs(hpRow, '[data-k="d"]');
        if (tE && tE.textContent !== extUi.setHomePromptPrefixTitle) tE.textContent = extUi.setHomePromptPrefixTitle || 'Home Prompt Prefix';
        if (dE && dE.textContent !== extUi.setHomePromptPrefixDesc) dE.textContent = extUi.setHomePromptPrefixDesc || '';
        setDim(hpRow, homePromptNonStudio);
        if (hpRow.__extInp && doc.activeElement !== hpRow.__extInp && hpRow.__extInp.value !== homePromptPrefix) hpRow.__extInp.value = homePromptPrefix;
        if (hpRow.__extRst) hpRow.__extRst.textContent = extUi.btnResetFontDefault || 'Reset Default';
      }

      // 2. 会话正文字体（字体/排版区）
      const chatRow = ensureChatFontRow(rootEl, doc, ctx);
      if (chatRow) {
        chatRow.__extResync = resyncNow;
        const tEl = qs(chatRow, '[data-k="t"]');
        const dEl = qs(chatRow, '[data-k="d"]');
        if (tEl && tEl.textContent !== extUi.setChatFontTitle) tEl.textContent = extUi.setChatFontTitle || 'Chat Body Font';
        if (dEl && dEl.textContent !== extUi.setChatFontDesc) dEl.textContent = extUi.setChatFontDesc || '';

        const sel = chatRow.__extSelect;
        if (sel) {
          const opts = sel.children || [];
          for (let i = 0; i < opts.length; i++) {
            const opt = opts[i];
            const key = CHAT_FONT_OPT_KEYS[opt.value];
            const lbl = (key && extUi[key]) || opt.value;
            if (opt.textContent !== lbl) opt.textContent = lbl;
          }
          const safeMode = CHAT_FONT_MODES.includes(chatFont) ? chatFont : 'default';
          if (sel.value !== safeMode) sel.value = safeMode;
        }

        const cUi = chatRow.__extCustomUi;
        if (cUi) {
          cUi.box.__extStrings = extUi;
          cUi.box.__extResync = resyncNow;
          const showCustom = chatFont === 'custom';
          cUi.box.hidden = !showCustom;
          if (showCustom) ra(cUi.box, 'hidden');
          else sa(cUi.box, 'hidden', '');
          if (cUi.box.style) cUi.box.style.display = showCustom ? 'flex' : 'none';
          if (doc.activeElement !== cUi.inp && cUi.inp.value !== chatFontCustom) {
            cUi.inp.value = chatFontCustom;
          }
          sa(cUi.inp, 'placeholder', extUi.chatFontCustomPlaceholder || 'Font family names, comma-separated');
          cUi.loadBtn.textContent = extUi.btnLoadLocalFonts || 'Load Local Fonts';
          cUi.resetBtn.textContent = extUi.btnResetFontDefault || 'Reset Default';
        }
      }

      // 3. 代码等宽字体扩展「自定义」选项与输入框
      const codeExt = ensureCodeFontCustomExtension(rootEl, doc, ctx);
      if (codeExt) {
        codeExt.codeRow.__extResync = resyncNow;
        if (codeExt.customBtn) {
          const lbl = extUi.optFontCustom || 'Custom';
          if (codeExt.customBtn.textContent !== lbl) codeExt.customBtn.textContent = lbl;
          const act = codeFont === 'custom';
          setBtnAct(codeExt.customBtn, act);
        }
        const cUi = codeExt.customUi;
        if (cUi) {
          cUi.box.__extStrings = extUi;
          cUi.box.__extResync = resyncNow;
          const showCustom = codeFont === 'custom';
          cUi.box.hidden = !showCustom;
          if (showCustom) ra(cUi.box, 'hidden');
          else sa(cUi.box, 'hidden', '');
          if (cUi.box.style) cUi.box.style.display = showCustom ? 'flex' : 'none';
          if (doc.activeElement !== cUi.inp && cUi.inp.value !== codeFontCustom) {
            cUi.inp.value = codeFontCustom;
          }
          sa(cUi.inp, 'placeholder', extUi.codeFontCustomPlaceholder || 'Monospace font families, comma-separated');
          cUi.loadBtn.textContent = extUi.btnLoadLocalFonts || 'Load Local Fonts';
          cUi.resetBtn.textContent = extUi.btnResetFontDefault || 'Reset Default';
        }
      }

      // 4. 底栏配额显示模式（模块区，紧随 telemetryModule 下方）
      const qmRow = ensureTelemetryQuotaModeRow(rootEl, doc, ctx);
      if (qmRow) {
        qmRow.__extResync = resyncNow;
        const tEl = qs(qmRow, '[data-k="t"]');
        const dEl = qs(qmRow, '[data-k="d"]');
        if (tEl && tEl.textContent !== extUi.setTelemetryQuotaModeTitle) tEl.textContent = extUi.setTelemetryQuotaModeTitle || 'Footer Quota Display';
        if (dEl && dEl.textContent !== extUi.setTelemetryQuotaModeDesc) dEl.textContent = extUi.setTelemetryQuotaModeDesc || '';
        setDim(qmRow, telOff);
        const grp = qs(qmRow, '.ag-cs-seg-group');
        if (grp) {
          const btns = grp.querySelectorAll ? grp.querySelectorAll('button[data-ag-cs-ext-key="telemetryQuotaMode"]') : [];
          for (let i = 0; i < btns.length; i++) {
            const b = btns[i];
            const val = ga(b, 'data-ag-cs-ext-qmode') || 'compact';
            const optKey = QUOTA_MODE_OPT_KEYS[val];
            const lbl = (optKey && extUi[optKey]) || val;
            if (b.textContent !== lbl) b.textContent = lbl;
            setBtnAct(b, val === telQuotaMode);
          }
        }
      }
    });

    const prevVals = rootEl.__extBeta4Vals;
    if (prevVals) {
      if (prevVals.perfMode !== perfMode) applyPerfMode(win, doc, perfMode);
      if (prevVals.ignoreRm !== ignoreRm) applyIgnoreRm(win, doc, ignoreRm);
      if (prevVals.chatFont !== chatFont || prevVals.chatFontCustom !== chatFontCustom || prevVals.codeFont !== codeFont || prevVals.codeFontCustom !== codeFontCustom) {
        applyLiveFontPreview(win, doc, { chatFont, chatFontCustom, codeFont, codeFontCustom });
      }
      if (prevVals.telQuotaMode !== telQuotaMode) applyTelQuota(win, doc, telQuotaMode);
    }

    rootEl.__extBeta4Sig = extSig;
    rootEl.__extBeta4Vals = { palette, perfMode, ignoreRm, chatFont, chatFontCustom, codeFont, codeFontCustom, telQuotaMode };
    return true;
  }

  function dispose(docOverride) {
    const doc = docOverride || (typeof document !== 'undefined' ? document : null);
    if (!doc) return;
    try { doc.getElementById?.(STYLE_ID)?.remove?.(); } catch {}
    try { doc.getElementById?.(DATALIST_ID)?.remove?.(); } catch {}
    try { doc.querySelectorAll?.('[data-ag-cs-ext-owned="1"], [data-ag-cs-ext-custom]')?.forEach?.((n) => n.remove?.()); } catch {}
  }

  function hookSettingsPanelSummary(api) {
    const orig = api && api.mountOrSyncSettingsSection;
    if (typeof orig !== 'function' || orig.__agExtSakuraWrapped) return;
    const wrapped = (ctx) => {
      if (!ctx || typeof ctx.uiText !== 'function') return orig(ctx);
      const origUiText = ctx.uiText;
      const uiText = (l) => {
        const base = origUiText(l);
        if (!base || typeof base !== 'object' || base.optSakura) return base;
        const s = getExtStrings(l, null).optSakura;
        return s ? Object.assign({}, base, { optSakura: s }) : base;
      };
      return orig(Object.assign({}, ctx, { uiText }));
    };
    wrapped.__agExtSakuraWrapped = true;
    api.mountOrSyncSettingsSection = wrapped;
  }
  hookSettingsPanelSummary(G.__agPrismSettingsPanel || (typeof window !== 'undefined' ? window.__agPrismSettingsPanel : null));

  return { STYLE_ID, DATALIST_ID, PERF_MODES, QUOTA_MODES, CHAT_FONT_MODES, sync, dispose };
});
