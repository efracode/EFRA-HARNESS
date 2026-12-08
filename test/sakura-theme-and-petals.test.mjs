import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const cdp = require(path.join(ROOT, 'cdp.js'));
const { minifyCss, flattenNestedCss, splitCssIntoBuckets } = require(path.join(ROOT, 'src', 'compiler', 'css-pack.cjs'));

const CANONICAL_9_LOCALES = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr'];
const NON_CJK_LOCALES = ['en', 'ko', 'es', 'fr', 'de', 'tr'];
const CJK_RE = /[\u3400-\u9FFF\uF900-\uFAFF]/;

function toKebabAttr(prop) {
  return 'data-' + String(prop).replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
}

function toCamelCss(prop) {
  return String(prop).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
}

function toKebabCss(prop) {
  return String(prop).replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
}

function createStyleProxy() {
  const props = Object.create(null);
  const parseCssText = (txt) => {
    for (const k of Object.keys(props)) delete props[k];
    for (const decl of String(txt || '').split(';')) {
      const idx = decl.indexOf(':');
      if (idx <= 0) continue;
      const key = decl.slice(0, idx).trim().toLowerCase();
      const val = decl.slice(idx + 1).trim();
      if (key) props[key] = val;
    }
  };
  const target = {
    _props: props,
    setProperty(k, v) {
      props[String(k).toLowerCase()] = String(v);
    },
    getPropertyValue(k) {
      return props[String(k).toLowerCase()] || '';
    },
    removeProperty(k) {
      delete props[String(k).toLowerCase()];
    },
    get cssText() {
      return Object.entries(props)
        .map(([k, v]) => `${k}: ${v}`)
        .join('; ');
    },
    set cssText(v) {
      parseCssText(v);
    },
  };
  return new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop];
      if (typeof prop === 'symbol') return undefined;
      return props[toKebabCss(prop)] || '';
    },
    set(obj, prop, value) {
      if (prop === 'cssText') {
        obj.cssText = value;
        return true;
      }
      if (typeof prop === 'symbol') return true;
      const key = toKebabCss(prop);
      if (value === '' || value == null) delete props[key];
      else props[key] = String(value);
      return true;
    },
  });
}

function createMockDomEnv(opts = {}) {
  const observers = new Set();
  const pendingRafs = new Map();
  const activeTimeouts = new Set();
  const activeIntervals = new Set();
  let nextRafId = 1;
  let nowMs = 1000;
  let focused = opts.focused !== false;
  let hidden = opts.hidden === true;
  let reducedMotionMatches = opts.reducedMotion === true;
  const ctxCalls = [];
  const drawCalls = [];
  const mqlListeners = new Set();
  const docListeners = new Map();
  const winListeners = new Map();

  const notifyAttributeChange = (target, attrName, oldValue) => {
    for (const obs of observers) {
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
  };

  class MockMutationObserver {
    constructor(cb) {
      this._cb = cb;
      this._target = null;
      this._filter = null;
      this._active = false;
      this._queue = [];
      this._scheduled = false;
      this.disconnected = false;
      observers.add(this);
    }
    observe(target, config = {}) {
      this._target = target;
      this._filter = Array.isArray(config.attributeFilter) ? [...config.attributeFilter] : null;
      this._active = true;
      this.disconnected = false;
    }
    disconnect() {
      this._active = false;
      this._queue.length = 0;
      this.disconnected = true;
    }
    takeRecords() {
      return this._queue.splice(0, this._queue.length);
    }
  }

  class MockResizeObserver {
    observe() {}
    disconnect() {}
    unobserve() {}
  }

  function makeNode(tag, nodeOpts = {}) {
    const attrs = new Map(Object.entries(nodeOpts.attrs || {}));
    const children = [];
    const classes = new Set((nodeOpts.className || '').split(/\s+/).filter(Boolean));
    const listeners = new Map();
    const style = createStyleProxy();

    const dataset = new Proxy(
      {},
      {
        get(_, prop) {
          if (typeof prop === 'symbol') return undefined;
          return attrs.get(toKebabAttr(prop));
        },
        set(_, prop, val) {
          if (typeof prop === 'symbol') return true;
          const attr = toKebabAttr(prop);
          const old = attrs.has(attr) ? attrs.get(attr) : null;
          attrs.set(attr, String(val));
          notifyAttributeChange(node, attr, old);
          return true;
        },
        deleteProperty(_, prop) {
          if (typeof prop === 'symbol') return true;
          const attr = toKebabAttr(prop);
          const old = attrs.has(attr) ? attrs.get(attr) : null;
          attrs.delete(attr);
          notifyAttributeChange(node, attr, old);
          return true;
        },
        has(_, prop) {
          if (typeof prop === 'symbol') return false;
          return attrs.has(toKebabAttr(prop));
        },
      }
    );

    const node = {
      tagName: String(tag).toUpperCase(),
      nodeType: 1,
      id: nodeOpts.id || '',
      style,
      dataset,
      children,
      parentElement: null,
      parentNode: null,
      _text: nodeOpts.text || '',
      _width: nodeOpts.width ?? 0,
      _height: nodeOpts.height ?? 0,
      clientWidth: nodeOpts.clientWidth ?? 1440,
      clientHeight: nodeOpts.clientHeight ?? 900,
      classList: {
        contains: (c) => classes.has(c),
        add: (...cs) => cs.forEach((c) => c && classes.add(c)),
        remove: (...cs) => cs.forEach((c) => classes.delete(c)),
        toggle: (c, force) => {
          const on = force === undefined ? !classes.has(c) : Boolean(force);
          if (on) classes.add(c);
          else classes.delete(c);
          return on;
        },
      },
      get className() {
        return Array.from(classes).join(' ');
      },
      set className(v) {
        classes.clear();
        String(v || '')
          .split(/\s+/)
          .filter(Boolean)
          .forEach((c) => classes.add(c));
      },
      get width() {
        return this._width;
      },
      set width(v) {
        this._width = Number(v) || 0;
      },
      get height() {
        return this._height;
      },
      set height(v) {
        this._height = Number(v) || 0;
      },
      get textContent() {
        return children.length ? children.map((c) => c.textContent).join('') : this._text;
      },
      set textContent(v) {
        children.length = 0;
        this._text = String(v ?? '');
      },
      get isConnected() {
        let cur = this;
        while (cur) {
          if (cur === html) return true;
          cur = cur.parentNode;
        }
        return false;
      },
      get childElementCount() {
        return children.length;
      },
      get firstChild() {
        return children[0] || null;
      },
      get lastElementChild() {
        return children[children.length - 1] || null;
      },
      get nextSibling() {
        if (!this.parentNode) return null;
        const idx = this.parentNode.children.indexOf(this);
        return idx >= 0 ? this.parentNode.children[idx + 1] || null : null;
      },
      getAttribute(k) {
        if (k === 'id') return this.id || null;
        if (k === 'class') return this.className || null;
        return attrs.has(k) ? attrs.get(k) : null;
      },
      setAttribute(k, v) {
        if (k === 'id') {
          this.id = String(v);
          return;
        }
        if (k === 'class') {
          this.className = String(v);
          return;
        }
        const old = attrs.has(k) ? attrs.get(k) : null;
        attrs.set(k, String(v));
        notifyAttributeChange(node, k, old);
      },
      removeAttribute(k) {
        if (k === 'id') {
          this.id = '';
          return;
        }
        const old = attrs.has(k) ? attrs.get(k) : null;
        attrs.delete(k);
        notifyAttributeChange(node, k, old);
      },
      hasAttribute(k) {
        if (k === 'id') return Boolean(this.id);
        return attrs.has(k);
      },
      appendChild(ch) {
        if (ch.parentNode && ch.parentNode !== this) {
          ch.parentNode.removeChild(ch);
        }
        if (!children.includes(ch)) children.push(ch);
        ch.parentElement = this;
        ch.parentNode = this;
        return ch;
      },
      insertBefore(ch, ref) {
        if (ch.parentNode && ch.parentNode !== this) {
          ch.parentNode.removeChild(ch);
        }
        const idx = ref ? children.indexOf(ref) : -1;
        if (idx >= 0) children.splice(idx, 0, ch);
        else children.push(ch);
        ch.parentElement = this;
        ch.parentNode = this;
        return ch;
      },
      removeChild(ch) {
        const idx = children.indexOf(ch);
        if (idx >= 0) children.splice(idx, 1);
        ch.parentElement = null;
        ch.parentNode = null;
        return ch;
      },
      remove() {
        if (this.parentNode) this.parentNode.removeChild(this);
      },
      contains(target) {
        if (!target) return false;
        if (target === this) return true;
        return children.some((c) => c.contains(target));
      },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type).add(fn);
      },
      removeEventListener(type, fn) {
        listeners.get(type)?.delete(fn);
      },
      dispatchEvent(ev) {
        const e = ev && typeof ev === 'object' ? ev : { type: String(ev) };
        for (const fn of listeners.get(e.type) || []) fn(e);
        return true;
      },
      getBoundingClientRect() {
        return { left: 0, top: 0, width: this.clientWidth, height: this.clientHeight, right: this.clientWidth, bottom: this.clientHeight };
      },
      querySelector(sel) {
        return queryAllFrom(this, sel)[0] || null;
      },
      querySelectorAll(sel) {
        return queryAllFrom(this, sel);
      },
    };

    if (String(tag).toLowerCase() === 'canvas') {
      const ctx2d = {
        fillStyle: '',
        strokeStyle: '',
        globalAlpha: 1,
        clearRect: () => {},
        save: () => {},
        restore: () => {},
        setTransform: () => {},
        scale: () => {},
        translate: () => {},
        rotate: () => {},
        beginPath: () => {},
        moveTo: () => {},
        lineTo: () => {},
        bezierCurveTo: () => {},
        quadraticCurveTo: () => {},
        arc: () => {},
        ellipse: () => {},
        closePath: () => {},
        fill: () => {
          drawCalls.push({ kind: 'fill', alpha: ctx2d.globalAlpha, fillStyle: ctx2d.fillStyle });
        },
        stroke: () => {},
      };
      node.getContext = (type, contextOptions) => {
        ctxCalls.push({ type, options: contextOptions });
        if (type === '2d') return ctx2d;
        return null;
      };
    }

    return node;
  }

  function matchesSimple(el, part) {
    const s = part.trim();
    if (!s) return false;
    if (s.startsWith('#')) return el.id === s.slice(1);
    if (s.startsWith('.')) return el.classList.contains(s.slice(1));
    const attrMatch = /^\[([a-zA-Z0-9_-]+)(?:=(?:"([^"]*)"|'([^']*)'))?\]$/.exec(s);
    if (attrMatch) {
      const [, attr, dq, sq] = attrMatch;
      const expected = dq !== undefined ? dq : sq;
      if (expected === undefined) return el.hasAttribute(attr);
      return el.getAttribute(attr) === expected;
    }
    return el.tagName.toLowerCase() === s.toLowerCase();
  }

  function matchesSingleSelector(el, sel) {
    const tokens = sel.trim().split(/\s+/);
    const last = tokens[tokens.length - 1];
    const parts = last.match(/(?:#[\w-]+|\.[\w-]+|\[[^\]]+\]|^[a-zA-Z][\w-]*)/g);
    if (!parts || parts.join('') !== last) return false;
    return parts.every((p) => matchesSimple(el, p));
  }

  function walkTree(root, out) {
    for (const ch of root.children) {
      out.push(ch);
      walkTree(ch, out);
    }
  }

  function queryAllFrom(root, selector) {
    const all = [];
    walkTree(root, all);
    const groups = String(selector || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return all.filter((el) => groups.some((g) => matchesSingleSelector(el, g)));
  }

  const html = makeNode('html', { attrs: opts.htmlAttrs || {} });
  const head = makeNode('head');
  const body = makeNode('body', { className: opts.bodyClassName || 'theme-dark' });
  html.appendChild(head);
  html.appendChild(body);

  if (opts.withHostShell !== false) {
    const shell = makeNode('div', { className: 'agy-shell' });
    body.appendChild(shell);
  }

  const mql = {
    media: '(prefers-reduced-motion: reduce)',
    get matches() {
      return reducedMotionMatches;
    },
    addEventListener(type, fn) {
      if (type === 'change') mqlListeners.add(fn);
    },
    removeEventListener(type, fn) {
      if (type === 'change') mqlListeners.delete(fn);
    },
    addListener(fn) {
      mqlListeners.add(fn);
    },
    removeListener(fn) {
      mqlListeners.delete(fn);
    },
  };

  const doc = {
    documentElement: html,
    head,
    body,
    title: opts.title ?? 'Antigravity',
    readyState: opts.readyState ?? 'complete',
    adoptedStyleSheets: [],
    get hidden() {
      return hidden;
    },
    set hidden(v) {
      hidden = Boolean(v);
    },
    get visibilityState() {
      return hidden ? 'hidden' : 'visible';
    },
    hasFocus() {
      return focused;
    },
    createElement(tag) {
      return makeNode(tag);
    },
    createTextNode(txt) {
      return { nodeType: 3, textContent: String(txt) };
    },
    getElementById(id) {
      const all = [];
      walkTree(html, all);
      return all.find((n) => n.id === id) || null;
    },
    querySelector(sel) {
      return queryAllFrom(html, sel)[0] || null;
    },
    querySelectorAll(sel) {
      return queryAllFrom(html, sel);
    },
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, new Set());
      docListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      docListeners.get(type)?.delete(fn);
    },
    dispatchEvent(ev) {
      const e = ev && typeof ev === 'object' ? ev : { type: String(ev) };
      for (const fn of [...(docListeners.get(e.type) || [])]) fn(e);
      return true;
    },
  };

  const storage = Object.create(null);
  const sandbox = {
    document: doc,
    location: { href: opts.href ?? 'vscode-file://vscode-app/index.html' },
    navigator: { language: 'en-US', languages: ['en-US'] },
    innerWidth: opts.innerWidth ?? 1440,
    innerHeight: opts.innerHeight ?? 900,
    devicePixelRatio: opts.devicePixelRatio ?? 2,
    CSSStyleSheet: undefined,
    MutationObserver: MockMutationObserver,
    ResizeObserver: MockResizeObserver,
    localStorage: {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : null),
      setItem: (k, v) => {
        storage[k] = String(v);
      },
      removeItem: (k) => {
        delete storage[k];
      },
    },
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    matchMedia: (query) => (String(query).includes('prefers-reduced-motion') ? mql : { matches: false, addEventListener() {}, removeEventListener() {} }),
    requestAnimationFrame: (fn) => {
      const id = nextRafId++;
      pendingRafs.set(id, fn);
      return id;
    },
    cancelAnimationFrame: (id) => {
      pendingRafs.delete(id);
    },
    setTimeout: (fn, ms, ...args) => {
      const id = setTimeout(() => {
        activeTimeouts.delete(id);
        if (typeof fn === 'function') fn(...args);
      }, ms);
      id?.unref?.();
      activeTimeouts.add(id);
      return id;
    },
    clearTimeout: (id) => {
      activeTimeouts.delete(id);
      clearTimeout(id);
    },
    setInterval: (fn, ms, ...args) => {
      const id = setInterval(() => {
        if (typeof fn === 'function') fn(...args);
      }, ms);
      id?.unref?.();
      activeIntervals.add(id);
      return id;
    },
    clearInterval: (id) => {
      activeIntervals.delete(id);
      clearInterval(id);
    },
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      winListeners.get(type)?.delete(fn);
    },
    dispatchEvent(ev) {
      const e = ev && typeof ev === 'object' ? ev : { type: String(ev) };
      for (const fn of [...(winListeners.get(e.type) || [])]) fn(e);
      return true;
    },
    performance: { now: () => nowMs },
    CustomEvent: class CustomEvent {
      constructor(type, init = {}) {
        this.type = type;
        this.detail = init.detail;
      }
    },
    console,
    Math,
    Date,
    JSON,
    Map,
    Set,
    Array,
    Object,
    String,
    Number,
    Boolean,
    Promise,
    Uint8Array,
    Float32Array,
    Intl,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;

  const flushMutations = async () => {
    await Promise.resolve();
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 0));
  };

  const stepRaf = (dtMs = 16) => {
    nowMs += dtMs;
    const entries = [...pendingRafs.entries()];
    pendingRafs.clear();
    for (const [, fn] of entries) {
      fn(nowMs);
    }
  };

  const setFocused = (val) => {
    focused = Boolean(val);
    sandbox.dispatchEvent({ type: focused ? 'focus' : 'blur' });
  };

  const setHidden = (val) => {
    hidden = Boolean(val);
    doc.dispatchEvent({ type: 'visibilitychange' });
    sandbox.dispatchEvent({ type: 'visibilitychange' });
  };

  const setReducedMotion = (val) => {
    reducedMotionMatches = Boolean(val);
    const ev = { matches: reducedMotionMatches, media: mql.media };
    for (const fn of [...mqlListeners]) fn(ev);
  };

  const dispose = () => {
    try { sandbox.__agPrismSakuraPetals?.destroy?.(); } catch {}
    try { sandbox.__agPrism?.destroy?.(); } catch {}
    for (const id of activeTimeouts) clearTimeout(id);
    activeTimeouts.clear();
    for (const id of activeIntervals) clearInterval(id);
    activeIntervals.clear();
    pendingRafs.clear();
    for (const obs of observers) {
      try { obs.disconnect(); } catch {}
    }
  };

  return {
    sandbox,
    doc,
    html,
    head,
    body,
    observers,
    pendingRafs,
    ctxCalls,
    drawCalls,
    makeNode,
    flushMutations,
    stepRaf,
    setFocused,
    setHidden,
    setReducedMotion,
    dispose,
  };
}

test('1. Config & Native Parity: palette="sakura" synced across schema.cjs, CdpClient.cs, CdpClient.swift, settings-panel.js & config.example.json', () => {
  const paletteSpec = cdp.CONFIG_SCHEMA.palette;
  assert.ok(paletteSpec, 'CONFIG_SCHEMA.palette must exist');
  assert.ok(paletteSpec.values.includes('sakura'), 'CONFIG_SCHEMA.palette.values must include sakura');
  assert.equal(paletteSpec.default, 'obsidian', 'CONFIG_SCHEMA.palette.default must remain obsidian');
  assert.equal(cdp.DEFAULT_CONFIG.palette, 'obsidian', 'DEFAULT_CONFIG.palette must remain obsidian');
  assert.equal(cdp.validateConfigEntry('palette', 'sakura'), true, 'validateConfigEntry must accept sakura');

  const exampleCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.example.json'), 'utf8'));
  assert.equal(exampleCfg.palette, 'obsidian', 'config.example.json palette must remain obsidian');
  assert.deepEqual(
    Object.keys(exampleCfg).sort(),
    Object.keys(cdp.DEFAULT_CONFIG).sort(),
    'config.example.json must remain 1:1 with DEFAULT_CONFIG'
  );

  const cdpCs = fs.readFileSync(path.join(ROOT, 'installer', 'common', 'CdpClient.cs'), 'utf8');
  const csMatch = /\{\s*"palette"\s*,\s*"([^"]*)"\s*,\s*"([^"]+)"\s*\}/.exec(cdpCs);
  assert.ok(csMatch, 'CdpClient.cs must declare palette enum spec');
  assert.equal(csMatch[1], 'obsidian', 'CdpClient.cs palette default must stay obsidian');
  assert.ok(csMatch[2].split(',').includes('sakura'), 'CdpClient.cs palette spec must include sakura');

  const cdpSwift = fs.readFileSync(path.join(ROOT, 'installer', 'macos', 'Common', 'CdpClient.swift'), 'utf8');
  const swiftMatch = /\(\s*"palette"\s*,\s*"([^"]*)"\s*,\s*"([^"]+)"\s*\)/.exec(cdpSwift);
  assert.ok(swiftMatch, 'CdpClient.swift must declare palette enum spec');
  assert.equal(swiftMatch[1], 'obsidian', 'CdpClient.swift palette default must stay obsidian');
  assert.ok(swiftMatch[2].split(',').includes('sakura'), 'CdpClient.swift palette spec must include sakura');

  const settingsPanel = require(path.join(ROOT, 'settings-panel.js'));
  assert.ok(
    settingsPanel.PRISM_SETTINGS_SCHEMA.palette.allowed.includes('sakura'),
    'PRISM_SETTINGS_SCHEMA.palette.allowed must include sakura'
  );
  assert.equal(settingsPanel.PRISM_SETTINGS_SCHEMA.palette.default, 'obsidian');
});

test('2. 9-Locale i18n Parity: optSakura covers all 9 canonical locales with 0 CJK in non-CJK locales', () => {
  const extI18n = require(path.join(ROOT, 'src', 'runtime', 'i18n-ext-beta4.js'));
  assert.deepEqual([...extI18n.LOCALES], CANONICAL_9_LOCALES, 'i18n-ext-beta4 LOCALES must match canonical 9 locales');
  assert.ok(Array.isArray(extI18n.TABLE.optSakura), 'TABLE.optSakura must be defined');
  assert.equal(extI18n.TABLE.optSakura.length, CANONICAL_9_LOCALES.length, 'TABLE.optSakura must have 9 entries');

  for (const loc of CANONICAL_9_LOCALES) {
    const strings = extI18n.getStrings(loc);
    assert.equal(typeof strings.optSakura, 'string', `optSakura must be a string for ${loc}`);
    assert.ok(strings.optSakura.trim().length > 0, `optSakura must be non-empty for ${loc}`);
    if (NON_CJK_LOCALES.includes(loc)) {
      assert.equal(
        CJK_RE.test(strings.optSakura),
        false,
        `optSakura for non-CJK locale ${loc} must contain 0 CJK chars, got "${strings.optSakura}"`
      );
    }
  }
});

test('3. Zero-Cost Off-State & Budgets: non-sakura palettes inject 0 B Sakura assets and keep dark-chat < 180 KB & Ch1 <= 390,000 B', () => {
  for (const pal of ['obsidian', 'warm', 'hacker', 'host']) {
    const inj = cdp.buildInjectExpression({ ...cdp.DEFAULT_CONFIG, palette: pal }, { noDiskCache: true });
    const refIncremental = cdp.buildConfigRefreshExpression({ palette: pal });
    const refFull = cdp.buildConfigRefreshExpression({ ...cdp.DEFAULT_CONFIG, palette: pal });

    for (const needle of ['ag-prism-sakura-css', 'ag-prism-sakura-canvas', '__agPrismSakuraPetals']) {
      assert.equal(inj.includes(needle), false, `buildInjectExpression(${pal}) must not contain ${needle}`);
      assert.equal(refIncremental.includes(needle), false, `buildConfigRefreshExpression(${pal}) must not contain ${needle}`);
      assert.equal(refFull.includes(needle), false, `buildConfigRefreshExpression(full ${pal}) must not contain ${needle}`);
    }
    assert.ok(Buffer.byteLength(refIncremental, 'utf8') <= 4096, `configRefresh(${pal}) must stay <= 4096 B`);
  }

  const rawCss = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  const flatCss = minifyCss(flattenNestedCss(minifyCss(rawCss)));
  const buckets = splitCssIntoBuckets(flatCss);
  const darkChatBytes = Buffer.byteLength(buckets.core + buckets.viewSidebar + buckets.motionFull, 'utf8');
  assert.ok(darkChatBytes < 184320, `dark-chat compiled CSS ${darkChatBytes} B must remain < 184,320 B (180 KB)`);

  for (const loc of ['auto', ...CANONICAL_9_LOCALES]) {
    const ch1Expr = cdp.buildInjectExpression({ ...cdp.DEFAULT_CONFIG, language: loc }, { noDiskCache: true });
    const ch1Bytes = Buffer.byteLength(ch1Expr, 'utf8');
    assert.ok(ch1Bytes <= 390000, `Ch1[${loc}] ${ch1Bytes} B must remain <= 390,000 B`);
  }
});

test('4. On-Demand Injection & Edge Lifecycle: all 3 bundle-cache paths, skipped-non-host, deferred, and live configRefresh sync', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'efra-sakura-cache-'));
  const cachePath = path.join(tmpDir, '.bundle-cache.json');
  const sakuraCfg = { ...cdp.DEFAULT_CONFIG, palette: 'sakura' };

  try {
    cdp.resetBundleCacheStats();

    // Path 3: compiled -> persists pure Ch1 base template + entry to disk cache
    const compiledExpr = cdp.buildInjectExpression(sakuraCfg, { cachePath });
    assert.ok(['compiled', 'disk-base-hit'].includes(cdp.getBundleCacheStats().lastOutcome));
    assert.doesNotThrow(() => new vm.Script(compiledExpr), 'sakura compiled inject expression must parse');
    assert.ok(compiledExpr.includes('ag-prism-sakura-css'));
    assert.ok(compiledExpr.includes('__agPrismSakuraPetals'));

    // Persisted disk cache must remain pure Ch1 (0 Sakura leaks)
    const rawCacheFiles = fs.readdirSync(tmpDir).map((f) => fs.readFileSync(path.join(tmpDir, f), 'utf8')).join('\n');
    assert.equal(rawCacheFiles.includes('ag-prism-sakura-css'), false, '.bundle-cache must stay pure Ch1 without Sakura CSS');
    assert.equal(rawCacheFiles.includes('__agPrismSakuraPetals'), false, '.bundle-cache must stay pure Ch1 without Sakura petals');

    // Path 2: disk-hit
    const diskHitExpr = cdp.buildInjectExpression(sakuraCfg, { cachePath });
    assert.equal(cdp.getBundleCacheStats().lastOutcome, 'disk-hit');
    assert.doesNotThrow(() => new vm.Script(diskHitExpr));
    assert.ok(diskHitExpr.includes('ag-prism-sakura-css'));
    assert.ok(diskHitExpr.includes('__agPrismSakuraPetals'));

    // Path 1: warm-base-hit
    const warmHitExpr = cdp.buildInjectExpression(
      { ...sakuraCfg, ambientIntensity: '70' },
      { cachePath, deferCacheWrite: true }
    );
    assert.equal(cdp.getBundleCacheStats().lastOutcome, 'warm-base-hit');
    assert.doesNotThrow(() => new vm.Script(warmHitExpr));
    assert.ok(warmHitExpr.includes('ag-prism-sakura-css'));
    assert.ok(warmHitExpr.includes('__agPrismSakuraPetals'));

    // Refresh expression syntax & payload
    const sakuraRefreshExpr = cdp.buildConfigRefreshExpression(sakuraCfg);
    assert.doesNotThrow(() => new vm.Script(sakuraRefreshExpr), 'sakura configRefresh expression must parse');
    assert.ok(sakuraRefreshExpr.includes('ag-prism-sakura-css'));
    assert.ok(sakuraRefreshExpr.includes('__agPrismSakuraPetals'));

    // Case A: skipped-non-host returns immediately without mounting Sakura
    {
      const env = createMockDomEnv({
        href: 'devtools://devtools/bundled/inspector.html',
        withHostShell: false,
      });
      try {
        const res = vm.runInNewContext(compiledExpr, env.sandbox);
        assert.equal(res.status, 'skipped-non-host');
        assert.equal(env.doc.getElementById('ag-prism-sakura-css'), null);
        assert.equal(env.doc.getElementById('ag-prism-sakura-canvas'), null);
        assert.equal(env.sandbox.__agPrismSakuraPetals, undefined);
        assert.equal(env.pendingRafs.size, 0);
      } finally {
        env.dispose();
      }
    }

    // Case B: deferred waits until DOMContentLoaded / Ch1 ready
    {
      const env = createMockDomEnv({
        href: 'http://127.0.0.1:9000/',
        readyState: 'loading',
        withHostShell: false,
      });
      try {
        const res = vm.runInNewContext(compiledExpr, env.sandbox);
        assert.equal(res.status, 'deferred');
        assert.equal(env.doc.getElementById('ag-prism-sakura-css'), null, 'Sakura CSS must not mount while deferred');
        assert.equal(env.sandbox.__agPrismSakuraPetals, undefined, 'Sakura petals must not mount while deferred');

        // Become a valid Antigravity host on DOMContentLoaded
        env.doc.readyState = 'complete';
        env.body.appendChild(env.makeNode('div', { className: 'agy-shell' }));
        env.doc.dispatchEvent({ type: 'DOMContentLoaded' });
        await env.flushMutations();

        assert.ok(env.doc.getElementById('ag-prism-sakura-css'), 'Sakura CSS must mount after deferred Ch1 ready');
        assert.ok(env.sandbox.__agPrismSakuraPetals, 'Sakura petals must mount after deferred Ch1 ready');
        assert.ok(env.doc.getElementById('ag-prism-sakura-canvas'), 'Sakura canvas must exist after deferred mount');
      } finally {
        env.dispose();
      }
    }

    // Case C: obsidian inject -> configRefresh(sakura) mounts + syncs titlebar; unrelated configRefresh calls sync() without respawning
    {
      const env = createMockDomEnv();
      try {
        const obsExpr = cdp.buildInjectExpression({ ...cdp.DEFAULT_CONFIG, palette: 'obsidian' }, { noDiskCache: true });
        const initRes = vm.runInNewContext(obsExpr, env.sandbox);
        assert.equal(initRes.status, 'ok');
        assert.equal(env.doc.getElementById('ag-prism-sakura-css'), null);
        assert.equal(env.sandbox.__agPrismSakuraPetals, undefined);

        // Spy on syncTitleBarOverlay & electronNative.setTitleBarOverlay after Ch1 initialized
        const titlebarCalls = [];
        const overlaySetCalls = [];
        env.sandbox.electronNative = {
          setTitleBarOverlay: (ov) => overlaySetCalls.push(ov),
        };
        const origTitleBar = env.sandbox.__agPrismTitleBarOverlay;
        const origSyncTb = origTitleBar?.syncTitleBarOverlay;
        env.sandbox.__agPrismTitleBarOverlay = {
          ...(origTitleBar || {}),
          syncTitleBarOverlay: (opts) => {
            const out = typeof origSyncTb === 'function' ? origSyncTb(opts) : null;
            titlebarCalls.push({ opts, out });
            return out;
          },
        };

        const refSakuraRes = vm.runInNewContext(sakuraRefreshExpr, env.sandbox);
        assert.equal(refSakuraRes.refreshed, true);
        assert.ok(!refSakuraRes.skippedStale);
        const styleEl = env.doc.getElementById('ag-prism-sakura-css');
        const canvasEl = env.doc.getElementById('ag-prism-sakura-canvas');
        assert.ok(styleEl && styleEl.textContent.length > 0, 'configRefresh into sakura must mount #ag-prism-sakura-css');
        assert.ok(canvasEl, 'configRefresh into sakura must mount #ag-prism-sakura-canvas');
        assert.ok(env.sandbox.__agPrismSakuraPetals, 'configRefresh into sakura must initialize __agPrismSakuraPetals');
        assert.ok(
          titlebarCalls.some((c) => c.opts?.palette === 'sakura' && c.opts?.teardown === false && c.out?.color === '#141016' && c.out?.symbolColor === '#f472b6'),
          'configRefresh into sakura must sync titlebar overlay with dark sakura fallback colors'
        );
        assert.ok(
          overlaySetCalls.some((ov) => ov.color === '#141016' && ov.symbolColor === '#f472b6'),
          'electronNative.setTitleBarOverlay must receive dark sakura fallback colors'
        );

        // Spy on sync() and destroy() for an unrelated setting change while sakura stays active
        let syncCalls = 0;
        let destroyCalls = 0;
        const origSync = env.sandbox.__agPrismSakuraPetals.sync;
        const origDestroy = env.sandbox.__agPrismSakuraPetals.destroy;
        env.sandbox.__agPrismSakuraPetals.sync = (...a) => {
          syncCalls += 1;
          return origSync(...a);
        };
        env.sandbox.__agPrismSakuraPetals.destroy = (...a) => {
          destroyCalls += 1;
          return origDestroy(...a);
        };

        const unrelatedRefreshExpr = cdp.buildConfigRefreshExpression({ ...sakuraCfg, ambientIntensity: '70' });
        const refRes2 = vm.runInNewContext(unrelatedRefreshExpr, env.sandbox);
        assert.equal(refRes2.refreshed, true);
        assert.ok(syncCalls >= 1, 'unrelated configRefresh while sakura active must call __agPrismSakuraPetals.sync()');
        assert.equal(destroyCalls, 0, 'unrelated configRefresh while sakura active must NOT destroy petals');
        assert.equal(
          env.doc.getElementById('ag-prism-sakura-canvas'),
          canvasEl,
          'unrelated configRefresh must preserve existing canvas node in place'
        );
      } finally {
        env.dispose();
      }
    }
  } finally {
    cdp.resetBundleCacheStats();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('5. CSS Hygiene & Adaptive Selectors: vendor/sakura/sakura-theme.css passes ASCII/BOM/LF/budget & dark+light adaptive rules', () => {
  const cssPath = path.join(ROOT, 'vendor', 'sakura', 'sakura-theme.css');
  assert.equal(fs.existsSync(cssPath), true, 'vendor/sakura/sakura-theme.css must exist');
  const buf = fs.readFileSync(cssPath);
  const css = buf.toString('utf8');

  assert.equal(buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, 'sakura-theme.css must have 0 UTF-8 BOM');
  assert.equal(buf.includes(0x0d), false, 'sakura-theme.css must use LF-only (0 CR/CRLF)');
  assert.ok(buf.length > 0 && buf.length <= 40960, `sakura-theme.css size ${buf.length} B must be <= 40,960 B`);
  assert.equal(/[^\x00-\x7f]/.test(css), false, 'sakura-theme.css must be 100% pure ASCII');
  assert.equal(/:has\(/i.test(css), false, 'sakura-theme.css must contain 0 :has() selectors');
  assert.equal(/content-visibility\s*:\s*auto/i.test(css), false, 'sakura-theme.css must not use content-visibility: auto');

  let balance = 0;
  for (let i = 0; i < css.length; i++) {
    if (css[i] === '{') balance++;
    else if (css[i] === '}') balance--;
    assert.ok(balance >= 0, `sakura-theme.css unmatched closing brace at ${i}`);
  }
  assert.equal(balance, 0, 'sakura-theme.css braces must be strictly balanced');

  assert.ok(css.includes('[data-ag-cs-palette="sakura"]'), 'sakura-theme.css must target [data-ag-cs-palette="sakura"]');
  assert.ok(css.includes('[data-ag-cs-theme="dark"]'), 'sakura-theme.css must define dark theme rules');
  assert.ok(css.includes('[data-ag-cs-theme="light"]'), 'sakura-theme.css must define light theme rules');
  assert.ok(css.toLowerCase().includes('#141016'), 'dark sakura must use #141016 base');
  assert.ok(css.toLowerCase().includes('#f472b6'), 'dark sakura must use #f472b6 pink accent');
});

test('6. Canvas Lifecycle, Reduced Motion, 0fps Sleep & Teardown: sakura-petals.js & REMOVE_EXPRESSION', async () => {
  const petalsPath = path.join(ROOT, 'src', 'runtime', 'sakura-petals.js');
  assert.equal(fs.existsSync(petalsPath), true, 'src/runtime/sakura-petals.js must exist');
  const petalsBuf = fs.readFileSync(petalsPath);
  const petalsSrc = petalsBuf.toString('utf8');

  assert.equal(petalsBuf.length >= 3 && petalsBuf[0] === 0xef && petalsBuf[1] === 0xbb && petalsBuf[2] === 0xbf, false, 'sakura-petals.js must have 0 UTF-8 BOM');
  assert.equal(petalsBuf.includes(0x0d), false, 'sakura-petals.js must use LF-only');
  assert.ok(petalsBuf.length <= 40960, `sakura-petals.js size ${petalsBuf.length} B exceeds 40,960 B`);
  assert.ok(petalsSrc.split('\n').length <= 800, 'sakura-petals.js must be <= 800 lines');
  assert.equal(/\binnerHTML\b/.test(petalsSrc), false, 'sakura-petals.js must have 0 innerHTML');
  assert.equal(/preserveDrawingBuffer\s*:\s*true/.test(petalsSrc), false, 'sakura-petals.js must never set preserveDrawingBuffer: true');

  const env = createMockDomEnv({
    htmlAttrs: {
      'data-ag-cs-palette': 'sakura',
      'data-ag-cs-theme': 'dark',
      'data-ag-cs-perf-mode': 'balanced',
      'data-ag-cs-motion': 'ultra',
    },
  });

  try {
    // Append companion CSS node to verify teardown removes both style + canvas
    const styleNode = env.makeNode('style', { id: 'ag-prism-sakura-css', text: '/* sakura */' });
    env.head.appendChild(styleNode);

    vm.runInNewContext(petalsSrc, env.sandbox);

    const canvas = env.doc.getElementById('ag-prism-sakura-canvas');
    assert.ok(canvas, 'sakura-petals.js must mount #ag-prism-sakura-canvas');
    assert.equal(canvas.style.pointerEvents, 'none', 'canvas must have pointer-events: none');
    assert.equal(String(canvas.style.zIndex), '9980', 'canvas must have z-index: 9980');
    assert.ok(env.ctxCalls.length >= 1 && env.ctxCalls[0].type === '2d', 'canvas must acquire 2d context');
    assert.notEqual(env.ctxCalls[0].options?.preserveDrawingBuffer, true, '2d context must not set preserveDrawingBuffer: true');
    assert.ok(env.sandbox.__agPrismSakuraPetals, 'window.__agPrismSakuraPetals must be exposed');
    assert.equal(env.pendingRafs.size, 1, 'sakura petals must schedule exactly 1 active rAF loop when awake');

    env.stepRaf(16);
    env.stepRaf(16);
    assert.ok(env.drawCalls.length > 0, 'stepping rAF frames must draw sakura petals');
    assert.equal(env.pendingRafs.size, 1, 'rAF loop must stay active while awake');

    // 1) document.hidden === true -> 0fps sleep + VRAM reclaim (width=0, height=0), wake on visible
    env.setHidden(true);
    await env.flushMutations();
    assert.equal(env.pendingRafs.size, 0, 'must sleep at 0fps (cancel rAF) when document.hidden === true');
    assert.equal(canvas.width, 0, 'must zero canvas.width for VRAM reclaim when hidden');
    assert.equal(canvas.height, 0, 'must zero canvas.height for VRAM reclaim when hidden');

    env.setHidden(false);
    await env.flushMutations();
    assert.equal(env.pendingRafs.size, 1, 'must wake rAF when document becomes visible');
    assert.ok(canvas.width > 0 && canvas.height > 0, 'must restore canvas dimensions on wake');

    // 2) win-blur (data-ag-cs-win-blur="1" / !document.hasFocus()) -> 0fps sleep & wake
    env.html.setAttribute('data-ag-cs-win-blur', '1');
    await env.flushMutations();
    assert.equal(env.pendingRafs.size, 0, 'must sleep at 0fps when data-ag-cs-win-blur="1"');
    env.html.removeAttribute('data-ag-cs-win-blur');
    await env.flushMutations();
    assert.equal(env.pendingRafs.size, 1, 'must wake when data-ag-cs-win-blur removed');

    env.setFocused(false);
    await env.flushMutations();
    assert.equal(env.pendingRafs.size, 0, 'must sleep at 0fps when !document.hasFocus()');
    env.setFocused(true);
    await env.flushMutations();
    assert.equal(env.pendingRafs.size, 1, 'must wake on window focus');

    // 3) performance mode -> 0fps sleep & wake
    env.html.setAttribute('data-ag-cs-perf-mode', 'performance');
    await env.flushMutations();
    assert.equal(env.pendingRafs.size, 0, 'must sleep at 0fps in performance mode');
    env.html.setAttribute('data-ag-cs-perf-mode', 'balanced');
    await env.flushMutations();
    assert.equal(env.pendingRafs.size, 1, 'must wake when leaving performance mode');

    // 4) motion="off" -> 0fps sleep & wake
    env.html.setAttribute('data-ag-cs-motion', 'off');
    await env.flushMutations();
    assert.equal(env.pendingRafs.size, 0, 'must sleep at 0fps when data-ag-cs-motion="off"');
    env.html.setAttribute('data-ag-cs-motion', 'ultra');
    await env.flushMutations();
    assert.equal(env.pendingRafs.size, 1, 'must wake when motion restored');

    // 5) reduced-motion + data-ag-cs-ignore-rm="1" + __agPrismReducedMotion override
    env.setReducedMotion(true);
    await env.flushMutations();
    assert.equal(env.pendingRafs.size, 0, 'must sleep at 0fps under prefers-reduced-motion: reduce');

    env.html.setAttribute('data-ag-cs-ignore-rm', '1');
    await env.flushMutations();
    assert.equal(env.pendingRafs.size, 1, 'data-ag-cs-ignore-rm="1" must override system reduced motion');

    env.sandbox.__agPrismReducedMotion = () => true;
    env.sandbox.dispatchEvent({ type: 'ag-prism-rm-change' });
    env.sandbox.__agPrismSakuraPetals.sync();
    await env.flushMutations();
    assert.equal(env.pendingRafs.size, 0, '__agPrismReducedMotion override returning true must pause petals');

    delete env.sandbox.__agPrismReducedMotion;
    env.html.removeAttribute('data-ag-cs-ignore-rm');
    env.setReducedMotion(false);
    await env.flushMutations();
    assert.equal(env.pendingRafs.size, 1, 'must wake once reduced motion clears');

    // 6) data-ag-pp-open="1" -> 0fps sleep & wake
    env.html.setAttribute('data-ag-pp-open', '1');
    await env.flushMutations();
    assert.equal(env.pendingRafs.size, 0, 'must sleep at 0fps when data-ag-pp-open="1"');
    env.html.removeAttribute('data-ag-pp-open');
    await env.flushMutations();
    assert.equal(env.pendingRafs.size, 1, 'must wake when data-ag-pp-open clears');

    // 7) Palette attribute change away from sakura tears down canvas, style, rAF, observer & global
    env.html.setAttribute('data-ag-cs-palette', 'obsidian');
    await env.flushMutations();
    assert.equal(env.pendingRafs.size, 0, 'palette switch away from sakura must cancel rAF');
    assert.equal(env.doc.getElementById('ag-prism-sakura-canvas'), null, 'palette switch must remove canvas');
    assert.equal(env.doc.getElementById('ag-prism-sakura-css'), null, 'palette switch must remove sakura CSS');
    assert.equal(env.sandbox.__agPrismSakuraPetals, undefined, 'palette switch must delete __agPrismSakuraPetals');

    // 8) Explicit destroy() cleans up everything and disconnects MutationObserver
    env.html.setAttribute('data-ag-cs-palette', 'sakura');
    env.head.appendChild(env.makeNode('style', { id: 'ag-prism-sakura-css', text: '/* sakura */' }));
    const obsCountBefore = env.observers.size;
    vm.runInNewContext(petalsSrc, env.sandbox);
    assert.ok(env.doc.getElementById('ag-prism-sakura-canvas'));
    assert.equal(env.pendingRafs.size, 1);

    env.sandbox.__agPrismSakuraPetals.destroy();
    const createdObservers = [...env.observers].slice(obsCountBefore);
    assert.ok(createdObservers.every((o) => o.disconnected), 'destroy() must disconnect MutationObserver');
    assert.equal(env.pendingRafs.size, 0, 'destroy() must cancel rAF');
    assert.equal(env.doc.getElementById('ag-prism-sakura-canvas'), null, 'destroy() must remove canvas');
    assert.equal(env.doc.getElementById('ag-prism-sakura-css'), null, 'destroy() must remove sakura CSS');
    assert.equal(env.sandbox.__agPrismSakuraPetals, undefined, 'destroy() must delete __agPrismSakuraPetals');

    // 9) REMOVE_EXPRESSION (src/channels/teardown.cjs) cleans up Sakura canvas, style & global
    env.head.appendChild(env.makeNode('style', { id: 'ag-prism-sakura-css', text: '/* sakura */' }));
    vm.runInNewContext(petalsSrc, env.sandbox);
    assert.ok(env.doc.getElementById('ag-prism-sakura-canvas'));
    assert.ok(cdp.REMOVE_EXPRESSION.includes('__agPrismSakuraPetals'), 'REMOVE_EXPRESSION must clean __agPrismSakuraPetals');

    vm.runInNewContext(cdp.REMOVE_EXPRESSION, env.sandbox);
    assert.equal(env.pendingRafs.size, 0, 'REMOVE_EXPRESSION must cancel rAF');
    assert.equal(env.doc.getElementById('ag-prism-sakura-canvas'), null, 'REMOVE_EXPRESSION must remove canvas');
    assert.equal(env.doc.getElementById('ag-prism-sakura-css'), null, 'REMOVE_EXPRESSION must remove sakura CSS');
    assert.equal(env.sandbox.__agPrismSakuraPetals, undefined, 'REMOVE_EXPRESSION must delete __agPrismSakuraPetals');
  } finally {
    env.dispose();
  }
});

function splitCssTopLevelRules(cssText) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < cssText.length; i++) {
    const ch = cssText[i];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        const rule = cssText.slice(start, i + 1);
        const bi = rule.indexOf('{');
        if (bi > 0) {
          out.push({
            selectors: splitSelectorList(rule.slice(0, bi)),
            body: rule.slice(bi + 1, -1),
          });
        }
        start = i + 1;
      }
    }
  }
  return out;
}

function splitSelectorList(raw) {
  const out = [];
  let depth = 0;
  let quote = '';
  let start = 0;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (c === '\\') {
      i++;
      continue;
    }
    if (quote) {
      if (c === quote) quote = '';
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
    } else if (c === '(' || c === '[') {
      depth++;
    } else if ((c === ')' || c === ']') && depth > 0) {
      depth--;
    } else if (c === ',' && depth === 0) {
      const part = raw.slice(start, i).trim();
      if (part) out.push(part);
      start = i + 1;
    }
  }
  const tail = raw.slice(start).trim();
  if (tail) out.push(tail);
  return out;
}

function compareSpec(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

function computeCssSpecificity(selector) {
  let s = String(selector || '').trim();
  let a = 0;
  let b = 0;
  let c = 0;
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const q = ch;
      i++;
      while (i < s.length && s[i] !== q) {
        if (s[i] === '\\') i++;
        i++;
      }
      i++;
      continue;
    }
    if (ch === '[') {
      b++;
      i++;
      let q = '';
      while (i < s.length) {
        if (s[i] === '\\') {
          i += 2;
          continue;
        }
        if (q) {
          if (s[i] === q) q = '';
        } else if (s[i] === '"' || s[i] === "'") {
          q = s[i];
        } else if (s[i] === ']') {
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (ch === '#') {
      a++;
      i++;
      while (i < s.length && /[\w-]/.test(s[i])) i++;
      continue;
    }
    if (ch === '.') {
      b++;
      i++;
      while (i < s.length && /[\w-]/.test(s[i])) i++;
      continue;
    }
    if (ch === ':') {
      if (s[i + 1] === ':') {
        c++;
        i += 2;
        while (i < s.length && /[\w-]/.test(s[i])) i++;
        continue;
      }
      i++;
      const nameStart = i;
      while (i < s.length && /[\w-]/.test(s[i])) i++;
      const name = s.slice(nameStart, i).toLowerCase();
      if (s[i] === '(') {
        let depth = 1;
        i++;
        const argStart = i;
        let q = '';
        while (i < s.length && depth > 0) {
          if (s[i] === '\\') {
            i += 2;
            continue;
          }
          if (q) {
            if (s[i] === q) q = '';
          } else if (s[i] === '"' || s[i] === "'") {
            q = s[i];
          } else if (s[i] === '(') depth++;
          else if (s[i] === ')') depth--;
          i++;
        }
        const arg = s.slice(argStart, i - 1);
        if (name === 'not' || name === 'is' || name === 'has') {
          let maxSub = [0, 0, 0];
          for (const sub of splitSelectorList(arg)) {
            const sp = computeCssSpecificity(sub);
            if (compareSpec(sp, maxSub) > 0) maxSub = sp;
          }
          a += maxSub[0];
          b += maxSub[1];
          c += maxSub[2];
        } else if (name !== 'where') {
          b++;
        }
      } else {
        if (name === 'before' || name === 'after' || name === 'first-line' || name === 'first-letter') c++;
        else b++;
      }
      continue;
    }
    if (/[a-zA-Z_-]/.test(ch)) {
      c++;
      while (i < s.length && /[\w-]/.test(s[i])) i++;
      continue;
    }
    i++;
  }
  return [a, b, c];
}

test('7. CSS Specificity Regression: vendor/sakura/sakura-theme.css strictly outranks competing style.css rules', () => {
  const styleFlat = minifyCss(flattenNestedCss(minifyCss(fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8'))));
  const sakuraFlat = minifyCss(flattenNestedCss(fs.readFileSync(path.join(ROOT, 'vendor', 'sakura', 'sakura-theme.css'), 'utf8')));
  const styleRules = splitCssTopLevelRules(styleFlat);
  const sakuraRules = splitCssTopLevelRules(sakuraFlat);

  // 1) Dark & Light root tokens (--background / --primary / --_k0) must strictly outrank style.css root rules
  const styleRootRules = styleRules.filter((r) =>
    r.selectors.some((s) => /^html(?:\[|$)/.test(s) && !s.includes(' ')) &&
    /--background\s*:|--primary\s*:|--_k0\s*:/.test(r.body)
  );
  assert.ok(styleRootRules.length > 0, 'style.css must contain root token rules');
  const maxStyleRootSpec = styleRootRules.reduce((max, r) => {
    for (const s of r.selectors) {
      const sp = computeCssSpecificity(s);
      if (compareSpec(sp, max) > 0) max = sp;
    }
    return max;
  }, [0, 0, 0]);

  const sakuraRootRules = sakuraRules.filter((r) => /--background\s*:|--primary\s*:|--_k0\s*:/.test(r.body));
  assert.ok(sakuraRootRules.length >= 2, 'sakura-theme.css must define Dark and Light root token rules');
  for (const r of sakuraRootRules) {
    for (const sel of r.selectors) {
      const sp = computeCssSpecificity(sel);
      assert.ok(
        compareSpec(sp, maxStyleRootSpec) > 0,
        `Sakura root selector "${sel}" (${sp}) must strictly outrank style.css root max (${maxStyleRootSpec})`
      );
    }
  }

  // 2) #ag-cs-settings-sec and [role="group"] (segmented controls) must strictly outrank style.css #ag-cs-settings-sec rules
  const styleSettingsSpecs = styleRules
    .flatMap((r) => r.selectors)
    .filter((s) => s.includes('#ag-cs-settings-sec'))
    .map(computeCssSpecificity);
  assert.ok(styleSettingsSpecs.length > 0, 'style.css must style #ag-cs-settings-sec');
  const maxStyleSettingsSpec = styleSettingsSpecs.reduce((m, sp) => (compareSpec(sp, m) > 0 ? sp : m), [0, 0, 0]);

  const sakuraSettingsSels = sakuraRules
    .flatMap((r) => r.selectors)
    .filter((s) => s.includes('#ag-cs-settings-sec'));
  assert.ok(
    sakuraSettingsSels.some((s) => s.includes('[role="group"]')),
    'sakura-theme.css must style #ag-cs-settings-sec [role="group"] segmented controls'
  );
  for (const sel of sakuraSettingsSels) {
    const sp = computeCssSpecificity(sel);
    assert.ok(
      compareSpec(sp, maxStyleSettingsSpec) > 0,
      `Sakura settings selector "${sel}" (${sp}) must strictly outrank style.css max (${maxStyleSettingsSpec})`
    );
  }

  // 3) Core overlays must strictly outrank style.css base frosted-glass overlay rules
  const overlayTokens = [
    '.agy-overlay',
    '.aux-drawer-popup',
    '.agy-toast',
    '[data-testid="side-question-panel"]',
    '.agy-fastpick',
    '[data-testid="slash-command-menu"]',
    '[data-peek-surface]',
    '[data-ag-cs-overview-shell="1"]',
  ];
  for (const tok of overlayTokens) {
    const styleBaseSpecs = styleRules
      .filter((r) => r.body.includes('backdrop-filter') && !r.body.includes('backdrop-filter:none'))
      .flatMap((r) => r.selectors)
      .filter((s) => s.includes(tok))
      .map(computeCssSpecificity);
    assert.ok(styleBaseSpecs.length > 0, `style.css must have base overlay rule for ${tok}`);
    const maxStyleOverlay = styleBaseSpecs.reduce((m, sp) => (compareSpec(sp, m) > 0 ? sp : m), [0, 0, 0]);

    const sakuraOverlaySels = sakuraRules
      .filter((r) => r.body.includes('backdrop-filter') && !r.body.includes('backdrop-filter:none'))
      .flatMap((r) => r.selectors)
      .filter((s) => s.includes(tok));
    assert.ok(sakuraOverlaySels.length >= 2, `sakura-theme.css must style Dark + Light overlay ${tok}`);
    for (const sel of sakuraOverlaySels) {
      const sp = computeCssSpecificity(sel);
      assert.ok(
        compareSpec(sp, maxStyleOverlay) > 0,
        `Sakura overlay "${sel}" (${sp}) must strictly outrank style.css (${maxStyleOverlay})`
      );
    }
  }

  // 4) perf-mode="performance" & motion="off" backdrop-filter:none rules must outrank BOTH style.css perf-mode & Sakura base overlays
  const stylePerfSpecs = styleRules
    .filter((r) => r.body.includes('backdrop-filter:none'))
    .flatMap((r) => r.selectors)
    .filter((s) => s.includes('data-ag-cs-perf-mode="performance"') || s.includes('data-ag-cs-motion="off"'))
    .map(computeCssSpecificity);
  assert.ok(stylePerfSpecs.length > 0, 'style.css must declare perf/motion backdrop-filter:none rules');
  const maxStylePerf = stylePerfSpecs.reduce((m, sp) => (compareSpec(sp, m) > 0 ? sp : m), [0, 0, 0]);

  const maxSakuraOverlay = sakuraRules
    .filter((r) => r.body.includes('backdrop-filter') && !r.body.includes('backdrop-filter:none'))
    .flatMap((r) => r.selectors)
    .map(computeCssSpecificity)
    .reduce((m, sp) => (compareSpec(sp, m) > 0 ? sp : m), [0, 0, 0]);

  const sakuraPerfRules = sakuraRules.filter((r) => r.body.includes('backdrop-filter:none'));
  assert.ok(sakuraPerfRules.length >= 1, 'sakura-theme.css must declare perf-mode/motion=off backdrop-filter:none rule');
  const sakuraPerfSels = sakuraPerfRules.flatMap((r) => r.selectors);
  assert.ok(sakuraPerfSels.some((s) => s.includes('data-ag-cs-perf-mode="performance"')));
  assert.ok(sakuraPerfSels.some((s) => s.includes('data-ag-cs-motion="off"')));
  for (const sel of sakuraPerfSels) {
    const sp = computeCssSpecificity(sel);
    assert.ok(
      compareSpec(sp, maxStylePerf) > 0 && compareSpec(sp, maxSakuraOverlay) > 0,
      `Sakura perf/motion rule "${sel}" (${sp}) must outrank style.css perf (${maxStylePerf}) and Sakura base overlay (${maxSakuraOverlay})`
    );
  }
});
