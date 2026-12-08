// EFRA CUSTOM UI - Lightweight 2D Canvas Sakura Petals Runtime
(function (root) {
  'use strict';

  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const WIN = typeof window !== 'undefined' && window ? window : G;
  const DOC = typeof document !== 'undefined' ? document : WIN.document || null;
  if (!DOC || !DOC.documentElement) return;

  const API_KEY = '__agPrismSakuraPetals';
  const existing = WIN[API_KEY] || G[API_KEY];
  if (existing && typeof existing.sync === 'function') {
    existing.sync();
    return;
  }

  const CANVAS_ID = 'ag-prism-sakura-canvas';
  const STYLE_ID = 'ag-prism-sakura-css';
  const RM_QUERY = '(prefers-reduced-motion: reduce)';
  const MAX_PETALS = 36;
  const DARK_COLORS = ['#fbcfe8', '#f9a8d4', '#f472b6'];
  const LIGHT_COLORS = ['#f472b6', '#ec4899', '#fbcfe8'];
  const OBS_ATTRS = [
    'data-ag-cs-palette',
    'data-ag-cs-theme',
    'data-ag-cs-perf-mode',
    'data-ag-cs-motion',
    'data-ag-cs-ignore-rm',
    'data-ag-cs-win-blur',
    'data-ag-cs-ambient',
    'data-ag-pp-open',
  ];
  let spriteThemeKey = '';
  let spriteCache = null;

  function getPetalSprites(lightMode) {
    const key = lightMode ? 'light' : 'dark';
    if (spriteThemeKey === key && spriteCache) return spriteCache;
    const colors = lightMode ? LIGHT_COLORS : DARK_COLORS;
    const out = [];
    for (let i = 0; i < colors.length; i++) {
      try {
        const sc = DOC.createElement('canvas');
        sc.width = 28;
        sc.height = 28;
        const sctx = typeof sc.getContext === 'function' ? sc.getContext('2d') : null;
        if (!sctx || typeof sctx.beginPath !== 'function') return null;
        sctx.translate(14, 14);
        sctx.fillStyle = colors[i];
        drawPetalShape(sctx, 11);
        out.push(sc);
      } catch {
        return null;
      }
    }
    spriteThemeKey = key;
    spriteCache = out;
    return out;
  }

  function readAttr(el, attrName, datasetKey) {
    if (!el) return '';
    try {
      if (typeof el.getAttribute === 'function') {
        const val = el.getAttribute(attrName);
        if (val !== null && val !== undefined) return String(val);
      }
      if (el.dataset && el.dataset[datasetKey] !== undefined && el.dataset[datasetKey] !== null) {
        return String(el.dataset[datasetKey]);
      }
    } catch {}
    return '';
  }

  function removeEl(el) {
    if (!el) return;
    try {
      if (typeof el.remove === 'function') el.remove();
      else if (el.parentNode && typeof el.parentNode.removeChild === 'function') el.parentNode.removeChild(el);
    } catch {}
  }

  function isReducedMotionActive(doc, win, html) {
    if (typeof win.__agPrismReducedMotion === 'function') {
      try {
        return !!win.__agPrismReducedMotion(doc, win);
      } catch {}
    }
    if (readAttr(html, 'data-ag-cs-ignore-rm', 'agCsIgnoreRm') === '1') return false;
    try {
      return !!(win && typeof win.matchMedia === 'function' && win.matchMedia(RM_QUERY)?.matches);
    } catch {
      return false;
    }
  }

  const html = DOC.documentElement;
  if (readAttr(html, 'data-ag-cs-palette', 'agCsPalette') !== 'sakura') {
    removeEl(DOC.getElementById?.(CANVAS_ID));
    removeEl(DOC.getElementById?.(STYLE_ID));
    return;
  }

  let destroyed = false;
  let rafId = 0;
  let lastTs = 0;
  let gustPhase = 0;
  let winBlurred = typeof DOC.hasFocus === 'function' ? !DOC.hasFocus() : false;
  let viewW = 0;
  let viewH = 0;
  let dpr = 1;
  let activeCount = 24;
  let speedScale = 1;
  let isLight = false;
  let canvas = null;
  let ctx = null;
  let mo = null;
  let mql = null;
  let mqlMode = '';

  const petals = new Array(MAX_PETALS);
  for (let i = 0; i < MAX_PETALS; i++) {
    petals[i] = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 8,
      angle: 0,
      spin: 0,
      tilt: 0,
      tiltSpeed: 0,
      swayAmp: 0,
      swayFreq: 0,
      swayPhase: 0,
      alpha: 0.3,
      colorIdx: 0,
      depth: 1,
    };
  }

  function resetPetal(p, randomY) {
    const w = viewW > 0 ? viewW : 1280;
    const h = viewH > 0 ? viewH : 720;
    const depth = 0.55 + Math.random() * 0.7;
    p.depth = depth;
    p.x = Math.random() * (w + 80) - 40;
    p.y = randomY ? Math.random() * (h + 40) - 20 : -16 - Math.random() * 60;
    p.vx = (-8 - Math.random() * 14) * depth;
    p.vy = (22 + Math.random() * 26) * depth;
    p.size = 5.5 + Math.random() * 5.5 * depth;
    p.angle = Math.random() * Math.PI * 2;
    p.spin = (Math.random() - 0.5) * 1.4;
    p.tilt = Math.random() * Math.PI * 2;
    p.tiltSpeed = 1.2 + Math.random() * 1.8;
    p.swayAmp = 10 + Math.random() * 18;
    p.swayFreq = 0.8 + Math.random() * 1.1;
    p.swayPhase = Math.random() * Math.PI * 2;
    p.alpha = 0.24 + Math.random() * 0.22;
    p.colorIdx = Math.floor(Math.random() * 3);
  }

  function ensureCanvas() {
    if (destroyed) return null;
    if (!canvas) {
      const existingCv = DOC.getElementById?.(CANVAS_ID);
      if (existingCv && existingCv.tagName === 'CANVAS') {
        canvas = existingCv;
      } else {
        canvas = DOC.createElement('canvas');
        canvas.id = CANVAS_ID;
      }
      canvas.setAttribute?.('aria-hidden', 'true');
      canvas.setAttribute?.('data-ag-owned', '1');
      canvas.setAttribute?.('data-ag-no-i18n', '1');
      const st = canvas.style;
      if (st) {
        st.position = 'fixed';
        st.inset = '0';
        st.width = '100%';
        st.height = '100%';
        st.pointerEvents = 'none';
        st.zIndex = '9980';
      }
    }
    const parent = DOC.body || DOC.documentElement;
    if (parent && canvas.parentNode !== parent && typeof parent.appendChild === 'function') {
      parent.appendChild(canvas);
    }
    if (!ctx && typeof canvas.getContext === 'function') {
      ctx = canvas.getContext('2d', { alpha: true });
    }
    return canvas;
  }

  function readViewport() {
    const iw = Number(WIN.innerWidth) || 0;
    const ih = Number(WIN.innerHeight) || 0;
    return {
      w: Math.max(1, iw || Number(html.clientWidth) || 1280),
      h: Math.max(1, ih || Number(html.clientHeight) || 720),
      dpr: Math.min(Number(WIN.devicePixelRatio) || 1, 2),
    };
  }

  function syncCanvasSize(forceInitPetals) {
    if (!ensureCanvas()) return;
    const vp = readViewport();
    const firstSize = viewW === 0 || viewH === 0;
    const targetW = Math.max(1, Math.round(vp.w * vp.dpr));
    const targetH = Math.max(1, Math.round(vp.h * vp.dpr));
    viewW = vp.w;
    viewH = vp.h;
    dpr = vp.dpr;
    if (canvas.width !== targetW) canvas.width = targetW;
    if (canvas.height !== targetH) canvas.height = targetH;
    if (firstSize || forceInitPetals) {
      for (let i = 0; i < MAX_PETALS; i++) resetPetal(petals[i], true);
    }
  }

  function clearCanvas(reclaimVram) {
    if (!canvas) return;
    if (ctx && canvas.width > 0 && canvas.height > 0) {
      try {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      } catch {}
    }
    if (reclaimVram && (canvas.width !== 0 || canvas.height !== 0)) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }

  function cancelPendingRaf() {
    if (!rafId) return;
    const cAF = WIN.cancelAnimationFrame || (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : null);
    if (typeof cAF === 'function') {
      try {
        cAF(rafId);
      } catch {}
    }
    rafId = 0;
  }

  function drawPetalShape(c, size) {
    const w = size * 0.62;
    const h = size;
    c.beginPath();
    c.moveTo(0, h * 0.48);
    if (typeof c.bezierCurveTo === 'function') {
      c.bezierCurveTo(w * 0.95, h * 0.25, w * 1.05, -h * 0.36, w * 0.24, -h * 0.52);
      c.lineTo(0, -h * 0.34);
      c.lineTo(-w * 0.24, -h * 0.52);
      c.bezierCurveTo(-w * 1.05, -h * 0.36, -w * 0.95, h * 0.25, 0, h * 0.48);
    } else {
      c.lineTo(w, 0);
      c.lineTo(0, -h * 0.45);
      c.lineTo(-w, 0);
    }
    c.closePath();
    c.fill();
  }

  function computeSleepReason() {
    if (destroyed) return 'destroyed';
    if (readAttr(html, 'data-ag-cs-palette', 'agCsPalette') !== 'sakura') return 'palette';
    if (DOC.hidden === true) return 'hidden';
    if (winBlurred || readAttr(html, 'data-ag-cs-win-blur', 'agCsWinBlur') === '1') return 'blur';
    if (typeof DOC.hasFocus === 'function') {
      try {
        if (!DOC.hasFocus()) return 'blur';
      } catch {}
    }
    const perf = readAttr(html, 'data-ag-cs-perf-mode', 'agCsPerfMode').toLowerCase();
    if (perf === 'performance' || perf === 'eco') return 'perf';
    const motion = readAttr(html, 'data-ag-cs-motion', 'agCsMotion').toLowerCase();
    if (motion === 'off' || isReducedMotionActive(DOC, WIN, html)) return 'motion';
    if (readAttr(html, 'data-ag-cs-ambient', 'agCsAmbient') === '0') return 'ambient';
    if (readAttr(html, 'data-ag-pp-open', 'agPpOpen') === '1') return 'picker';
    return '';
  }

  function stepFrame(ts) {
    rafId = 0;
    if (destroyed) return;
    const sleepReason = computeSleepReason();
    if (sleepReason === 'palette') {
      destroy();
      return;
    }
    if (sleepReason) {
      lastTs = 0;
      clearCanvas(sleepReason !== 'picker');
      return;
    }

    const now = typeof ts === 'number' && Number.isFinite(ts)
      ? ts
      : (typeof WIN.performance?.now === 'function' ? WIN.performance.now() : Date.now());
    const minGap = readAttr(html, 'data-ag-perf-busy', 'agPerfBusy') === '1' ? 31 : 15.2;
    if (lastTs > 0 && now - lastTs < minGap) {
      scheduleNextRaf();
      return;
    }

    if (!ctx || !canvas || canvas.width <= 0 || canvas.height <= 0 || viewW === 0 || viewH === 0) syncCanvasSize(false);
    if (!ctx || canvas.width <= 0 || canvas.height <= 0) return;

    const dt = lastTs > 0 ? Math.min(0.05, Math.max(0, (now - lastTs) / 1000)) : 0.016;
    lastTs = now;

    gustPhase += dt * 0.45 * speedScale;
    const gustX = Math.sin(gustPhase) * 9 * speedScale;
    const colors = isLight ? LIGHT_COLORS : DARK_COLORS;
    const sprites = typeof ctx.drawImage === 'function' ? getPetalSprites(isLight) : null;
    const alphaMul = isLight ? 0.80 : 1.0;
    const maxAlpha = isLight ? 0.38 : 0.50;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    for (let i = 0; i < activeCount; i++) {
      const p = petals[i];
      p.swayPhase += p.swayFreq * dt * speedScale;
      p.tilt += p.tiltSpeed * dt * speedScale;
      p.angle += p.spin * dt * speedScale;
      p.x += (p.vx * speedScale + gustX * p.depth + Math.sin(p.swayPhase) * p.swayAmp * speedScale) * dt;
      p.y += p.vy * speedScale * dt;

      if (p.y > viewH + 28 || p.x < -64 || p.x > viewW + 64) {
        resetPetal(p, false);
        if (p.vx < 0 && Math.random() < 0.35) p.x = viewW + 20;
      }

      const flipY = Math.cos(p.tilt);
      const a = Math.max(0.18, Math.min(maxAlpha, p.alpha * alphaMul));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = a;
      const spr = sprites?.[p.colorIdx];
      if (spr) {
        const sc = p.size / 11;
        if (typeof ctx.scale === 'function') ctx.scale(sc, sc * flipY);
        ctx.drawImage(spr, -14, -14, 28, 28);
      } else {
        if (typeof ctx.scale === 'function') ctx.scale(1, flipY);
        ctx.fillStyle = colors[p.colorIdx];
        drawPetalShape(ctx, p.size);
      }
      ctx.restore();
    }

    scheduleNextRaf();
  }

  function scheduleNextRaf() {
    if (destroyed || rafId) return;
    const rAF = WIN.requestAnimationFrame || (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null);
    if (typeof rAF === 'function') {
      rafId = rAF(stepFrame);
    }
  }

  function sync() {
    if (destroyed) return;
    if (readAttr(html, 'data-ag-cs-palette', 'agCsPalette') !== 'sakura') {
      destroy();
      return;
    }

    isLight = readAttr(html, 'data-ag-cs-theme', 'agCsTheme') === 'light';
    const motion = readAttr(html, 'data-ag-cs-motion', 'agCsMotion').toLowerCase();
    const isSubtle = motion === 'subtle';
    const vp = readViewport();
    const baseCount = Math.max(24, Math.min(MAX_PETALS, Math.round(vp.w / 44)));
    activeCount = isSubtle ? Math.max(12, Math.round(baseCount * 0.5)) : baseCount;
    speedScale = isSubtle ? 0.55 : 1;

    const sleepReason = computeSleepReason();
    if (sleepReason) {
      cancelPendingRaf();
      lastTs = 0;
      ensureCanvas();
      clearCanvas(sleepReason !== 'picker');
      return;
    }

    syncCanvasSize(false);
    scheduleNextRaf();
  }

  const onResize = () => {
    if (!destroyed && !computeSleepReason()) syncCanvasSize(false);
  };
  const onFocus = () => {
    winBlurred = false;
    sync();
  };
  const onBlur = () => {
    winBlurred = true;
    sync();
  };
  const onVisibilityOrRm = () => {
    sync();
  };

  function bindListeners() {
    const MO = WIN.MutationObserver || (typeof MutationObserver === 'function' ? MutationObserver : null);
    if (MO) {
      mo = new MO(() => sync());
      mo.observe(html, { attributes: true, attributeFilter: OBS_ATTRS });
    }
    WIN.addEventListener?.('resize', onResize, { passive: true });
    WIN.addEventListener?.('focus', onFocus, { passive: true });
    WIN.addEventListener?.('blur', onBlur, { passive: true });
    WIN.addEventListener?.('visibilitychange', onVisibilityOrRm, { passive: true });
    WIN.addEventListener?.('ag-prism-rm-change', onVisibilityOrRm, { passive: true });
    if (DOC !== WIN) {
      DOC.addEventListener?.('visibilitychange', onVisibilityOrRm, { passive: true });
      DOC.addEventListener?.('ag-prism-rm-change', onVisibilityOrRm, { passive: true });
    }
    if (typeof WIN.matchMedia === 'function') {
      try {
        mql = WIN.matchMedia(RM_QUERY);
        if (mql && typeof mql.addEventListener === 'function') {
          mql.addEventListener('change', onVisibilityOrRm);
          mqlMode = 'event';
        } else if (mql && typeof mql.addListener === 'function') {
          mql.addListener(onVisibilityOrRm);
          mqlMode = 'legacy';
        }
      } catch {
        mql = null;
      }
    }
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    cancelPendingRaf();
    lastTs = 0;
    try { mo?.disconnect?.(); } catch {}
    mo = null;
    try { WIN.removeEventListener?.('resize', onResize); } catch {}
    try { WIN.removeEventListener?.('focus', onFocus); } catch {}
    try { WIN.removeEventListener?.('blur', onBlur); } catch {}
    try { WIN.removeEventListener?.('visibilitychange', onVisibilityOrRm); } catch {}
    try { WIN.removeEventListener?.('ag-prism-rm-change', onVisibilityOrRm); } catch {}
    if (DOC !== WIN) {
      try { DOC.removeEventListener?.('visibilitychange', onVisibilityOrRm); } catch {}
      try { DOC.removeEventListener?.('ag-prism-rm-change', onVisibilityOrRm); } catch {}
    }
    if (mql) {
      try {
        if (mqlMode === 'event') mql.removeEventListener?.('change', onVisibilityOrRm);
        else if (mqlMode === 'legacy') mql.removeListener?.(onVisibilityOrRm);
      } catch {}
      mql = null;
      mqlMode = '';
    }
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
      removeEl(canvas);
    }
    removeEl(DOC.getElementById?.(CANVAS_ID));
    removeEl(DOC.getElementById?.(STYLE_ID));
    canvas = null;
    ctx = null;
    try { delete WIN[API_KEY]; } catch { WIN[API_KEY] = undefined; }
    if (G !== WIN) {
      try { delete G[API_KEY]; } catch { G[API_KEY] = undefined; }
    }
  }

  const api = { sync, destroy };
  WIN[API_KEY] = api;
  if (G !== WIN) G[API_KEY] = api;

  bindListeners();
  sync();
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
