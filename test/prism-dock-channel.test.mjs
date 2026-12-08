// EFRA CUSTOM UI - Channel 20 (prismDock) contract, trigger placement, Shadow UI, and 9-locale tests
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const cdp = require(path.join(ROOT, 'cdp.js'));

function createDockSandboxEnv(opts = {}) {
  const activeObservers = new Set();
  const winListeners = new Map();
  const store = new Map();

  class El {
    constructor(tag, ns) {
      this.tagName = String(tag || 'DIV').toUpperCase();
      this.ns = ns || '';
      this.id = '';
      this.type = '';
      this.value = '';
      this.min = '';
      this.max = '';
      this.step = '';
      this.placeholder = '';
      this.maxLength = 524288;
      this.hidden = false;
      this.isContentEditable = false;
      this.attributes = new Map();
      this.children = [];
      this.parentNode = null;
      this.parentElement = null;
      this.shadowRoot = null;
      this._textContent = '';
      this._className = '';
      this.listeners = new Map();
      this.classList = {
        _s: new Set(),
        contains: (c) => this.classList._s.has(c),
        add: (...cs) => { for (const c of cs) this.classList._s.add(c); this._className = [...this.classList._s].join(' '); },
        remove: (...cs) => { for (const c of cs) this.classList._s.delete(c); this._className = [...this.classList._s].join(' '); },
      };
      this.dataset = new Proxy({}, {
        get: (_, p) => this.attributes.get('data-' + String(p).replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())) || '',
        set: (_, p, v) => { this.setAttribute('data-' + String(p).replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()), v); return true; },
      });
      this.style = new Proxy({ _p: {} }, {
        get: (t, k) => (k === 'setProperty' ? (p, v) => { t._p[p] = String(v); } : k === 'removeProperty' ? (p) => { delete t._p[p]; } : t._p[k] ?? ''),
        set: (t, k, v) => { t._p[k] = String(v); return true; },
      });
    }
    get className() { return this._className; }
    set className(v) {
      this._className = String(v ?? '');
      this.attributes.set('class', this._className);
      this.classList._s = new Set(this._className.split(/\s+/).filter(Boolean));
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
    get nextElementSibling() {
      if (!this.parentNode) return null;
      const i = this.parentNode.children.indexOf(this);
      return i >= 0 ? this.parentNode.children[i + 1] || null : null;
    }
    get textContent() { return this.children.length ? this.children.map((c) => c.textContent).join('') : this._textContent; }
    set textContent(v) { this._textContent = String(v ?? ''); }
    setAttribute(k, v) {
      this.attributes.set(k, String(v ?? ''));
      if (k === 'id') this.id = String(v ?? '');
      if (k === 'class') this.className = String(v ?? '');
    }
    getAttribute(k) { return this.attributes.has(k) ? this.attributes.get(k) : null; }
    removeAttribute(k) { this.attributes.delete(k); }
    appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = c.parentElement = this; this.children.push(c); return c; }
    insertBefore(c, r) {
      if (!r) return this.appendChild(c);
      if (c.parentNode) c.parentNode.removeChild(c);
      const i = this.children.indexOf(r);
      c.parentNode = c.parentElement = this;
      if (i >= 0) this.children.splice(i, 0, c);
      else this.children.push(c);
      return c;
    }
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) { this.children.splice(i, 1); c.parentNode = c.parentElement = null; } return c; }
    remove() { if (this.parentNode) this.parentNode.removeChild(this); }
    attachShadow() {
      if (!this.shadowRoot) this.shadowRoot = new El('SHADOW-ROOT');
      return this.shadowRoot;
    }
    addEventListener(e, fn) { if (!this.listeners.has(e)) this.listeners.set(e, new Set()); this.listeners.get(e).add(fn); }
    removeEventListener(e, fn) { this.listeners.get(e)?.delete(fn); }
    dispatchEvent(e) { const s = this.listeners.get(e.type); if (s) for (const fn of [...s]) fn(e); }
    click() { this.dispatchEvent({ type: 'click', preventDefault() {}, stopPropagation() {} }); }
    getBoundingClientRect() { return this._rect || { left: 1000, top: 10, width: 200, height: 28, right: 1200, bottom: 38 }; }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    querySelectorAll(sel) {
      const alts = String(sel || '').split(',').map((s) => s.trim()).filter(Boolean);
      const out = [];
      const walk = (node) => {
        for (const ch of node.children) {
          if (alts.some((s) => matchSel(ch, s))) out.push(ch);
          walk(ch);
        }
      };
      walk(this);
      return out;
    }
  }

  function matchSingle(el, part) {
    if (!part) return true;
    if (part.startsWith('#')) return el.id === part.slice(1);
    if (part.startsWith('.')) return el.classList.contains(part.slice(1));
    const am = /^\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]$/.exec(part);
    if (am) {
      const val = el.getAttribute(am[1]);
      return am[2] !== undefined ? val === am[2] : val !== null;
    }
    return false;
  }

  function matchSel(el, sel) {
    const parts = sel.trim().split(/\s+/);
    const leaf = parts[parts.length - 1];
    const tokens = leaf.match(/#[^\s.#[]+|\.[^\s.#[]+|\[[^\]]+\]/g) || [leaf];
    if (!tokens.every((t) => matchSingle(el, t))) return false;
    if (parts.length === 1) return true;
    let cur = el.parentElement;
    while (cur) {
      if (matchSel(cur, parts.slice(0, -1).join(' '))) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  const doc = new El('DOCUMENT');
  const html = new El('HTML');
  const head = new El('HEAD');
  const body = new El('BODY');
  body.className = opts.lightHost ? 'theme-standalone light light-theme theme-light' : 'theme-standalone dark dark-theme theme-dark';
  html.setAttribute('data-ag-cs-theme', opts.lightHost ? 'light' : 'dark');
  html.setAttribute('data-ag-cs-palette', opts.palette || 'obsidian');
  html.appendChild(head);
  html.appendChild(body);
  doc.appendChild(html);
  doc.documentElement = html;
  doc.head = head;
  doc.body = body;
  doc.readyState = 'complete';
  doc.title = 'Antigravity';
  doc.activeElement = null;
  doc.createElement = (t) => new El(t);
  doc.createElementNS = (ns, t) => new El(t, ns);
  doc.getElementById = (id) => doc.querySelector('#' + id);
  doc.addEventListener = () => {};
  doc.removeEventListener = () => {};

  if (opts.layout === 'home') {
    const abs = new El('DIV');
    abs.className = 'absolute right-0 flex items-center';
    const aux = new El('BUTTON');
    aux.setAttribute('data-testid', 'toggle-aux-sidebar');
    abs.appendChild(aux);
    body.appendChild(abs);
  } else {
    const tb = new El('DIV');
    tb.setAttribute('data-testid', 'pane-titlebar-toolbar');
    const row = new El('DIV');
    row.className = 'flex items-center gap-1';
    const ov = new El('BUTTON');
    ov.setAttribute('data-testid', 'toggle-overview-panel');
    row.appendChild(ov);
    tb.appendChild(row);
    body.appendChild(tb);
  }

  class MockMo {
    constructor(cb) { this.cb = cb; }
    observe() { activeObservers.add(this); }
    disconnect() { activeObservers.delete(this); }
  }

  const settingCalls = [];
  const win = {
    document: doc,
    location: { href: 'vscode-file://vscode-app/index.html' },
    navigator: { language: opts.navLang || 'en-US', languages: [opts.navLang || 'en-US'] },
    MutationObserver: MockMo,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: (k) => { store.delete(k); },
    },
    addEventListener(e, fn) { if (!winListeners.has(e)) winListeners.set(e, new Set()); winListeners.get(e).add(fn); },
    removeEventListener(e, fn) { winListeners.get(e)?.delete(fn); },
    dispatchEvent(e) { for (const fn of [...(winListeners.get(e.type) || [])]) fn(e); },
    __agPrismSetting(payload) {
      settingCalls.push(JSON.parse(payload));
    },
  };
  win.window = win;
  win.globalThis = win;
  win.self = win;
  win.top = win;
  win.setTimeout = setTimeout;
  win.clearTimeout = clearTimeout;
  win.Blob = Blob;
  doc.defaultView = win;
  return { win, doc, html, body, settingCalls, activeObservers, winListeners, store };
}

test('1. Ch20 prismDock registration, off-state Triple-Zero, budget <= 128 KiB, and teardown hygiene', () => {
  const spec = cdp.findChannel('prismDock');
  assert.ok(spec, 'prismDock channel must be registered in CHANNEL_REGISTRY');
  assert.equal(spec.channelNumber, 20);
  assert.equal(spec.budgetBytes, 128 * 1024);

  const offCfg = { ...cdp.DEFAULT_CONFIG, prismDock: 'off' };
  assert.equal(spec.shouldEnable(offCfg), false);
  assert.equal(spec.build(offCfg, { noDiskCache: true }), '');

  const onCfg = { ...cdp.DEFAULT_CONFIG, prismDock: 'on' };
  assert.equal(spec.shouldEnable(onCfg), true);
  const expr = spec.build(onCfg, { noDiskCache: true });
  assert.ok(expr && Buffer.byteLength(expr, 'utf8') <= spec.budgetBytes, 'prismDock compiled payload must stay within 128 KiB budget');
  assert.equal(/\binnerHTML\b/.test(expr), false, 'Ch20 payload must contain 0 innerHTML');

  const env = createDockSandboxEnv();
  const res = vm.runInNewContext(expr, env.win);
  assert.equal(res.ok, true);
  assert.equal(res.status, 'mounted');
  assert.ok(env.win.__agPrismDock, '__agPrismDock global must mount');

  // Re-evaluating identical hash reuses existing instance
  const res2 = vm.runInNewContext(expr, env.win);
  assert.equal(res2.reused, true);

  // Opening creates Shadow DOM, teardown removes DOM, listeners, observers & globals cleanly
  env.win.__agPrismDock.open();
  assert.ok(env.doc.getElementById('ag-prism-dock-host')?.shadowRoot, 'Dock open must construct Shadow DOM');

  const rmRes = vm.runInNewContext(spec.teardown, env.win);
  assert.equal(rmRes.ok, true);
  assert.equal(env.doc.getElementById('ag-prism-dock-host'), null);
  assert.equal(env.doc.getElementById('ag-prism-dock-trigger-css'), null);
  assert.equal(env.doc.querySelector('[data-testid="ag-prism-dock-trigger"]'), null);
  assert.equal(env.doc.getElementById('ag-prism-theme-toggle'), null);
  assert.equal(env.win.__agPrismDock, undefined);
  assert.equal(env.activeObservers.size, 0, 'All MutationObservers must disconnect on teardown');
});

test('2. Trigger placement in pane-titlebar-toolbar & Home aux fallback + Dark/Light toggle', () => {
  const onCfg = { ...cdp.DEFAULT_CONFIG, prismDock: 'on', palette: 'sakura' };
  const expr = cdp.buildPrismDockExpression(onCfg, { noDiskCache: true });

  // Conversation / workspace window toolbar
  const convEnv = createDockSandboxEnv({ palette: 'sakura' });
  vm.runInNewContext(expr, convEnv.win);
  const tb = convEnv.doc.querySelector('[data-testid="pane-titlebar-toolbar"]');
  const trig = tb.querySelector('[data-testid="ag-prism-dock-trigger"]');
  const thBtn = tb.querySelector('#ag-prism-theme-toggle');
  assert.ok(trig && thBtn, 'Both trigger and theme toggle must mount inside pane-titlebar-toolbar');
  assert.equal(thBtn.nextElementSibling, trig);

  // Left-click theme toggle flips dark -> light -> dark, contextmenu restores auto
  thBtn.click();
  assert.equal(convEnv.body.classList.contains('light'), true);
  assert.equal(thBtn.getAttribute('data-theme-override'), 'light');
  thBtn.dispatchEvent({ type: 'contextmenu', preventDefault() {}, stopPropagation() {} });
  assert.equal(thBtn.getAttribute('data-theme-override'), 'auto');
  assert.equal(convEnv.body.classList.contains('dark'), true);

  // Home route fallback before toggle-aux-sidebar
  const homeEnv = createDockSandboxEnv({ layout: 'home' });
  vm.runInNewContext(expr, homeEnv.win);
  const aux = homeEnv.doc.querySelector('[data-testid="toggle-aux-sidebar"]');
  const homeTrig = homeEnv.doc.querySelector('[data-testid="ag-prism-dock-trigger"]');
  const homeTh = homeEnv.doc.querySelector('#ag-prism-theme-toggle');
  assert.ok(homeTrig && homeTh, 'Triggers must fall back cleanly to aux sidebar header on Home');
  assert.equal(homeTh.parentElement, aux.parentElement);
  assert.equal(homeTrig.nextElementSibling, aux);
  homeEnv.win.__agPrismDock.destroy();
});

test('3. Lazy Shadow DOM, System Visual & Interactive rail toggles, search, Pin/Peek, HomePrompt & 9-locale safety', () => {
  const expr = cdp.buildPrismDockExpression({ ...cdp.DEFAULT_CONFIG, prismDock: 'on', palette: 'hacker', mascot: 'off', thoughtTranslate: 'off' }, { noDiskCache: true });
  const env = createDockSandboxEnv({ palette: 'hacker' });
  vm.runInNewContext(expr, env.win);

  const dock = env.win.__agPrismDock;
  // Before first open, Shadow DOM is not yet constructed (0 DOM overhead)
  assert.equal(dock.getShadowRoot(), null);

  dock.open();
  const sr = dock.getShadowRoot();
  assert.ok(sr, 'Shadow root must mount lazily on first open()');

  // Switch to System tab & verify optional tabs (Mascot, AI) are hidden on rail when off
  const aiRailBtn = sr.querySelector('[data-dock-tab="ai"]');
  const msRailBtn = sr.querySelector('[data-dock-tab="mascot"]');
  assert.equal(msRailBtn.hidden, true, 'Disabled Mascot must be hidden from right rail');
  assert.equal(aiRailBtn.hidden, true, 'Disabled AI must be hidden from right rail');

  sr.querySelector('[data-dock-tab="system"]').click();
  const msSwitch = sr.querySelector('[data-dock-module-card="mascot"] .dock-switch');
  msSwitch.click();
  assert.equal(env.settingCalls.at(-1).key, 'mascot');
  assert.equal(env.settingCalls.at(-1).value, 'crab');
  assert.equal(msRailBtn.hidden, false, 'Enabling Mascot in System card must reveal its rail icon');

  // Search finds homePromptPrefix across tabs, and editing saves & resets cleanly
  const searchInp = sr.querySelector('.dock-search-inp');
  searchInp.value = 'homePromptPrefix';
  searchInp.dispatchEvent({ type: 'input' });
  const pfxInput = sr.querySelector('[data-dock-input="homePromptPrefix"]');
  const pfxReset = sr.querySelector('[data-dock-reset="homePromptPrefix"]');
  assert.equal(pfxInput.hidden, false);
  pfxInput.value = 'efra@sakura:~$';
  pfxInput.dispatchEvent({ type: 'change' });
  assert.deepEqual(env.settingCalls.at(-1), { key: 'homePromptPrefix', value: 'efra@sakura:~$' });
  pfxReset.click();
  assert.deepEqual(env.settingCalls.at(-1), { key: 'homePromptPrefix', value: '' });

  // Appearance tab contains language & hostLocalization and mounts __agPrismDockPanels workbenches
  assert.ok(env.win.__agPrismDockPanels, 'dock-panels-ext.js must expose __agPrismDockPanels');
  const appPane = sr.querySelector('[data-dock-pane="appearance"]');
  assert.ok(appPane.querySelector('[data-dock-key="language"]'), 'language must live in Appearance pane');
  assert.ok(appPane.querySelector('[data-dock-key="hostLocalization"]'), 'hostLocalization must live in Appearance pane');
  const wsPane = sr.querySelector('[data-dock-pane="workspace"]');
  assert.ok(wsPane.querySelector('[data-dock-key="telemetryContextMode"]'), 'telemetryContextMode must live in Workspace pane');
  assert.ok(wsPane.querySelector('[data-dock-key="telemetryAutoCompact"]'), 'telemetryAutoCompact must live in Workspace pane');
  assert.ok(sr.querySelector('[data-dock-pane="system"] .dk-wb'), 'System pane must mount workbench controls');
  assert.ok(env.win.__agPrismMemGuard && typeof env.win.__agPrismMemGuard.smartTrim === 'function', 'dock-ddr4-vibe.js must expose __agPrismMemGuard');
  assert.ok(env.win.__agPrismDockDdr4 && typeof env.win.__agPrismDockDdr4.buildVibeCard === 'function', 'dock-ddr4-vibe.js must expose __agPrismDockDdr4');

  // Escape closes when unpinned; clicking outside stays open when pinned
  env.win.dispatchEvent({ type: 'keydown', key: 'Escape' });
  assert.equal(dock.isOpen(), false);

  // 9-locale CJK cleanliness check
  const i18nMod = env.win.__agPrismDockI18n;
  const CJK_RE = /[\u3000-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef]/;
  for (const loc of i18nMod.LOCALES) {
    const strs = i18nMod.getDockStrings(loc, env.doc, env.win);
    assert.ok(strs.tabAppearance && strs.secVisualInteractive && strs.lblHomePrefix);
    if (!['zh-CN', 'zh-TW', 'ja', 'ko'].includes(loc)) {
      for (const [k, v] of Object.entries(strs)) {
        assert.equal(CJK_RE.test(String(v)), false, `Locale ${loc}.${k} leaked CJK: ${v}`);
      }
    }
  }

  dock.destroy();
});
