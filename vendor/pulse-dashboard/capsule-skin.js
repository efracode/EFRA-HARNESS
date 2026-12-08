(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.__agPrismCapsuleSkin = factory();
})(globalThis, function () {
  'use strict';

  const colors = {
    mono: ['475569 94a3b8 cbd5e1', '334155 475569 64748b'],
    iris: ['5b21b6 8b5cf6 c084fc', '5b21b6 7c3aed a855f7'],
    amber: ['92400e f59e0b fcd34d', '92400e d97706 ea580c'],
    cobalt: ['1b49b2 3186ff 5cc6fc', '1d4ed8 2563eb 0284c7'],
    critical: ['c75714 f59e0b ffdb47', '7c3aed ea580c f59e0b'],
  };

  function palette(dark, theme, accent, critical) {
    const tone = critical ? 'critical' : accent === 'follow' ? (theme === 'warm' ? 'amber' : 'cobalt') : accent;
    return (colors[tone] || colors.cobalt)[dark ? 0 : 1].split(' ').map(hex => '#' + hex);
  }

  function isDark(host, doc) {
    const scheme = host?.getAttribute?.('data-pulse-theme') || doc?.documentElement?.getAttribute?.('data-ag-cs-theme') ||
      host?.style?.getPropertyValue?.('--pulse-scheme')?.trim?.();
    if (scheme === 'light' || scheme === 'dark') return scheme === 'dark';
    return !/(?:^|\s)(?:theme-light|light-theme|light)(?:\s|$)/.test([doc?.body, doc?.documentElement].map(el => el?.getAttribute?.('class')).join(' '));
  }

  // Only the inactive chip's original ring is painted. The host owns its metrics and hit target.
  const capsule = '#context-ring{display:inline-block!important;position:relative;width:18px!important;height:5px!important;flex:none;border-radius:999px!important;overflow:hidden;box-shadow:inset 0 1px 1.5px #0006;transform:none!important;transition:none!important;will-change:auto!important;background:var(--pulse-track,#94a3b840)!important}' +
    '#context-ring::after{content:"";position:absolute;inset:0 auto 0 0;height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--capsule-base),var(--capsule-tint))!important;width:var(--capsule-fill)}';

  function createStaticSkins(doc, theme, accent) {
    const skins = new Map();
    function remove(host) {
      const entry = skins.get(host);
      entry?.style?.remove?.();
      skins.delete(host);
      return entry;
    }
    function paint(host, fraction, warn) {
      const root = host?.shadowRoot;
      if (!root) return;
      const pctEl = root.getElementById?.('context-percent') || root.querySelector?.('#context-percent');
      const label = pctEl?.textContent;
      let skin = skins.get(host);
      if (!skin) {
        if (!doc?.createElement) return;
        const style = doc.createElement('style');
        style.setAttribute('data-pv-static', '1');
        root.appendChild(style);
        skin = { style, fraction: 0 };
        skins.set(host, skin);
      }
      if (fraction != null) skin.fraction = fraction;
      else if (label !== skin.label) skin.fraction = (parseFloat(label) || 0) / 100;
      skin.label = label;
      skin.warn = warn ?? (skin.warn ? skin.fraction > .78 : skin.fraction >= .8);
      const [base, tint] = palette(isDark(host, doc), theme(), accent(), skin.warn);
      const pct = Math.max(0, Math.min(100, skin.fraction * 100)).toFixed(1);
      const css = capsule + '#context-ring{--capsule-base:' + base + ';--capsule-tint:' + tint + ';--capsule-fill:' + pct + '%}';
      if (skin.style.textContent !== css) skin.style.textContent = css;
    }
    function reconcile(hosts, selected, previous, visible) {
      const list = Array.isArray(hosts) ? hosts : [];
      for (const host of skins.keys()) {
        if (!list.includes(host) || !visible(host)) remove(host);
      }
      for (const host of list) {
        if (host !== selected && host !== previous && visible(host)) paint(host);
      }
    }
    function refresh() {
      for (const host of skins.keys()) {
        if (host.isConnected === false) remove(host);
        else paint(host);
      }
    }
    function clear() {
      for (const host of skins.keys()) remove(host);
    }
    return { paint, remove, clear, refresh, reconcile };
  }

  const acCss = '.pv-ac-row{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:6px 0 4px;padding:4px 0;border-top:1px solid rgba(128,128,128,.18);font-size:11px;}.pv-ac-lbl{opacity:.76;white-space:nowrap;}.pv-ac-est{opacity:.65;font-size:10px;margin-right:auto;white-space:nowrap;}.pv-ac-pills{display:flex;gap:3px;flex-wrap:wrap;}.pv-ac-b{border:1px solid rgba(128,128,128,.28);background:transparent;color:inherit;border-radius:999px;padding:1px 6px;font:inherit;font-size:10px;cursor:pointer;opacity:.75;}.pv-ac-b[aria-pressed="true"]{opacity:1;border-color:#38bdf8;color:#38bdf8;background:rgba(56,189,248,.14);font-weight:600;}';
  const AC_VALS = ['off', '20', '40', '60', '80', '100'];
  const AC_SK = 'agCs.autoCompact.v1';
  let lastAcKey = '';
  let lastAcSync = null;
  let lastEstEl = null;
  let prevTok = 0;
  let emaTok = 0;

  function readAc(doc, win) {
    const a = doc?.documentElement?.getAttribute?.('data-ag-cs-auto-compact');
    if (AC_VALS.includes(a)) return a;
    try { const s = win?.localStorage?.getItem?.(AC_SK); if (AC_VALS.includes(s)) return s; } catch {}
    return 'off';
  }

  function sv(win, k, v) {
    try {
      const b = win.__agPrismSetting || win.__agClaudeStyleSetting;
      if (b) b(JSON.stringify({ key: k, value: v }));
      win.__agPrism?.refreshConfig?.({ [k]: v });
    } catch {}
  }

  function saveAc(doc, win, val) {
    const x = AC_VALS.includes(val) ? val : 'off';
    try { win?.localStorage?.setItem?.(AC_SK, x); } catch {}
    try { doc?.documentElement?.setAttribute?.('data-ag-cs-auto-compact', x); } catch {}
    sv(win, 'telemetryAutoCompact', x);
    return x;
  }

  function putCp(doc, win, sc, autoSelect) {
    const sel = '[data-testid="agent-input-box"] [contenteditable="true"],[data-testid="agent-input-box"] textarea,[data-testid="agent-input-box"] input,[contenteditable="true"][role="textbox"]';
    const ed = sc?.querySelector?.(sel) || doc?.querySelector?.(sel);
    if (!ed) return false;
    let ok = false;
    try {
      ed.focus?.();
      if (/TEXT|INP/.test(ed.tagName)) {
        ed.value = '/compact';
        ed.dispatchEvent?.(new (win.Event || Event)('input', { bubbles: true }));
        ok = true;
      } else if (doc.execCommand?.('insertText', false, '/compact')) {
        ok = true;
      } else {
        ed.textContent = '/compact';
        ed.dispatchEvent?.(new (win.Event || Event)('input', { bubbles: true }));
        ok = true;
      }
      if (autoSelect && typeof win.setTimeout === 'function') {
        win.setTimeout(() => {
          try {
            const opts = doc.querySelectorAll?.('[role="option"],[role="menuitem"],[role="listbox"] button') || [];
            for (let i = 0; i < opts.length; i++) {
              const t = String(opts[i]?.textContent || '').toLowerCase();
              if (t.includes('compact')) { opts[i].click?.(); return; }
            }
            // No slash menu option matched: clear staged text so we never send raw "/compact" as a chat message.
            if (/TEXT|INP/.test(ed.tagName)) {
              if (ed.value === '/compact') { ed.value = ''; ed.dispatchEvent?.(new (win.Event || Event)('input', { bubbles: true })); }
            } else if (String(ed.textContent || '').trim() === '/compact') {
              doc.execCommand?.('selectAll', false);
              if (!doc.execCommand?.('delete', false)) ed.textContent = '';
              ed.dispatchEvent?.(new (win.Event || Event)('input', { bubbles: true }));
            }
          } catch {}
        }, 260);
      }
    } catch {}
    return ok;
  }

  function mountAc(doc, win, afterEl) {
    if (!doc?.createElement || !afterEl?.parentNode) return;
    const root = afterEl.getRootNode?.() || doc.head || doc.documentElement;
    if (root && typeof root.appendChild === 'function' && !root.querySelector?.('[data-pv-ac-css]')) {
      try {
        const st = doc.createElement('style');
        st.setAttribute('data-pv-ac-css', '1');
        st.textContent = acCss;
        root.appendChild(st);
      } catch {}
    }
    const row = doc.createElement('div');
    row.className = 'pv-ac-row';
    row.setAttribute('data-ag-pulse-injected', '1');
    const lbl = doc.createElement('span');
    lbl.className = 'pv-ac-lbl';
    lbl.textContent = 'Auto /compact';
    const est = doc.createElement('span');
    est.className = 'pv-ac-est';
    const pills = doc.createElement('div');
    pills.className = 'pv-ac-pills';
    const btns = AC_VALS.map((v) => {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'pv-ac-b';
      b.setAttribute('data-ac', v);
      b.textContent = v === 'off' ? 'Off' : v + '%';
      b.addEventListener('click', (e) => {
        e?.stopPropagation?.();
        saveAc(doc, win, v);
        sync();
      });
      pills.appendChild(b);
      return [v, b];
    });
    row.appendChild(lbl);
    row.appendChild(est);
    row.appendChild(pills);
    afterEl.parentNode.insertBefore(row, afterEl.nextSibling);
    function sync() {
      const cur = readAc(doc, win);
      for (const [v, b] of btns) b.setAttribute('aria-pressed', v === cur ? 'true' : 'false');
    }
    lastEstEl = est;
    lastAcSync = sync;
    sync();
  }

  function syncAc() {
    if (typeof lastAcSync === 'function') lastAcSync();
  }

  function runAc(doc, win, sc, pct, streaming, hidden, usedTok, maxTok) {
    const thr = Number(readAc(doc, win));
    const u = Number(usedTok) || 0;
    const m = Number(maxTok) || 0;
    if (u > 0 && prevTok > 0 && u < prevTok * 0.7) { prevTok = u; emaTok = 0; }
    else if (u > prevTok + 200 && !streaming) {
      const d = u - prevTok;
      if (prevTok > 0) emaTok = emaTok ? (emaTok * 0.65 + d * 0.35) : d;
      prevTok = u;
    } else if (!prevTok && u > 0) {
      prevTok = u;
    }
    if (lastEstEl) {
      const cap = thr > 0 ? (m * thr) / 100 : m;
      if (emaTok > 100 && cap > u) lastEstEl.textContent = '~' + Math.max(1, Math.round((cap - u) / emaTok)) + 't';
      else lastEstEl.textContent = '';
    }
    if (!(thr > 0)) return;
    const cid = win?.location?.pathname || 'a';
    const key = cid + ':' + thr;
    if (pct < thr - 5 && lastAcKey === key) lastAcKey = '';
    if (!(pct >= thr) || streaming || hidden || lastAcKey === key) return;
    const sel = '[data-testid="agent-input-box"] [contenteditable="true"],[data-testid="agent-input-box"] textarea,[data-testid="agent-input-box"] input,[contenteditable="true"][role="textbox"]';
    const ed = sc?.querySelector?.(sel) || doc?.querySelector?.(sel);
    if (!ed || String(ed.value ?? ed.textContent ?? '').trim()) return;
    lastAcKey = key;
    putCp(doc, win, sc, true);
  }

  function tvSync(doc, attr, curMode, setVial) {
    const tv = doc?.documentElement?.getAttribute?.(attr);
    if ((tv === 'vial' || tv === 'bar') && tv !== curMode) setVial(tv === 'vial', 1);
  }

  const tm = (w, m) => sv(w, 'telemetryContextMode', m);

  return { palette, isDark, createStaticSkins, sv, tm, putCp, mountAc, syncAc, runAc, tvSync };
});
