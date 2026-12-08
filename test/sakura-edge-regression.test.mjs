import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const cdp = require(path.join(ROOT, 'cdp.js'));

function createMockHostEnv(opts = {}) {
  let nowMs = 1000;
  let nextRafId = 1;
  let readyState = opts.readyState || 'complete';
  let hidden = Boolean(opts.hidden);
  let focused = opts.focused !== false;
  let reducedMotion = Boolean(opts.reducedMotion);

  const activeRafs = new Map();
  const activeObservers = new Set();
  const winListeners = new Map();
  const docListeners = new Map();
  const mqlListeners = new Set();
  const localStore = new Map();
  const timers = new Set();
  const titleBarCalls = [];

  class MockEl {
    constructor(tag) {
      this.tagName = String(tag || 'DIV').toUpperCase();
      this.id = '';
      this._className = '';
      this.attributes = new Map();
      this.children = [];
      this.parentNode = null;
      this.parentElement = null;
      this._textContent = '';
      this._width = 300;
      this._height = 150;
      this.hidden = false;
      this.disabled = false;
      this.tabIndex = 0;
      this.listeners = new Map();
      this.sheet = this.tagName === 'STYLE' ? {} : null;
      this._ctx = null;
      this.style = new Proxy({ _p: {} }, {
        get: (t, k) => {
          if (k === 'setProperty') return (p, v) => { t._p[p] = String(v); };
          if (k === 'getPropertyValue') return (p) => t._p[p] || '';
          if (k === 'removeProperty') return (p) => { delete t._p[p]; };
          return t._p[k] ?? '';
        },
        set: (t, k, v) => {
          if (k === 'cssText') t._p = {};
          else t._p[k] = String(v);
          return true;
        },
      });
      this.classList = {
        _set: new Set(),
        contains: (c) => this.classList._set.has(c),
        add: (c) => this.classList._set.add(c),
        remove: (c) => this.classList._set.delete(c),
      };
      this.dataset = new Proxy({}, {
        get: (_, p) => this.attributes.get('data-' + String(p).replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())),
        set: (_, p, v) => {
          this.setAttribute('data-' + String(p).replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()), v);
          return true;
        },
        deleteProperty: (_, p) => {
          this.removeAttribute('data-' + String(p).replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()));
          return true;
        },
      });
    }
    get className() { return this._className; }
    set className(v) {
      this._className = String(v ?? '');
      this.attributes.set('class', this._className);
      this.classList._set = new Set(this._className.split(/\s+/).filter(Boolean));
    }
    get isConnected() {
      let c = this;
      while (c) {
        if (c === doc.documentElement) return true;
        c = c.parentNode;
      }
      return false;
    }
    get firstChild() { return this.children[0] || null; }
    get lastElementChild() { return this.children[this.children.length - 1] || null; }
    get nextSibling() {
      if (!this.parentNode) return null;
      const i = this.parentNode.children.indexOf(this);
      return i >= 0 ? this.parentNode.children[i + 1] || null : null;
    }
    get textContent() { return this.children.length ? this.children.map((c) => c.textContent).join('') : this._textContent; }
    set textContent(v) { this._textContent = String(v ?? ''); this.children = []; }
    get width() { return this._width; }
    set width(v) { this._width = Number(v) || 0; }
    get height() { return this._height; }
    set height(v) { this._height = Number(v) || 0; }
    get clientWidth() { return win.innerWidth; }
    get clientHeight() { return win.innerHeight; }
    setAttribute(k, v) {
      const old = this.attributes.get(k) ?? null;
      const s = String(v ?? '');
      this.attributes.set(k, s);
      if (k === 'id') this.id = s;
      if (k === 'class') this.className = s;
      notifyMo(this, k, old);
    }
    getAttribute(k) { return this.attributes.has(k) ? this.attributes.get(k) : null; }
    hasAttribute(k) { return this.attributes.has(k); }
    removeAttribute(k) {
      if (!this.attributes.has(k)) return;
      const old = this.attributes.get(k);
      this.attributes.delete(k);
      notifyMo(this, k, old);
    }
    appendChild(c) {
      if (c.parentNode) c.parentNode.removeChild(c);
      c.parentNode = c.parentElement = this;
      this.children.push(c);
      return c;
    }
    insertBefore(c, r) {
      if (!r) return this.appendChild(c);
      if (c.parentNode) c.parentNode.removeChild(c);
      const i = this.children.indexOf(r);
      c.parentNode = c.parentElement = this;
      if (i >= 0) this.children.splice(i, 0, c);
      else this.children.push(c);
      return c;
    }
    removeChild(c) {
      const i = this.children.indexOf(c);
      if (i >= 0) {
        this.children.splice(i, 1);
        c.parentNode = c.parentElement = null;
      }
      return c;
    }
    remove() { if (this.parentNode) this.parentNode.removeChild(this); }
    addEventListener(e, f) {
      if (!this.listeners.has(e)) this.listeners.set(e, new Set());
      this.listeners.get(e).add(f);
    }
    removeEventListener(e, f) { this.listeners.get(e)?.delete(f); }
    dispatchEvent(e) {
      const s = this.listeners.get(e.type);
      if (s) for (const f of [...s]) f(e);
    }
    click() { this.dispatchEvent({ type: 'click', stopPropagation() {}, preventDefault() {}, detail: 1 }); }
    getBoundingClientRect() { return { left: 10, top: 10, width: 60, height: 24, right: 70, bottom: 34 }; }
    closest(sel) {
      let c = this;
      while (c) {
        if (matchSimple(c, sel)) return c;
        c = c.parentElement;
      }
      return null;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    querySelectorAll(sel) {
      const parts = String(sel).split(',').map((s) => s.trim()).filter(Boolean);
      const out = [];
      const walk = (n) => {
        for (const c of n.children) {
          if (parts.some((p) => matchSel(c, p))) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
    getContext(kind) {
      if (kind !== '2d') return null;
      if (!this._ctx) {
        this._ctx = {
          _ops: 0,
          save() {},
          restore() {},
          translate() {},
          rotate() {},
          scale() {},
          beginPath() {},
          moveTo() {},
          lineTo() {},
          bezierCurveTo() {},
          closePath() {},
          fill() { this._ops++; },
          setTransform() {},
          clearRect() {},
        };
      }
      return this._ctx;
    }
  }

  function matchSimple(el, sel) {
    let s = sel.trim();
    if (!s) return false;
    const tm = s.match(/^([a-zA-Z0-9_-]+)/);
    if (tm) {
      if (el.tagName !== tm[1].toUpperCase()) return false;
      s = s.slice(tm[0].length);
    }
    while (s.length) {
      if (s[0] === '#') {
        const m = s.match(/^#([a-zA-Z0-9_-]+)/);
        if (!m || el.id !== m[1]) return false;
        s = s.slice(m[0].length);
      } else if (s[0] === '.') {
        const m = s.match(/^\.([a-zA-Z0-9_-]+)/);
        if (!m || !el.classList.contains(m[1])) return false;
        s = s.slice(m[0].length);
      } else if (s[0] === '[') {
        const m = s.match(/^\[([a-zA-Z0-9_-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/);
        if (!m) return false;
        if (!el.hasAttribute(m[1])) return false;
        const ex = m[2] ?? m[3] ?? m[4];
        if (ex !== undefined && el.getAttribute(m[1]) !== ex) return false;
        s = s.slice(m[0].length);
      } else {
        return false;
      }
    }
    return true;
  }

  function matchSel(el, sel) {
    const segs = sel.trim().split(/\s+/);
    if (segs.length === 1) return matchSimple(el, segs[0]);
    if (!matchSimple(el, segs[segs.length - 1])) return false;
    let c = el.parentElement;
    for (let i = segs.length - 2; i >= 0; i--) {
      while (c && !matchSimple(c, segs[i])) c = c.parentElement;
      if (!c) return false;
      c = c.parentElement;
    }
    return true;
  }

  const html = new MockEl('html');
  const head = new MockEl('head');
  const body = new MockEl('body');
  if (opts.nonHost !== true) body.classList.add('theme-standalone');
  html.appendChild(head);
  html.appendChild(body);

  function notifyMo(target, attrName, oldValue) {
    for (const obs of activeObservers) {
      if (!obs._active || obs._target !== target) continue;
      if (obs._filter && !obs._filter.includes(attrName)) continue;
      obs._queue.push({ type: 'attributes', attributeName: attrName, target, oldValue });
      if (!obs._scheduled) {
        obs._scheduled = true;
        queueMicrotask(() => {
          obs._scheduled = false;
          if (!obs._active || !obs._queue.length) return;
          const recs = obs._queue.splice(0, obs._queue.length);
          obs._cb(recs, obs);
        });
      }
    }
  }

  class MockMutationObserver {
    constructor(cb) {
      this._cb = cb;
      this._active = false;
      this._target = null;
      this._filter = null;
      this._queue = [];
      this._scheduled = false;
    }
    observe(target, o = {}) {
      this._target = target;
      this._filter = Array.isArray(o.attributeFilter) ? [...o.attributeFilter] : null;
      this._active = true;
      activeObservers.add(this);
    }
    disconnect() {
      this._active = false;
      this._queue.length = 0;
      activeObservers.delete(this);
    }
    takeRecords() { return this._queue.splice(0); }
  }

  const doc = {
    documentElement: html,
    head,
    body,
    get readyState() { return readyState; },
    set readyState(v) { readyState = v; },
    title: 'Antigravity',
    get hidden() { return hidden; },
    hasFocus: () => focused,
    createElement: (t) => new MockEl(t),
    createElementNS: (_ns, t) => new MockEl(t),
    createTextNode: (t) => ({ textContent: String(t ?? ''), nodeType: 3 }),
    getElementById: (id) => {
      const w = (n) => (n.id === id ? n : n.children.map(w).find(Boolean) || null);
      return w(html);
    },
    querySelector: (s) => html.querySelector(s),
    querySelectorAll: (s) => html.querySelectorAll(s),
    addEventListener: (e, f) => {
      if (!docListeners.has(e)) docListeners.set(e, new Set());
      docListeners.get(e).add(f);
    },
    removeEventListener: (e, f) => { docListeners.get(e)?.delete(f); },
    dispatchEvent: (e) => {
      const s = docListeners.get(e.type);
      if (s) for (const f of [...s]) f(e);
    },
  };

  const win = {
    document: doc,
    location: { href: 'http://127.0.0.1:4200/' },
    innerWidth: opts.width ?? 1280,
    innerHeight: opts.height ?? 800,
    devicePixelRatio: opts.dpr ?? 2,
    performance: { now: () => nowMs },
    navigator: { language: 'en-US', languages: ['en-US'] },
    electronNative: {
      setTitleBarOverlay(arg) {
        titleBarCalls.push({
          ...arg,
          sakuraCssMountedAtCall: Boolean(doc.getElementById('ag-prism-sakura-css')),
        });
      },
    },
    getComputedStyle(el) {
      const hasSakura = Boolean(doc.getElementById('ag-prism-sakura-css'));
      const pal = el.getAttribute('data-ag-cs-palette');
      const isLight = el.getAttribute('data-ag-cs-theme') === 'light';
      return {
        getPropertyValue(prop) {
          if (pal === 'sakura' && hasSakura) {
            if (prop === '--background') return isLight ? '#fff7fa' : '#141016';
            if (prop === '--sidebar') return isLight ? '#fff0f5' : '#110d13';
            if (prop === '--secondary-foreground') return isLight ? '#6b3a52' : '#f5dce8';
          }
          if (prop === '--background') return isLight ? '#ffffff' : '#09090b';
          if (prop === '--sidebar') return isLight ? '#e8eef6' : '#09090b';
          if (prop === '--secondary-foreground') return isLight ? '#334155' : '#c4c4ce';
          return '';
        },
      };
    },
    MutationObserver: MockMutationObserver,
    localStorage: {
      getItem: (k) => localStore.get(k) ?? null,
      setItem: (k, v) => localStore.set(k, String(v)),
      removeItem: (k) => localStore.delete(k),
    },
    matchMedia: (q) => ({
      media: q,
      get matches() { return q.includes('prefers-reduced-motion') ? reducedMotion : false; },
      addEventListener: (e, f) => { if (e === 'change') mqlListeners.add(f); },
      removeEventListener: (e, f) => { if (e === 'change') mqlListeners.delete(f); },
    }),
    requestAnimationFrame: (cb) => {
      const id = nextRafId++;
      activeRafs.set(id, cb);
      return id;
    },
    cancelAnimationFrame: (id) => activeRafs.delete(id),
    addEventListener: (e, f) => {
      if (!winListeners.has(e)) winListeners.set(e, new Set());
      winListeners.get(e).add(f);
    },
    removeEventListener: (e, f) => { winListeners.get(e)?.delete(f); },
    dispatchEvent: (e) => {
      const s = winListeners.get(e.type);
      if (s) for (const f of [...s]) f(e);
    },
    setTimeout: (fn, ms) => {
      const id = setTimeout(() => { timers.delete(id); fn(); }, Math.min(ms || 0, 50));
      timers.add(id);
      return id;
    },
    clearTimeout: (id) => { timers.delete(id); clearTimeout(id); },
    setInterval: () => 0,
    clearInterval: () => {},
    CustomEvent: class CustomEvent { constructor(t, init = {}) { this.type = t; this.detail = init.detail; } },
    Event: class Event { constructor(t) { this.type = t; } },
    console,
  };
  win.window = win.globalThis = win.self = win.top = doc.defaultView = win;
  const ctx = vm.createContext(win);

  return {
    win, doc, html, head, body, titleBarCalls, activeRafs, activeObservers, winListeners,
    evalExpr: (c) => vm.runInContext(c, ctx),
    stepRaf(deltaMs = 16) {
      nowMs += deltaMs;
      const entries = [...activeRafs.entries()];
      activeRafs.clear();
      for (const [, cb] of entries) cb(nowMs);
    },
    setReducedMotion(v) {
      reducedMotion = Boolean(v);
      for (const fn of [...mqlListeners]) fn({ matches: reducedMotion });
    },
    countAll(id) {
      let c = 0;
      const w = (n) => { if (n.id === id) c++; for (const ch of n.children) w(ch); };
      w(html);
      return c;
    },
    cleanup() {
      for (const id of timers) clearTimeout(id);
      timers.clear();
      activeRafs.clear();
      for (const obs of [...activeObservers]) obs.disconnect();
    },
  };
}

const flushMicrotasks = () => new Promise((r) => setTimeout(r, 0));

test('1. Regression: initial buildInjectExpression(sakura) syncs titleBarOverlay after mounting Sakura CSS', () => {
  const env = createMockHostEnv();
  try {
    const res = env.evalExpr(cdp.buildInjectExpression({ ...cdp.DEFAULT_CONFIG, palette: 'sakura' }));
    assert.equal(res.status, 'ok');
    assert.ok(env.doc.getElementById('ag-prism-sakura-css'), 'sakura CSS must be mounted');
    assert.ok(env.titleBarCalls.length >= 1, 'setTitleBarOverlay must be invoked');
    const last = env.titleBarCalls[env.titleBarCalls.length - 1];
    assert.equal(last.sakuraCssMountedAtCall, true, 'final titleBarOverlay sync must run after #ag-prism-sakura-css mounts');
    assert.equal(last.color, '#110d13', 'dark Sakura titleBarOverlay must use Sakura --sidebar #110d13');
    assert.equal(last.symbolColor, '#f5dce8', 'dark Sakura titleBarOverlay must use Sakura --secondary-foreground #f5dce8');
  } finally {
    env.cleanup();
  }
});

test('2. Regression: Settings fold summary localizes Sakura label in non-English locales (ja, zh-CN, zh-TW, ko)', () => {
  for (const [lang, expectedLabel] of [['ja', '桜'], ['zh-CN', '樱花'], ['zh-TW', '櫻花'], ['ko', '벚꽃']]) {
    const env = createMockHostEnv();
    try {
      const dlg = env.doc.createElement('div');
      dlg.setAttribute('role', 'dialog');
      const wrap = env.doc.createElement('div');
      wrap.setAttribute('class', 'p-6');
      const h2 = env.doc.createElement('h2');
      h2.setAttribute('data-prism-anchor', 'appearance');
      h2.textContent = 'Appearance';
      const sp = env.doc.createElement('div');
      sp.setAttribute('class', 'space-y-2');
      wrap.appendChild(h2);
      wrap.appendChild(sp);
      dlg.appendChild(wrap);
      env.body.appendChild(dlg);

      const cfg = { ...cdp.DEFAULT_CONFIG, palette: 'sakura', language: lang };
      env.evalExpr(cdp.buildInjectExpression(cfg));
      env.evalExpr(cdp.buildSettingsChannelExpression(cfg));

      const sec = env.doc.getElementById('ag-cs-settings-sec');
      assert.ok(sec, `settings section should mount for ${lang}`);
      const summary = sec.querySelector('[data-ag-cs-fold-summary]')?.textContent || '';
      assert.ok(
        summary.startsWith(expectedLabel),
        `[${lang}] settings fold summary should start with "${expectedLabel}", got "${summary}"`
      );
    } finally {
      env.cleanup();
    }
  }
});

test('3. Stress: repeated reinject + 10x configRefresh + rapid palette toggle leaks 0 DOM/observer/rAF/listener', async () => {
  const env = createMockHostEnv();
  try {
    const obsCfg = { ...cdp.DEFAULT_CONFIG, palette: 'obsidian' };
    const sakCfg = { ...cdp.DEFAULT_CONFIG, palette: 'sakura' };
    const hckCfg = { ...cdp.DEFAULT_CONFIG, palette: 'hacker' };

    env.evalExpr(cdp.buildInjectExpression(obsCfg));
    await flushMicrotasks();
    const baseRaf = env.activeRafs.size;
    const baseResize = env.winListeners.get('resize')?.size || 0;

    const injSak = cdp.buildInjectExpression(sakCfg);
    assert.equal(env.evalExpr(injSak).status, 'ok');
    await flushMicrotasks();
    assert.equal(env.evalExpr(injSak).status, 'ok');
    await flushMicrotasks();

    const refSak = cdp.buildConfigRefreshExpression(sakCfg);
    for (let i = 0; i < 10; i++) {
      assert.equal(env.evalExpr(refSak).refreshed, true);
    }
    await flushMicrotasks();

    assert.equal(env.countAll('ag-prism-sakura-css'), 1);
    assert.equal(env.countAll('ag-prism-sakura-canvas'), 1);
    assert.equal(env.activeRafs.size - baseRaf, 1);
    assert.equal((env.winListeners.get('resize')?.size || 0) - baseResize, 1);

    for (const cfg of [obsCfg, sakCfg, hckCfg, sakCfg, obsCfg]) {
      env.evalExpr(cdp.buildConfigRefreshExpression(cfg));
      await flushMicrotasks();
    }

    assert.equal(env.countAll('ag-prism-sakura-css'), 0);
    assert.equal(env.countAll('ag-prism-sakura-canvas'), 0);
    assert.equal(env.win.__agPrismSakuraPetals, undefined);
    assert.equal(env.activeRafs.size - baseRaf, 0);
    assert.equal((env.winListeners.get('resize')?.size || 0) - baseResize, 0);
    assert.equal(
      [...env.activeObservers].filter((o) => o._filter?.includes('data-ag-cs-palette')).length,
      0
    );
  } finally {
    env.cleanup();
  }
});

test('4. Edge: dt=60s wake jump, zero viewport, DPR=4 cap, and dynamic reduced-motion toggle', async () => {
  const env = createMockHostEnv({ width: 1440, height: 900, dpr: 4 });
  try {
    env.evalExpr(fs.readFileSync(path.join(ROOT, 'src/runtime/reduced-motion-guard.js'), 'utf8'));
    env.html.setAttribute('data-ag-cs-palette', 'sakura');
    env.html.setAttribute('data-ag-cs-theme', 'dark');
    env.evalExpr(fs.readFileSync(path.join(ROOT, 'src/runtime/sakura-petals.js'), 'utf8'));

    const cv = env.doc.getElementById('ag-prism-sakura-canvas');
    assert.equal(cv.width, 2880);
    assert.equal(cv.height, 1800);

    env.win.devicePixelRatio = 0;
    env.win.innerWidth = 0;
    env.win.innerHeight = 0;
    env.win.dispatchEvent({ type: 'resize' });
    env.stepRaf(16);
    assert.ok(Number.isFinite(cv.width) && cv.width > 0 && Number.isFinite(cv.height) && cv.height > 0);

    env.win.innerWidth = 1280;
    env.win.innerHeight = 800;
    env.win.devicePixelRatio = 1;
    env.win.dispatchEvent({ type: 'resize' });
    env.stepRaf(16);
    const opsBefore = cv._ctx._ops;
    env.stepRaf(60000);
    const opsAfter60s = cv._ctx._ops;
    for (let i = 0; i < 5; i++) env.stepRaf(16);
    assert.ok(opsAfter60s > opsBefore && cv._ctx._ops > opsAfter60s);

    env.setReducedMotion(true);
    await flushMicrotasks();
    assert.equal(env.activeRafs.size, 0);

    env.win.__agPrismApplyIgnoreReducedMotion(true, env.doc, env.win);
    await flushMicrotasks();
    assert.equal(env.activeRafs.size, 1);

    env.win.__agPrismApplyIgnoreReducedMotion(false, env.doc, env.win);
    await flushMicrotasks();
    assert.equal(env.activeRafs.size, 0);
  } finally {
    env.cleanup();
  }
});

test('5. Regression: Sakura home-ripple uses light-pink horizon spectrum (7) and procedural flower atlas without fillText', async () => {
  const rippleCore = require(path.join(ROOT, 'ripple-core.js'));
  assert.equal(rippleCore.resolveHorizonSpectrumCode('sakura'), 7);

  const mockHtml = { getAttribute: (k) => (k === 'data-ag-cs-palette' ? 'sakura' : null) };
  assert.equal(rippleCore.detectHostSpectrumCode({ ownerDocument: { documentElement: mockHtml } }, true), 7);

  const hu = rippleCore.computeHorizonUniforms(true, 1, 0.5, 0, 1, 7, 0);
  assert.equal(hu.modes[0], 1, 'sakura dark base horizon must enable custom base mode instead of blueLoop');
  assert.equal(hu.modes[1], 1, 'sakura dark prism must enable custom pink stops instead of prismLoop');
  assert.ok(hu.baseA[0] > 0.9 && hu.baseB[0] > 0.9 && hu.baseB[2] > hu.baseB[1], 'dark sakura horizon stops must be light pink');
  assert.ok(hu.lightA[0] > hu.lightA[2] && hu.lightB[0] > hu.lightB[2], 'light sakura horizon wash must stay pink');

  const pSakura = rippleCore.packFieldDrawParams({ ink: [229, 169, 201], wave: [251, 207, 232], spectrumCode: 7 }, 1);
  assert.equal(pSakura.glyphMode, 1);

  let fillTextCalls = 0;
  let ellipseCalls = 0;
  let bezierCalls = 0;
  const mockAtlasCtx = {
    setTransform() {},
    clearRect() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    fill() {},
    ellipse() { ellipseCalls += 1; },
    arc() {},
    bezierCurveTo() { bezierCalls += 1; },
    fillText() { fillTextCalls += 1; },
    getImageData: (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  };
  assert.equal(rippleCore.drawSakuraGlyphAtlas(mockAtlasCtx, rippleCore.GLYPHS.length, 7, 15), true);
  assert.equal(fillTextCalls, 0);
  assert.ok(ellipseCalls > 0 && bezierCalls > 0, 'drawSakuraGlyphAtlas must draw 5-petal ellipses and notched petals');

  const fakeImg = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
  const fieldCtx = {
    createImageData: (w, h) => fakeImg(w, h),
    putImageData() {},
  };
  const ownerDoc = {
    hidden: false,
    documentElement: mockHtml,
    createElement: (tag) => (tag === 'canvas' ? { width: 1, height: 1, getContext: () => mockAtlasCtx } : null),
  };
  const cv = { width: 70, height: 60, ownerDocument: ownerDoc, getContext: (t) => (t === '2d' ? fieldCtx : null) };
  const field = rippleCore.createGlyphField(cv, 10, 4, rippleCore.createWaveField(10, 4));
  field.draw(1000, { dark: true, ink: [229, 169, 201], wave: [251, 207, 232], spectrum: 'sakura', glyphMode: 'sakura' }, true);
  assert.equal(fillTextCalls, 0, 'Sakura mode must draw floral glyphs rather than ASCII fillText');
  field.draw(1016, { dark: true, ink: [146, 148, 156], wave: [214, 218, 228], spectrum: 'default', glyphMode: 'ascii' }, true);
  assert.equal(fillTextCalls, rippleCore.GLYPHS.length, 'Switching back to ASCII palette must rebuild atlas via fillText');
  field.dispose();
});

test('6. Home Prompt Prefix: customizable in Appearance settings, 9 locales, and reflected live on Home greeting', async () => {
  const cdpMod = require(path.join(ROOT, 'cdp.js'));
  const sp = require(path.join(ROOT, 'settings-panel.js'));
  const i18nExt = require(path.join(ROOT, 'src/runtime/i18n-ext-beta4.js'));
  const extBeta4 = require(path.join(ROOT, 'src/runtime/settings-ext-beta4.js'));

  assert.equal(cdpMod.CONFIG_SCHEMA.homePromptPrefix.type, 'string');
  assert.equal(cdpMod.CONFIG_SCHEMA.homePromptPrefix.default, '');
  assert.equal(sp.PRISM_SETTINGS_SCHEMA.homePromptPrefix.type, 'string');

  const CJK_RE = /[\u3400-\u9FFF\uF900-\uFAFF]/;
  for (const l of ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr']) {
    const s = i18nExt.getStrings(l);
    assert.ok(s.setHomePromptPrefixTitle && s.setHomePromptPrefixDesc, `Locale ${l} missing homePromptPrefix strings`);
    if (!['zh-CN', 'zh-TW', 'ja'].includes(l)) {
      assert.equal(CJK_RE.test(s.setHomePromptPrefixTitle + s.setHomePromptPrefixDesc), false, `${l} contains CJK`);
    }
  }

  const env = createMockHostEnv();
  try {
    let curPrefix = '';
    const saved = [];
    const rootEl = env.doc.createElement('div');
    rootEl.id = 'ag-cs-settings-sec';
    rootEl.setAttribute('data-body-built', '1');
    const hlRow = env.doc.createElement('div');
    hlRow.setAttribute('data-ag-cs-row', 'homeLayout');
    rootEl.appendChild(hlRow);
    env.doc.body.appendChild(rootEl);

    const ctx = {
      doc: env.doc,
      win: env.win,
      lang: 'en',
      effVal: (k) => (k === 'homePromptPrefix' ? curPrefix : k === 'homeLayout' ? 'studio' : undefined),
      saveSetting: (k, v) => {
        saved.push([k, v]);
        if (k === 'homePromptPrefix') curPrefix = v;
      },
      runGuardedMut: (fn) => fn(),
    };
    assert.equal(extBeta4.sync(rootEl, ctx), true);
    const inp = rootEl.querySelector('[data-ag-cs-ext-input="homePromptPrefix"]');
    const rst = rootEl.querySelector('[data-ag-cs-ext-reset="homePromptPrefix"]');
    assert.ok(inp && rst, 'homePromptPrefix input and reset button must mount under homeLayout');

    inp.value = 'sakura@efra:~$';
    inp.dispatchEvent({ type: 'change' });
    assert.deepEqual(saved[saved.length - 1], ['homePromptPrefix', 'sakura@efra:~$']);
    rst.click();
    assert.deepEqual(saved[saved.length - 1], ['homePromptPrefix', '']);
  } finally {
    env.cleanup();
  }

  let livePrefix = '';
  const origDoc = globalThis.document;
  const h1 = { _attr: new Map(), textContent: 'Original', setAttribute(k, v) { this._attr.set(k, v); }, getAttribute(k) { return this._attr.get(k) ?? null; }, removeAttribute(k) { this._attr.delete(k); }, isConnected: true };
  globalThis.document = { querySelector: (s) => (s === '[data-testid="home-greeting"] h1' ? h1 : null) };
  try {
    delete require.cache[require.resolve(path.join(ROOT, 'home-studio-panel.js'))];
    const hsp = require(path.join(ROOT, 'home-studio-panel.js'));
    const ctl = hsp.createHomeStudioPanelController({
      getHomeLayout: () => 'studio',
      getHomePromptPrefix: () => livePrefix,
      getLang: () => 'en',
      uiText: () => ({}),
      getDisplayName: () => 'Efra',
      ensureHooks: () => null,
      canMountRealCanvas: () => false,
      setAttrIfChanged: (el, k, v) => el.setAttribute(k, v),
      runGuardedMut: (fn) => fn(),
    });
    ctl.syncGreeting(true);
    assert.equal(h1.textContent, 'efra@harness:~$ Efra');
    livePrefix = 'sakura@efra:~$';
    ctl.syncGreeting(true);
    assert.equal(h1.textContent, 'sakura@efra:~$ Efra');
    livePrefix = '   ';
    ctl.syncGreeting(true);
    assert.equal(h1.textContent, 'Efra');
    ctl.dispose();
  } finally {
    globalThis.document = origDoc;
  }
});
