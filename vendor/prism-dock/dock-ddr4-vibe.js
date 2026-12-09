(function (G) {
  'use strict';

  const VIBE_SK = 'ag-efra-dock-vibe-v1';
  const PROJ_SK = 'ag-efra-dock-proj-v1';
  const VIBE_KEYS = ['palette', 'accentTone', 'homeLayout', 'telemetryContextMode', 'telemetryAutoCompact'];
  const BUILTIN_VIBES = [
    { id: 'obsidian', label: 'Obsidian', patch: { palette: 'obsidian', accentTone: 'follow', homeLayout: 'studio', telemetryContextMode: 'vial', telemetryAutoCompact: 'off' } },
    { id: 'sakura', label: 'Sakura', patch: { palette: 'sakura', accentTone: 'follow', homeLayout: 'studio', telemetryContextMode: 'vial', telemetryAutoCompact: '80' } },
    { id: 'hacker', label: 'Hacker', patch: { palette: 'hacker', accentTone: 'follow', homeLayout: 'studio', telemetryContextMode: 'bar', telemetryAutoCompact: '60' } },
  ];

  function mk(doc, tag, cls, txt) {
    const el = doc.createElement(tag);
    if (cls) el.className = cls;
    if (txt !== undefined) el.textContent = String(txt);
    return el;
  }

  function mkBtn(doc, cls, txt, onClick) {
    const b = mk(doc, 'button', cls, txt);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }

  function getStats(doc, win) {
    const perf = win?.performance || G.performance;
    const mem = perf?.memory;
    const usedMB = mem?.usedJSHeapSize ? Math.round(mem.usedJSHeapSize / 1048576) : 0;
    const limitMB = mem?.jsHeapSizeLimit ? Math.round(mem.jsHeapSizeLimit / 1048576) : 0;
    const canvases = doc?.querySelectorAll ? doc.querySelectorAll('canvas').length : 0;
    const mMap = win?.__agPrismMetrics || G.__agPrismMetrics;
    const metrics = mMap && typeof mMap.size === 'number' ? mMap.size : 0;
    const pressure = usedMB >= 650 ? 'high' : usedMB >= 450 ? 'elevated' : 'normal';
    return { usedMB, limitMB, canvases, metrics, pressure };
  }

  function smartTrim(doc, win) {
    const before = getStats(doc, win);
    let freedMetrics = 0;
    try {
      const mMap = win?.__agPrismMetrics || G.__agPrismMetrics;
      if (mMap && typeof mMap.clear === 'function') {
        freedMetrics = mMap.size || 0;
        mMap.clear();
      }
    } catch {}
    try {
      const ls = win?.localStorage || G.localStorage;
      if (ls) {
        for (let i = ls.length - 1; i >= 0; i--) {
          const k = ls.key(i);
          if (k && (k.startsWith('ag-prism-tmp-') || k.startsWith('ag_prism_cache_'))) ls.removeItem(k);
        }
      }
    } catch {}
    try { (win?.__agPrismSakuraPetals || G.__agPrismSakuraPetals)?.sync?.(); } catch {}
    const after = getStats(doc, win);
    return { beforeMB: before.usedMB, afterMB: after.usedMB, freedMetrics };
  }

  function buildRamCard(doc, win) {
    const card = mk(doc, 'section', 'dock-card');
    card.appendChild(mk(doc, 'h3', 'dock-card-title', '16GB DDR4 RAM Guard'));
    const stat = mk(doc, 'p', 'dock-muted', '');
    const row = mk(doc, 'div', 'dock-btn-row');
    const refresh = () => {
      const s = getStats(doc, win);
      stat.textContent = s.usedMB
        ? `Heap: ${s.usedMB} MB (${s.pressure}) | Canvas: ${s.canvases} | Cache: ${s.metrics}`
        : `Canvas: ${s.canvases} | Cache: ${s.metrics}`;
    };
    row.appendChild(mkBtn(doc, 'dock-btn dock-btn-sm dock-btn-primary', 'Smart Trim', () => {
      const res = smartTrim(doc, win);
      refresh();
      if (res.freedMetrics) stat.textContent += ` (-${res.freedMetrics} cache)`;
    }));
    row.appendChild(mkBtn(doc, 'dock-btn dock-btn-sm', 'Refresh', refresh));
    card.appendChild(stat);
    card.appendChild(row);
    refresh();
    return { el: card, sync: refresh };
  }

  function buildVibeCard(doc, win, ctx) {
    const wrap = mk(doc, 'div', 'ctrl-row is-stacked');
    wrap.appendChild(mk(doc, 'span', 'ctrl-label', 'Theme Presets'));
    const row = mk(doc, 'div', 'dock-btn-row');
    for (const v of BUILTIN_VIBES) {
      row.appendChild(mkBtn(doc, 'dock-btn dock-btn-sm', v.label, () => ctx.saveBatch(v.patch)));
    }
    const readCustom = () => {
      try { return JSON.parse(win?.localStorage?.getItem?.(VIBE_SK) || 'null'); } catch { return null; }
    };
    const myBtn = mkBtn(doc, 'dock-btn dock-btn-sm', 'Saved Preset', () => {
      const saved = readCustom();
      if (saved && typeof saved === 'object') ctx.saveBatch(saved);
    });
    myBtn.hidden = !readCustom();
    row.appendChild(mkBtn(doc, 'dock-btn dock-btn-sm', 'Save Current', () => {
      const cfg = ctx.getCfg() || {};
      const snap = {};
      for (const k of VIBE_KEYS) if (cfg[k] !== undefined) snap[k] = cfg[k];
      try { win?.localStorage?.setItem?.(VIBE_SK, JSON.stringify(snap)); } catch {}
      myBtn.hidden = false;
    }));
    row.appendChild(myBtn);
    wrap.appendChild(row);
    return { el: wrap, sync() { myBtn.hidden = !readCustom(); } };
  }

  function detectProjectKey(doc, win) {
    const hdr = doc?.querySelector?.('[data-testid="project-header"]');
    const txt = String(hdr?.textContent || '').trim();
    if (txt) return txt.slice(0, 64);
    const p = String(win?.location?.pathname || '').replace(/\/c\/[\da-f-]+/i, '').trim();
    return p && p !== '/' ? p : 'default-workspace';
  }

  function buildProjectProfileCard(doc, win, ctx) {
    const card = mk(doc, 'section', 'dock-card');
    card.appendChild(mk(doc, 'h3', 'dock-card-title', 'Per-Project Auto Profile'));
    const info = mk(doc, 'p', 'dock-muted', '');
    const row = mk(doc, 'div', 'dock-btn-row');
    let lastAppliedProj = '';

    const readMap = () => {
      try { return JSON.parse(win?.localStorage?.getItem?.(PROJ_SK) || '{}') || {}; } catch { return {}; }
    };
    const writeMap = (m) => {
      try { win?.localStorage?.setItem?.(PROJ_SK, JSON.stringify(m)); } catch {}
    };

    const sync = () => {
      const pk = detectProjectKey(doc, win);
      const map = readMap();
      const pinned = map[pk];
      info.textContent = pinned
        ? `Project: ${pk} -> ${pinned.palette || 'obsidian'} / AC:${pinned.telemetryAutoCompact || 'off'}`
        : `Project: ${pk} (unpinned)`;
      if (pinned && lastAppliedProj !== pk) {
        lastAppliedProj = pk;
        ctx.saveBatch(pinned);
      }
    };

    row.appendChild(mkBtn(doc, 'dock-btn dock-btn-sm dock-btn-primary', 'Pin Profile', () => {
      const pk = detectProjectKey(doc, win);
      const cfg = ctx.getCfg() || {};
      const map = readMap();
      map[pk] = {
        palette: cfg.palette || 'obsidian',
        accentTone: cfg.accentTone || 'follow',
        telemetryAutoCompact: cfg.telemetryAutoCompact || 'off',
      };
      writeMap(map);
      lastAppliedProj = pk;
      sync();
    }));
    row.appendChild(mkBtn(doc, 'dock-btn dock-btn-sm', 'Unpin', () => {
      const pk = detectProjectKey(doc, win);
      const map = readMap();
      delete map[pk];
      writeMap(map);
      sync();
    }));

    card.appendChild(info);
    card.appendChild(row);
    sync();
    return { el: card, sync };
  }

  const guardApi = { getStats, smartTrim };
  G.__agPrismMemGuard = guardApi;
  if (typeof window !== 'undefined') window.__agPrismMemGuard = guardApi;

  const api = { buildRamCard, buildVibeCard, buildProjectProfileCard };
  G.__agPrismDockDdr4 = api;
  if (typeof window !== 'undefined') window.__agPrismDockDdr4 = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
