// EFRA CUSTOM UI - Channel 20 EFRA Dock Icons & 6-Tab Builder (0 innerHTML)
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const NS = 'http://www.w3.org/2000/svg';
  const isF = (v) => typeof v === 'function';
  const ICONS = Object.freeze({
    prism: 'M12 4.2L3.2 19.8h17.6L12 4.2z|M12 4.2v15.6|M7.6 12h8.8',
    moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
    sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z|M12 2v2|M12 20v2|M4.9 4.9l1.4 1.4|M17.7 17.7l1.4 1.4|M2 12h2|M20 12h2|M6.3 17.7l-1.4 1.4|M19.1 4.9l-1.4 1.4',
    pin: 'M12 17v5|M9 11V4h6v7l2 2v2H7v-2l2-2z',
    peek: 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z|M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    close: 'M18 6L6 18|M6 6l12 12',
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z|M21 21l-4.35-4.35',
    appearance: 'M12 3a9 9 0 1 0 0 18 2.5 2.5 0 0 0 2.5-2.5c0-.6-.2-1.1-.6-1.5-.4-.4-.6-.9-.6-1.5a2 2 0 0 1 2-2H17a4 4 0 0 0 4-4c0-4.4-4-7.5-9-7.5z|M7.5 10.5h.01|M12 7.5h.01|M16.5 10.5h.01|M8.5 14.5h.01',
    wallpaper: 'M3 5h18v14H3z|M8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z|M21 15l-5-5L5 19',
    workspace: 'M3 4h18v16H3z|M9 4v16|M9 12h12',
    mascot: 'M12 19c4.5 0 7-2.6 7-6s-2.5-6-7-6-7 2.6-7 6 2.5 6 7 6z|M9.5 12h.01|M14.5 12h.01|M5 10L3 7|M19 10l2-3',
    ai: 'M12 3l1.8 4.8L19 9.5l-4.2 2.9L16 18l-4-2.8L8 18l1.2-5.6L5 9.5l5.2-1.7L12 3z',
    system: 'M4 7h16|M4 17h16|M9 4v6|M15 14v6',
  });

  function el(doc, tag, cls, text) {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function svgIcon(doc, name, size) {
    const z = size || 16;
    const g = isF(doc.createElementNS) ? doc.createElementNS(NS, 'svg') : doc.createElement('svg');
    const attrs = { viewBox: '0 0 24 24', width: z, height: z, fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' };
    for (const [k, v] of Object.entries(attrs)) g.setAttribute(k, String(v));
    for (const d of (ICONS[name] || ICONS.prism).split('|')) {
      const p = isF(doc.createElementNS) ? doc.createElementNS(NS, 'path') : doc.createElement('path');
      p.setAttribute('d', d);
      g.appendChild(p);
    }
    return g;
  }

  function decodeMascotCounts(raw) {
    const s = String(raw || '').trim();
    if (!s || s === 'off') return { c: 0, k: 0, d: 0, w: 0, m: false };
    if (s === 'crab' || s === 'dual') return { c: 1, k: 1, d: 0, w: 0, m: false };
    if (s === 'minis') return { c: 1, k: 1, d: 0, w: 0, m: true };
    if (s === 'quad') return { c: 1, k: 1, d: 1, w: 1, m: false };
    if (s === 'quad-minis') return { c: 1, k: 1, d: 1, w: 1, m: true };
    const out = { c: 0, k: 0, d: 0, w: 0, m: s.endsWith('+m') };
    const body = s.slice(2).replace(/\+m$/, '');
    for (const tok of body.split(',')) {
      if (tok.length === 2 && tok[0] in out) out[tok[0]] = Number(tok[1]) > 0 ? 1 : 0;
    }
    return out;
  }

  function encodeMascotCounts(o) {
    const c = o.c ? 1 : 0, k = o.k ? 1 : 0, d = o.d ? 1 : 0, w = o.w ? 1 : 0, m = Boolean(o.m);
    if (!c && !k && !d && !w && !m) return 'off';
    if (c && k && !d && !w) return m ? 'minis' : 'crab';
    if (c && k && d && w) return m ? 'quad-minis' : 'quad';
    const parts = [];
    if (c) parts.push('c1');
    if (k) parts.push('k1');
    if (d) parts.push('d1');
    if (w) parts.push('w1');
    return 'r:' + parts.join(',') + (m ? '+m' : '');
  }

  function buildDockTabs(ctx) {
    const { doc, save, saveBatch, getCfg, getStrings, getWpState, wpAction, showToast, resetAllDefaults, buildSafeExportJson } = ctx;
    const panes = {};
    const rows = [];
    const cards = [];
    const headers = [];
    const syncers = [];

    const addSec = (pane, titleKey, subKey) => {
      const box = el(doc, 'div', 'dock-sec-hdr');
      const tEl = el(doc, 'h4', 'dock-sec-title', '');
      const sEl = subKey ? el(doc, 'p', 'dock-sec-sub', '') : null;
      box.appendChild(tEl);
      if (sEl) box.appendChild(sEl);
      pane.appendChild(box);
      const card = el(doc, 'div', 'dock-card');
      pane.appendChild(card);
      const item = { box, card, titleKey, subKey, tEl, sEl };
      headers.push(item);
      cards.push({ card, pane });
      syncers.push((s) => {
        tEl.textContent = s[titleKey] || titleKey;
        if (sEl && subKey) sEl.textContent = s[subKey] || '';
      });
      return card;
    };

    const regRow = (rowEl, card, pane, keysFn) => {
      rowEl.dataset.dockSearch = '';
      rows.push({ rowEl, card, pane, keysFn });
      syncers.push((s) => {
        rowEl.dataset.dockSearch = String(keysFn(s) || '').toLowerCase();
      });
      return rowEl;
    };

    const mkSeg = (card, pane, cfgKey, labelKey, opts, opts2) => {
      const row = el(doc, 'div', 'dock-row');
      row.dataset.dockKey = cfgKey;
      const top = el(doc, 'div');
      const lbl = el(doc, 'div', 'dock-lbl');
      top.appendChild(lbl);
      const sub = opts2?.descKey ? el(doc, 'div', 'dock-sub') : null;
      if (sub) top.appendChild(sub);
      const seg = el(doc, 'div', 'dock-seg');
      seg.setAttribute('role', 'group');
      const btns = [];
      for (const [val, i18nKey] of opts) {
        const b = el(doc, 'button', 'dock-seg-btn');
        b.type = 'button';
        b.setAttribute('data-dock-opt', String(val));
        b.addEventListener('click', () => { save(cfgKey, val); });
        seg.appendChild(b);
        btns.push([b, val, i18nKey]);
      }
      row.appendChild(top);
      row.appendChild(seg);
      card.appendChild(row);
      regRow(row, card, pane, (s) => [cfgKey, s[labelKey], ...btns.map((x) => s[x[2]] || x[1])].join(' '));
      syncers.push((s, cfg) => {
        lbl.textContent = s[labelKey] || labelKey;
        if (sub) sub.textContent = s[opts2.descKey] || '';
        const cur = cfg?.[cfgKey];
        const normCur = cfgKey === 'palette' && cur === 'claude' ? 'warm' : cur;
        for (const [b, val, i18nKey] of btns) {
          b.textContent = s[i18nKey] || String(val);
          b.setAttribute('aria-pressed', String(normCur === val || String(normCur) === String(val)));
        }
        if (isF(opts2?.dimIf)) row.setAttribute('data-dim', opts2.dimIf(cfg) ? '1' : '0');
      });
      return row;
    };

    const mkSwitch = (doc2, onClick) => {
      const b = el(doc2, 'button', 'dock-switch');
      b.type = 'button';
      b.setAttribute('role', 'switch');
      b.setAttribute('aria-checked', 'false');
      b.appendChild(el(doc2, 'span', 'dock-switch-knob'));
      b.addEventListener('click', (ev) => { ev?.stopPropagation?.(); onClick(); });
      return b;
    };

    const mkBoolRow = (card, pane, cfgKey, labelKey, opts2) => {
      const row = el(doc, 'div', 'dock-row dock-row-inline');
      row.dataset.dockKey = cfgKey;
      const left = el(doc, 'div');
      const lbl = el(doc, 'div', 'dock-lbl');
      const sub = opts2?.descKey ? el(doc, 'div', 'dock-sub') : null;
      left.appendChild(lbl);
      if (sub) left.appendChild(sub);
      const isOn = (cfg) => {
        const v = cfg?.[cfgKey];
        return opts2?.onVal !== undefined ? v === opts2.onVal || v === true : v !== false && v !== 'off';
      };
      const sw = mkSwitch(doc, () => {
        const nextOn = !isOn(getCfg());
        if (opts2?.onVal !== undefined) save(cfgKey, nextOn ? opts2.onVal : opts2.offVal);
        else save(cfgKey, nextOn);
      });
      row.appendChild(left);
      row.appendChild(sw);
      card.appendChild(row);
      regRow(row, card, pane, (s) => `${cfgKey} ${s[labelKey] || ''}`);
      syncers.push((s, cfg) => {
        lbl.textContent = s[labelKey] || labelKey;
        if (sub) sub.textContent = s[opts2.descKey] || '';
        sw.setAttribute('aria-checked', isOn(cfg) ? 'true' : 'false');
        if (isF(opts2?.dimIf)) row.setAttribute('data-dim', opts2.dimIf(cfg) ? '1' : '0');
      });
      return row;
    };

    const mkTextRow = (card, pane, cfgKey, labelKey, phKey, opts2) => {
      const row = el(doc, 'div', 'dock-row');
      row.dataset.dockKey = cfgKey;
      const top = el(doc, 'div');
      const lbl = el(doc, 'div', 'dock-lbl');
      const sub = opts2?.descKey ? el(doc, 'div', 'dock-sub') : null;
      top.appendChild(lbl);
      if (sub) top.appendChild(sub);
      const box = el(doc, 'div', 'dock-inp-row');
      const inp = el(doc, 'input', 'dock-inp');
      inp.type = 'text';
      inp.maxLength = 160;
      inp.setAttribute('data-dock-input', cfgKey);
      const rst = el(doc, 'button', 'dock-btn');
      rst.type = 'button';
      rst.setAttribute('data-dock-reset', cfgKey);
      let tm = null;
      const commit = (imm) => {
        const val = String(inp.value ?? '').replace(/[\0\r\n]/g, '').slice(0, 160);
        if (inp.value !== val) inp.value = val;
        if (tm) { clearTimeout(tm); tm = null; }
        const push = () => save(cfgKey, val);
        if (imm) push();
        else tm = setTimeout(push, 200);
      };
      inp.addEventListener('input', () => commit(false));
      inp.addEventListener('change', () => commit(true));
      rst.addEventListener('click', () => {
        if (tm) { clearTimeout(tm); tm = null; }
        inp.value = '';
        save(cfgKey, '');
      });
      box.appendChild(inp);
      box.appendChild(rst);
      row.appendChild(top);
      row.appendChild(box);
      card.appendChild(row);
      regRow(row, card, pane, (s) => `${cfgKey} ${s[labelKey] || ''} ${s[opts2?.descKey] || ''}`);
      syncers.push((s, cfg) => {
        lbl.textContent = s[labelKey] || labelKey;
        if (sub) sub.textContent = s[opts2.descKey] || '';
        rst.textContent = s.btnReset || 'Reset';
        inp.placeholder = opts2?.literalPh || s[phKey] || '';
        const focused = doc.activeElement === inp || doc.defaultView?.document?.activeElement === inp;
        if (!focused && inp.value !== String(cfg?.[cfgKey] ?? '')) inp.value = String(cfg?.[cfgKey] ?? '');
        if (isF(opts2?.showIf)) row.hidden = !opts2.showIf(cfg);
        if (isF(opts2?.dimIf)) row.setAttribute('data-dim', opts2.dimIf(cfg) ? '1' : '0');
      });
      return row;
    };

    const mkTabPane = (id) => {
      const p = el(doc, 'div', 'dock-pane');
      p.setAttribute('data-dock-pane', id);
      p.hidden = true;
      panes[id] = p;
      return p;
    };

    // 1. Appearance Tab
    const pApp = mkTabPane('appearance');
    const cPre = addSec(pApp, 'secPresets');
    const preRow = el(doc, 'div', 'dock-row');
    const preSeg = el(doc, 'div', 'dock-seg');
    const PRESETS = [
      ['presetUltra', { motionLevel: 'ultra', targetFps: '180', homeRipple: true, homeGlow: true, sidebarCompact: false, smoothCaret: true, ambientIntensity: '100' }],
      ['presetFocus', { motionLevel: 'subtle', targetFps: '120', homeRipple: false, homeGlow: false, convRipple: 'off', sidebarCompact: true, smoothCaret: true, ambientIntensity: '35' }],
      ['presetEco', { motionLevel: 'off', targetFps: '60', homeRipple: false, homeGlow: false, convRipple: 'off', mascot: 'off', sidebarCompact: false, smoothCaret: false, ambientIntensity: '0' }],
    ];
    const preBtns = PRESETS.map(([k, patch]) => {
      const b = el(doc, 'button', 'dock-preset-btn');
      b.type = 'button';
      b.addEventListener('click', () => saveBatch(patch));
      preSeg.appendChild(b);
      return [b, k];
    });
    preRow.appendChild(preSeg);
    cPre.appendChild(preRow);
    const ddr4Ext = G.__agPrismDockDdr4;
    const winRef = doc.defaultView || G;
    const vbCard = ddr4Ext?.buildVibeCard ? ddr4Ext.buildVibeCard(doc, winRef, { getCfg, saveBatch }) : null;
    if (vbCard?.el) cPre.appendChild(vbCard.el);
    regRow(preRow, cPre, pApp, (s) => preBtns.map((x) => s[x[1]]).join(' '));
    syncers.push((s) => { for (const [b, k] of preBtns) b.textContent = s[k] || k; });

    const cTheme = addSec(pApp, 'secTheme');
    mkSeg(cTheme, pApp, 'palette', 'lblPalette', [['obsidian', 'optObsidian'], ['warm', 'optWarm'], ['hacker', 'optHacker'], ['sakura', 'optSakura'], ['calm-water', 'optCalmWater'], ['host', 'optHost']]);
    mkSeg(cTheme, pApp, 'lightPreset', 'lblLightPreset', [['crystal', 'optCrystal'], ['alabaster', 'optAlabaster']]);
    mkSeg(cTheme, pApp, 'language', 'lblLang', [['auto', 'optAuto'], ['en', 'English'], ['zh-CN', '简体中文'], ['zh-TW', '繁體中文'], ['ja', '日本語'], ['ko', '한국어'], ['es', 'Espanol'], ['fr', 'Francais'], ['de', 'Deutsch'], ['tr', 'Turkce']]);
    mkSeg(cTheme, pApp, 'hostLocalization', 'lblHostI18n', [['auto', 'optAuto'], ['on', 'optOn'], ['off', 'optOff']]);

    const cHome = addSec(pApp, 'secHome');
    mkSeg(cHome, pApp, 'homeLayout', 'lblHomeLayout', [['studio', 'optStudio'], ['classic', 'optClassic'], ['off', 'optOff']]);
    mkTextRow(cHome, pApp, 'homePromptPrefix', 'lblHomePrefix', 'lblHomePrefix', { descKey: 'descHomePrefix', literalPh: 'efra@harness:~$ ', dimIf: (c) => c?.homeLayout !== 'studio' });
    mkBoolRow(cHome, pApp, 'homeRipple', 'lblHomeRipple');
    mkBoolRow(cHome, pApp, 'homeGlow', 'lblHomeGlow');

    const cOpt = addSec(pApp, 'secOptics');
    mkSeg(cOpt, pApp, 'darkAura', 'lblDarkAura', [['subtle', 'optSubtle'], ['balanced', 'optBalanced'], ['vivid', 'optVivid']]);
    mkSeg(cOpt, pApp, 'darkAuraStyle', 'lblDarkAuraStyle', [['prism', 'optPrism'], ['neon', 'optNeon']]);
    mkSeg(cOpt, pApp, 'convRipple', 'lblConvRipple', [['off', 'optOff'], ['subtle', 'optSubtle'], ['medium', 'optMedium'], ['full', 'optFull']]);
    mkSeg(cOpt, pApp, 'accentTone', 'lblAccent', [['follow', 'optFollow'], ['cobalt', 'optCobalt'], ['iris', 'optIris'], ['amber', 'optAmber'], ['mono', 'optMono']]);
    mkSeg(cOpt, pApp, 'cornerStyle', 'lblCorner', [['sharp', 'optSharp'], ['balanced', 'optBalanced'], ['soft', 'optSoft']]);
    mkSeg(cOpt, pApp, 'ambientIntensity', 'lblAmbient', [['0', 'optOff'], ['35', 'optSubtle'], ['70', 'optBalanced'], ['100', 'optFull']]);
    mkSeg(cOpt, pApp, 'logoInk', 'lblLogoInk', [['accent', 'lblAccent'], ['foreground', 'optFg']]);
    mkSeg(cOpt, pApp, 'performanceMode', 'lblPerfMode', [['balanced', 'optBalanced'], ['performance', 'optPerfEco'], ['quality', 'optQuality']]);
    mkSeg(cOpt, pApp, 'motionLevel', 'lblMotion', [['off', 'optOff'], ['subtle', 'optSubtle'], ['standard', 'optStandard'], ['ultra', 'optFull']]);
    mkBoolRow(cOpt, pApp, 'ignoreReducedMotion', 'lblIgnoreRm');
    mkSeg(cOpt, pApp, 'targetFps', 'lblFps', [['60', '60'], ['120', '120'], ['180', '180'], ['native', 'optHost']]);

    const cTypo = addSec(pApp, 'secTypo');
    mkSeg(cTypo, pApp, 'chatFont', 'lblChatFont', [['default', 'optDefault'], ['system-sans', 'System'], ['noto-sans', 'Noto'], ['inter', 'Inter'], ['harmony', 'Harmony'], ['custom', 'optCustom']]);
    mkTextRow(cTypo, pApp, 'chatFontCustom', 'lblChatFont', 'phChatCustom', { showIf: (c) => c?.chatFont === 'custom' });
    mkSeg(cTypo, pApp, 'codeFont', 'lblCodeFont', [['default', 'optDefault'], ['jetbrains', 'JetBrains'], ['cascadia', 'Cascadia'], ['sfmono', 'SF Mono'], ['custom', 'optCustom']]);
    mkTextRow(cTypo, pApp, 'codeFontCustom', 'lblCodeFont', 'phCodeCustom', { showIf: (c) => c?.codeFont === 'custom' });
    mkBoolRow(cTypo, pApp, 'codeLigatures', 'lblLigatures');
    const panelsExt = G.__agPrismDockPanels;
    const wbFont = panelsExt?.buildFontWorkbench ? panelsExt.buildFontWorkbench(doc, { lang: getCfg()?.language || 'en', getCfg, saveBatch }) : null;
    if (wbFont?.el) cTypo.appendChild(wbFont.el);

    // 2. Wallpaper Tab
    const pWp = mkTabPane('wallpaper');
    const cWp = addSec(pWp, 'tabWallpaper');
    const wpNotice = el(doc, 'div', 'dock-sub');
    const wpEnRow = el(doc, 'div', 'dock-row dock-row-inline');
    const wpEnLbl = el(doc, 'div', 'dock-lbl');
    const wpSw = mkSwitch(doc, () => { const st = getWpState(); wpAction('setEnabled', !st.enabled); });
    wpEnRow.appendChild(wpEnLbl);
    wpEnRow.appendChild(wpSw);
    cWp.appendChild(wpEnRow);
    cWp.appendChild(wpNotice);
    const wpPathRow = el(doc, 'div', 'dock-row');
    const wpActs = el(doc, 'div', 'dock-inp-row');
    const wpPick = el(doc, 'button', 'dock-btn'); wpPick.type = 'button';
    const wpApply = el(doc, 'button', 'dock-btn'); wpApply.type = 'button'; wpApply.setAttribute('data-tone', 'primary');
    const wpClear = el(doc, 'button', 'dock-btn'); wpClear.type = 'button';
    const wpInp = el(doc, 'input', 'dock-inp'); wpInp.type = 'text';
    wpPick.addEventListener('click', () => wpAction('pick'));
    wpApply.addEventListener('click', () => wpAction('apply', wpInp.value));
    wpClear.addEventListener('click', () => { wpInp.value = ''; wpAction('clear'); });
    const wpBtns = el(doc, 'div', 'dock-inp-row');
    wpBtns.appendChild(wpPick); wpBtns.appendChild(wpApply); wpBtns.appendChild(wpClear);
    wpActs.appendChild(wpInp);
    wpPathRow.appendChild(wpActs);
    wpPathRow.appendChild(wpBtns);
    cWp.appendChild(wpPathRow);
    const wpSliders = [['opacity', 'wpOpacity', 0, 1, 0.02, (v) => `${Math.round(v * 100)}%`], ['blurPx', 'wpBlur', 0, 24, 1, (v) => `${Math.round(v)} px`], ['dimOverlay', 'wpDim', 0, 0.85, 0.02, (v) => `${Math.round(v * 100)}%`], ['convOverlay', 'wpScrim', 0, 0.95, 0.02, (v) => `${Math.round(v * 100)}%`]].map(([k, lk, mn, mx, st, fmt]) => {
      const r = el(doc, 'div', 'dock-row');
      const h = el(doc, 'div', 'dock-slider-hdr'), l = el(doc, 'span'), v = el(doc, 'span');
      h.appendChild(l); h.appendChild(v);
      const sl = el(doc, 'input', 'dock-slider'); sl.type = 'range'; sl.min = String(mn); sl.max = String(mx); sl.step = String(st);
      sl.addEventListener('input', () => { v.textContent = fmt(Number(sl.value)); wpAction('preview', { [k]: Number(sl.value) }); });
      sl.addEventListener('change', () => { wpAction('patch', { [k]: Number(sl.value) }); });
      r.appendChild(h); r.appendChild(sl); cWp.appendChild(r);
      return [r, l, v, sl, k, lk, fmt];
    });
    const wpFitRow = el(doc, 'div', 'dock-row');
    const wpFitLbl = el(doc, 'div', 'dock-lbl'), wpFitSeg = el(doc, 'div', 'dock-seg');
    const wpCov = el(doc, 'button', 'dock-seg-btn'), wpCon = el(doc, 'button', 'dock-seg-btn');
    wpCov.type = 'button'; wpCon.type = 'button';
    wpCov.addEventListener('click', () => wpAction('patch', { fit: 'cover' }));
    wpCon.addEventListener('click', () => wpAction('patch', { fit: 'contain' }));
    wpFitSeg.appendChild(wpCov); wpFitSeg.appendChild(wpCon); wpFitRow.appendChild(wpFitLbl); wpFitRow.appendChild(wpFitSeg);
    cWp.appendChild(wpFitRow);
    const wpPauseRow = el(doc, 'div', 'dock-row dock-row-inline');
    const wpPauseLbl = el(doc, 'div', 'dock-lbl');
    const wpPauseSw = mkSwitch(doc, () => { wpAction('patch', { pauseOnBlur: !getWpState().pauseOnBlur }); });
    wpPauseRow.appendChild(wpPauseLbl); wpPauseRow.appendChild(wpPauseSw); cWp.appendChild(wpPauseRow);
    regRow(wpEnRow, cWp, pWp, (s) => `${s.tabWallpaper} ${s.wpEnable}`);
    syncers.push((s) => {
      const st = getWpState();
      wpEnLbl.textContent = s.wpEnable;
      wpSw.setAttribute('aria-checked', st.enabled ? 'true' : 'false');
      wpNotice.hidden = Boolean(st.bridgeOnline);
      wpNotice.textContent = s.wpHintOffline;
      wpPick.textContent = s.wpPick; wpApply.textContent = s.wpApply; wpClear.textContent = s.wpClear;
      wpInp.placeholder = s.wpPathPh;
      if (doc.activeElement !== wpInp && wpInp.value !== String(st.mediaPath || '')) wpInp.value = String(st.mediaPath || '');
      for (const [, l, v, sl, k, lk, fmt] of wpSliders) {
        const val = Number(st[k] ?? (k === 'convOverlay' ? 0.52 : k === 'opacity' ? 0.28 : 4));
        l.textContent = s[lk]; sl.value = String(val); v.textContent = fmt(val);
      }
      wpFitLbl.textContent = s.wpFit; wpCov.textContent = s.wpCover; wpCon.textContent = s.wpContain;
      wpCov.setAttribute('aria-pressed', String((st.fit || 'cover') === 'cover'));
      wpCon.setAttribute('aria-pressed', String(st.fit === 'contain'));
      wpPauseLbl.textContent = s.wpPauseBlur;
      wpPauseSw.setAttribute('aria-checked', st.pauseOnBlur !== false ? 'true' : 'false');
    });

    // 3. Workspace Tab
    const pWs = mkTabPane('workspace');
    const cTel = addSec(pWs, 'secComposerTelemetry');
    mkSeg(cTel, pWs, 'telemetryModule', 'lblTelMod', [['auto', 'optAuto'], ['on', 'optOn'], ['off', 'optOff']]);
    mkSeg(cTel, pWs, 'telemetryQuotaMode', 'lblTelQuota', [['compact', 'optCompact'], ['both', 'optBoth']], { dimIf: (c) => c?.telemetryModule === 'off' });
    mkBoolRow(cTel, pWs, 'telemetrySpeedCard', 'lblTelSpeedCard', { descKey: 'descTelSpeedCard', dimIf: (c) => c?.telemetryModule === 'off' });

    const METS = ['auto', 'five', 'week', 'speed', 'ttft', 'cache', 'tokens', 'context'];
    const MET_LBL = { auto: 'metAuto', five: 'metFive', week: 'metWeek', speed: 'metSpeed', ttft: 'metTtft', cache: 'metCache', tokens: 'metTokens', context: 'metContext' };
    const defMets = (q) => (q === 'both' ? ['five', 'week', 'speed', 'cache', 'context'] : ['auto', 'speed', 'cache', 'context']);
    const parseMets = (raw) => {
      const s = new Set(String(raw || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean));
      return METS.filter((k) => s.has(k));
    };
    const metRow = el(doc, 'div', 'dock-row');
    metRow.dataset.dockKey = 'telemetryMetrics';
    const metTop = el(doc, 'div');
    const metLbl = el(doc, 'div', 'dock-lbl');
    const metSub = el(doc, 'div', 'dock-sub');
    metTop.appendChild(metLbl); metTop.appendChild(metSub);
    const metWrap = el(doc, 'div', 'dock-metric-pills');
    const metBtns = METS.map((k) => {
      const b = el(doc, 'button', 'dock-metric-pill');
      b.type = 'button';
      b.setAttribute('data-metric', k);
      b.addEventListener('click', () => {
        const cfg = getCfg();
        const q = cfg?.telemetryQuotaMode === 'both' ? 'both' : 'compact';
        const cur = parseMets(cfg?.telemetryMetrics);
        const act = new Set(cur.length ? cur : defMets(q));
        if (act.has(k)) {
          if (act.size <= 1) return;
          act.delete(k);
        } else act.add(k);
        const next = METS.filter((x) => act.has(x));
        const def = defMets(q);
        const nv = next.length === def.length && next.every((x, i) => x === def[i]) ? '' : next.join(',');
        save('telemetryMetrics', nv);
      });
      metWrap.appendChild(b);
      return [b, k];
    });
    metRow.appendChild(metTop); metRow.appendChild(metWrap);
    cTel.appendChild(metRow);
    regRow(metRow, cTel, pWs, (s) => `telemetryMetrics ${s.lblTelMetrics} ${s.descTelMetrics}`);
    syncers.push((s, cfg) => {
      metLbl.textContent = s.lblTelMetrics || 'Bottom Bar Metrics';
      metSub.textContent = s.descTelMetrics || '';
      const q = cfg?.telemetryQuotaMode === 'both' ? 'both' : 'compact';
      const cur = parseMets(cfg?.telemetryMetrics);
      const act = new Set(cur.length ? cur : defMets(q));
      for (const [b, k] of metBtns) {
        b.textContent = s[MET_LBL[k]] || k;
        b.setAttribute('aria-pressed', act.has(k) ? 'true' : 'false');
      }
      metRow.setAttribute('data-dim', cfg?.telemetryModule === 'off' ? '1' : '0');
    });

    const ORDS = ['ctx', 'perf', 'quota'];
    const ORD_LBL = { ctx: 'ordCtx', perf: 'ordPerf', quota: 'ordQuota' };
    const parseOrd = (raw) => {
      const out = [];
      for (const t of String(raw || '').split(',').map((x) => x.trim().toLowerCase())) {
        if (ORDS.includes(t) && !out.includes(t)) out.push(t);
      }
      for (const k of ORDS) if (!out.includes(k)) out.push(k);
      return out;
    };
    const ordRow = el(doc, 'div', 'dock-row');
    ordRow.dataset.dockKey = 'telemetryCardOrder';
    const ordTop = el(doc, 'div');
    const ordLbl = el(doc, 'div', 'dock-lbl');
    const ordSub = el(doc, 'div', 'dock-sub');
    ordTop.appendChild(ordLbl); ordTop.appendChild(ordSub);
    const ordList = el(doc, 'div', 'dock-order-list');
    ordRow.appendChild(ordTop); ordRow.appendChild(ordList);
    cTel.appendChild(ordRow);
    regRow(ordRow, cTel, pWs, (s) => `telemetryCardOrder ${s.lblTelCardOrder} ${s.descTelCardOrder}`);
    syncers.push((s, cfg) => {
      ordLbl.textContent = s.lblTelCardOrder || 'Card Order';
      ordSub.textContent = s.descTelCardOrder || '';
      const cur = parseOrd(cfg?.telemetryCardOrder);
      while (ordList.firstChild) ordList.firstChild.remove();
      cur.forEach((id, i) => {
        const item = el(doc, 'div', 'dock-order-item');
        const meta = el(doc, 'div', 'dock-order-meta');
        meta.appendChild(el(doc, 'span', 'dock-order-idx', String(i + 1)));
        meta.appendChild(el(doc, 'span', '', s[ORD_LBL[id]] || id));
        const acts = el(doc, 'div', 'dock-order-acts');
        const mkMove = (dir, glyph, disabled) => {
          const btn = el(doc, 'button', 'dock-order-btn', glyph);
          btn.type = 'button';
          btn.disabled = disabled;
          btn.addEventListener('click', () => {
            const j = dir === 'up' ? i - 1 : i + 1;
            if (j < 0 || j >= cur.length) return;
            const nx = [...cur];
            [nx[i], nx[j]] = [nx[j], nx[i]];
            save('telemetryCardOrder', nx.every((x, idx) => x === ORDS[idx]) ? '' : nx.join(','));
          });
          return btn;
        };
        acts.appendChild(mkMove('up', '\u2191', i === 0));
        acts.appendChild(mkMove('down', '\u2193', i === cur.length - 1));
        item.appendChild(meta); item.appendChild(acts);
        ordList.appendChild(item);
      });
      ordRow.setAttribute('data-dim', cfg?.telemetryModule === 'off' ? '1' : '0');
    });

    const cGuard = addSec(pWs, 'secContextGuard');
    mkBoolRow(cGuard, pWs, 'contextGuard', 'lblContextGuard', { onVal: 'on', offVal: 'off' });
    const ctRow = mkSeg(cGuard, pWs, 'compactThreshold', 'lblCompactThreshold', [['off', 'optOff'], ['75', '75%'], ['80', '80%'], ['85', '85%'], ['90', '90%']]);
    syncers.push((_s, cfg) => { ctRow.hidden = cfg?.contextGuard !== 'on' && cfg?.contextGuard !== true; });

    const cCmp = addSec(pWs, 'secComposerSidebar');
    mkSeg(cCmp, pWs, 'periodicModelPicker', 'lblPeriodic', [['standard', 'optStandard'], ['keyboard3d', 'optKeyboard3d'], ['off', 'optOff']]);
    mkSeg(cCmp, pWs, 'effortSliderModule', 'lblEffortMod', [['auto', 'optAuto'], ['on', 'optOn'], ['off', 'optOff']]);
    mkSeg(cCmp, pWs, 'effortMemory', 'lblEffortMem', [['on', 'optOn'], ['off', 'optOff']]);
    mkBoolRow(cCmp, pWs, 'composerRestyle', 'lblComposer');
    mkSeg(cCmp, pWs, 'placeholderStyle', 'lblPlaceholder', [['studio', 'optStudio'], ['host', 'optHost']]);
    mkBoolRow(cCmp, pWs, 'smoothCaret', 'lblSmoothCaret');
    mkSeg(cCmp, pWs, 'scrollBottomMotion', 'lblScrollBottom', [['smooth', 'optSmooth'], ['instant', 'optInstant']]);
    mkBoolRow(cCmp, pWs, 'contextMenu', 'lblContextMenu');
    mkBoolRow(cCmp, pWs, 'sidebarRestyle', 'lblSidebar');
    mkBoolRow(cCmp, pWs, 'sidebarCompact', 'lblSidebarCompact');
    mkBoolRow(cCmp, pWs, 'sidebarNavFold', 'lblSidebarFold', { onVal: 'on', offVal: 'off' });
    mkBoolRow(cCmp, pWs, 'projectPartitions', 'lblPartitions', { onVal: 'on', offVal: 'off' });
    mkBoolRow(cCmp, pWs, 'sidebarStudio', 'lblSidebarStudio', { onVal: 'on', offVal: 'off' });
    mkBoolRow(cCmp, pWs, 'omniModule', 'lblOmni', { onVal: 'on', offVal: 'off' });
    mkSeg(cCmp, pWs, 'linkTarget', 'lblLinkTarget', [['builtin', 'optBuiltin'], ['external', 'optExternal']]);
    const pjCard = ddr4Ext?.buildProjectProfileCard ? ddr4Ext.buildProjectProfileCard(doc, winRef, { getCfg, saveBatch }) : null;
    if (pjCard?.el) pWs.appendChild(pjCard.el);

    // 4. Mascot Tab
    const pMs = mkTabPane('mascot');
    const cMs = addSec(pMs, 'secMascotCfg');
    mkSeg(cMs, pMs, 'mascot', 'lblMascotPreset', [['off', 'optOff'], ['crab', 'optCrab'], ['minis', 'optMinis'], ['quad', 'optQuad'], ['quad-minis', 'optQuadMinis']]);
    for (const [sp, lk] of [['c', 'lblCrab'], ['k', 'lblCat'], ['d', 'lblDragon'], ['w', 'lblWhale'], ['m', 'lblMinis']]) {
      const row = el(doc, 'div', 'dock-row dock-row-inline');
      const lbl = el(doc, 'div', 'dock-lbl');
      const sw = mkSwitch(doc, () => {
        const cur = decodeMascotCounts(getCfg()?.mascot);
        cur[sp] = sp === 'm' ? !cur.m : (cur[sp] ? 0 : 1);
        save('mascot', encodeMascotCounts(cur));
      });
      row.appendChild(lbl); row.appendChild(sw); cMs.appendChild(row);
      regRow(row, cMs, pMs, (s) => `${s.tabMascot} ${s[lk] || sp}`);
      syncers.push((s, cfg) => {
        lbl.textContent = s[lk] || sp;
        const cur = decodeMascotCounts(cfg?.mascot);
        sw.setAttribute('aria-checked', cur[sp] ? 'true' : 'false');
      });
    }

    // 5. AI & Language Tab
    const pAi = mkTabPane('ai');
    const cAi = addSec(pAi, 'secLangThought');
    mkSeg(cAi, pAi, 'thoughtTranslate', 'lblThought', [['off', 'optOff'], ['machine', 'optMachine'], ['ai', 'optAi']]);
    mkSeg(cAi, pAi, 'thoughtTrigger', 'lblThoughtTrigger', [['preload', 'optPreload'], ['expand', 'optExpand']], { dimIf: (c) => (c?.thoughtTranslate || 'off') === 'off' });
    mkSeg(cAi, pAi, 'thoughtView', 'lblThoughtView', [['immersive', 'optImmersive'], ['bilingual', 'optBilingual']], { dimIf: (c) => (c?.thoughtTranslate || 'off') === 'off' });
    mkBoolRow(cAi, pAi, 'promptSuggestEnabled', 'tabAi');
    const wbAi = panelsExt?.buildAiWorkbench ? panelsExt.buildAiWorkbench(doc, { get lang() { return getCfg()?.language || 'en'; }, getCfg, saveBatch }) : null;
    if (wbAi?.el) pAi.appendChild(wbAi.el);

    // 6. System Tab (Visual & Interactive cards + Backup + About)
    const pSys = mkTabPane('system');
    const cVis = addSec(pSys, 'secVisualInteractive', 'subVisualInteractive');
    const makeSysModCard = (id, titleKey, descKey, isOnFn, onToggle, badgeFn) => {
      const mCard = el(doc, 'div', 'dock-card dock-mod-card');
      mCard.setAttribute('data-dock-module-card', id);
      const top = el(doc, 'div', 'dock-mod-top');
      const info = el(doc, 'div');
      const tEl = el(doc, 'div', 'dock-mod-title');
      const dEl = el(doc, 'div', 'dock-mod-desc');
      info.appendChild(tEl); info.appendChild(dEl);
      const sw = mkSwitch(doc, onToggle);
      top.appendChild(info); top.appendChild(sw);
      const badges = el(doc, 'div', 'dock-badges');
      const bStatus = el(doc, 'span', 'dock-badge');
      badges.appendChild(bStatus);
      mCard.appendChild(top); mCard.appendChild(badges);
      cVis.appendChild(mCard);
      regRow(mCard, cVis, pSys, (s) => `${id} ${s[titleKey] || ''} ${s[descKey] || ''}`);
      syncers.push((s, cfg) => {
        tEl.textContent = s[titleKey] || titleKey;
        dEl.textContent = s[descKey] || '';
        const on = Boolean(isOnFn(cfg));
        sw.setAttribute('aria-checked', on ? 'true' : 'false');
        const badge = badgeFn(s, on, cfg);
        bStatus.textContent = badge.text;
        bStatus.setAttribute('data-tone', badge.tone || '');
      });
    };
    makeSysModCard('wallpaper', 'modWpTitle', 'modWpDesc', () => Boolean(getWpState().enabled), () => { wpAction('setEnabled', !getWpState().enabled); }, (s, on) => ({ text: on ? s.stHighGpu : s.stDisabled, tone: on ? 'accent' : '' }));
    makeSysModCard('mascot', 'modMascotTitle', 'modMascotDesc', (c) => c?.mascot && c.mascot !== 'off', () => { const cur = getCfg()?.mascot; save('mascot', cur && cur !== 'off' ? 'off' : 'crab'); }, (s, on) => ({ text: on ? s.stActive : s.stDisabled, tone: on ? 'accent' : '' }));
    makeSysModCard('ai', 'modAiTitle', 'modAiDesc', (c) => c?.thoughtTranslate && c.thoughtTranslate !== 'off', () => { const cur = getCfg()?.thoughtTranslate; save('thoughtTranslate', cur && cur !== 'off' ? 'off' : 'machine'); }, (s, on) => ({ text: on ? s.stActive : s.stDisabled, tone: on ? 'accent' : '' }));

    const cSys = addSec(pSys, 'secSysBackup');
    mkBoolRow(cSys, pSys, 'autoArchiveOnExit', 'lblAutoArchive');
    const actRow = el(doc, 'div', 'dock-row');
    const actBtns = el(doc, 'div', 'dock-inp-row');
    const expBtn = el(doc, 'button', 'dock-btn'); expBtn.type = 'button';
    const rstBtn = el(doc, 'button', 'dock-btn'); rstBtn.type = 'button'; rstBtn.setAttribute('data-tone', 'danger');
    let armedReset = false, rstTimer = null;
    expBtn.addEventListener('click', () => {
      const json = buildSafeExportJson();
      try { doc.defaultView?.navigator?.clipboard?.writeText?.(json)?.catch?.(() => {}); } catch {}
      try {
        const BlobCtor = doc.defaultView?.Blob || G.Blob;
        const UrlObj = doc.defaultView?.URL || G.URL;
        if (BlobCtor && UrlObj?.createObjectURL) {
          const a = doc.createElement('a');
          a.href = UrlObj.createObjectURL(new BlobCtor([json], { type: 'application/json' }));
          a.download = 'efra-custom-ui-config.json';
          doc.body?.appendChild?.(a); a.click(); a.remove();
          setTimeout(() => UrlObj.revokeObjectURL(a.href), 1500);
        }
      } catch {}
      showToast(getStrings().msgExported || 'Exported');
    });
    rstBtn.addEventListener('click', () => {
      if (!armedReset) {
        armedReset = true;
        rstBtn.textContent = getStrings().btnResetConfirm || 'Click again';
        if (rstTimer) clearTimeout(rstTimer);
        rstTimer = setTimeout(() => { armedReset = false; rstBtn.textContent = getStrings().btnResetAll || 'Reset'; }, 4000);
        return;
      }
      armedReset = false;
      if (rstTimer) { clearTimeout(rstTimer); rstTimer = null; }
      resetAllDefaults();
    });
    actBtns.appendChild(expBtn); actBtns.appendChild(rstBtn); actRow.appendChild(actBtns); cSys.appendChild(actRow);
    regRow(actRow, cSys, pSys, (s) => `${s.btnExport} ${s.btnResetAll}`);
    syncers.push((s) => {
      expBtn.textContent = s.btnExport;
      if (!armedReset) rstBtn.textContent = s.btnResetAll;
    });

    const cAbt = addSec(pSys, 'secAbout');
    const abtTxt = el(doc, 'div', 'dock-sub');
    cAbt.appendChild(abtTxt);
    syncers.push((s) => {
      const ver = G.__agPrism?.version || '1.0.9';
      abtTxt.textContent = `EFRA CUSTOM UI v${ver} - ${s.aboutDesc}`;
    });
    const wbSys = panelsExt?.buildSystemWorkbench ? panelsExt.buildSystemWorkbench(doc, { get lang() { return getCfg()?.language || 'en'; }, getCfg, saveBatch, resetAll: resetAllDefaults }) : null;
    const ramCard = ddr4Ext?.buildRamCard ? ddr4Ext.buildRamCard(doc, winRef) : null;
    if (ramCard?.el) pSys.appendChild(ramCard.el);
    if (wbSys?.el) pSys.appendChild(wbSys.el);

    function syncAll(s, cfg, activeTab) {
      for (let i = 0; i < syncers.length; i++) syncers[i](s, cfg);
      if (vbCard && activeTab === 'appearance') vbCard.sync();
      if (pjCard && activeTab === 'workspace') pjCard.sync();
      if (ramCard && activeTab === 'system') ramCard.sync();
      if (wbAi) wbAi.sync(cfg, activeTab === 'ai');
      if (wbSys) wbSys.sync(activeTab === 'system');
    }

    function applyFilter(query, activeTab, noMatchText) {
      const q = String(query || '').trim().toLowerCase();
      const searchMode = q.length > 0;
      let matchCount = 0;
      const paneShown = new Map();
      const cardShown = new Map();
      for (const r of rows) {
        const hit = !searchMode || r.rowEl.dataset.dockSearch.includes(q);
        r.rowEl.hidden = !hit;
        if (hit) {
          matchCount += 1;
          cardShown.set(r.card, true);
          paneShown.set(r.pane, true);
        }
      }
      for (const c of cards) c.card.hidden = searchMode ? !cardShown.get(c.card) : false;
      for (const h of headers) h.box.hidden = searchMode ? !cardShown.get(h.card) : false;
      for (const [id, p] of Object.entries(panes)) {
        p.hidden = searchMode ? !paneShown.get(p) : id !== activeTab;
      }
      return { searchMode, matchCount, emptyText: noMatchText };
    }

    return { panes, syncAll, applyFilter, modCount: rows.length };
  }

  const api = { ICONS, svgIcon, buildDockTabs, decodeMascotCounts, encodeMascotCounts };
  G.__agPrismDockTabs = api;
  if (typeof window !== 'undefined') window.__agPrismDockTabs = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
