import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { handleDockBinding, resolveWallpaperExtendedAction, sendSettingAck } from '../src/daemon/dock-rpc.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const { validateConfigEntry } = require(path.join(ROOT, 'src/config/schema.cjs'));

function makeMockRpc(initialCfg = {}) {
  let cfg = { palette: 'hacker', accentTone: 'follow', hiddenDockTabs: '', ...initialCfg };
  const evals = [];
  const rpc = {
    getCdp: () => ({
      DEFAULT_CONFIG: { palette: 'obsidian', accentTone: 'follow', hiddenDockTabs: '' },
      readConfig: () => ({ ...cfg }),
    }),
    channelOrchestrator: {
      isRunning: () => true,
      updateConfigBatch(entries) {
        if (!entries || typeof entries !== 'object') return false;
        cfg = { ...cfg, ...entries };
        return true;
      },
    },
    invokeBroadcastConfigRefresh: async () => {},
  };
  const entry = { sidebarDocument: 1, session: { closed: false }, contextFrames: new Map() };
  const helpers = {
    isTrustedHostContext: () => true,
    sendFireAndForgetEval: async (_s, expr) => { evals.push(expr); },
  };
  return { rpc, entry, helpers, evals, getCfg: () => cfg };
}

test('Dock RPC handles all Dock v2 button actions with ok:true and zero unsupported errors', async () => {
  const { rpc, entry, helpers, evals, getCfg } = makeMockRpc();
  const call = (id, action, payload = {}) =>
    handleDockBinding(rpc, entry, JSON.stringify({ id, action, payload }), 1, helpers);

  const actions = [
    ['get-state', {}],
    ['config-patch', { entries: { palette: 'hacker', accentTone: 'follow' } }],
    ['config-export', {}],
    ['config-import', { json: JSON.stringify({ config: { palette: 'sakura' } }) }],
    ['module-disable', { moduleId: 'mascot' }],
    ['modules-catalog', {}],
    ['module-enable', { moduleId: 'mascot' }],
    ['dlc-state', {}],
    ['snapshot-list', {}],
    ['proxy-get', {}],
    ['host-bridge-open-settings', {}],
    ['host-bridge-probe', {}],
    ['mascot-stage-open', {}],
    ['llm-state', {}],
    ['thought-prefs-get', {}],
    ['suggester-prefs-get', {}],
    ['config-reset', {}],
  ];

  let id = 1;
  for (const [act, payload] of actions) {
    const res = await call(id++, act, payload);
    assert.equal(res.ok, true, `action ${act} must return ok:true, got ${JSON.stringify(res)}`);
  }

  const modRes = await call(id++, 'modules-catalog', {});
  assert.equal(Array.isArray(modRes.modules), true);
  assert.deepEqual(modRes.modules.map((m) => m.id), ['wallpaper', 'mascot', 'ai']);
  assert.equal(typeof modRes.modules[0].enabled, 'boolean');

  assert.equal(getCfg().palette, 'obsidian');
  assert.equal(evals.length, actions.length + 1);
  assert.ok(evals[0].includes('__agPrismDockResolve(1,'));

  await sendSettingAck(rpc, entry, { id: 99 }, true, 1, helpers.sendFireAndForgetEval);
  assert.ok(evals.at(-1).includes('__agPrismSettingResolve(99,'));
});

test('Wallpaper extended action adapter maps Dock v2 get-state, steam, and optics reset cleanly', async () => {
  const svc = {
    handleAction: async (act, p) => ({ ok: true, action: act, config: { enabled: true, ...(p || {}) } }),
  };
  const st = await resolveWallpaperExtendedAction(svc, 'get-state', {});
  assert.equal(st.ok, true);
  assert.equal(st.serverRunning, true);
  assert.equal(st.config.enabled, true);

  const steam = await resolveWallpaperExtendedAction(svc, 'detect-steam', {});
  assert.equal(steam.ok, true);
  assert.deepEqual(steam.items, []);

  const rst = await resolveWallpaperExtendedAction(svc, 'reset-optics-field', { field: 'opacity' });
  assert.equal(rst.ok, true);
  assert.equal(rst.config.opacity, 0.36);
});

test('All rendered Dock v2 tab buttons & switches execute without error and only patch schema-valid keys', async () => {
  class MiniEl {
    constructor(tag) {
      this.nodeType = 1;
      this.tagName = String(tag || 'DIV').toUpperCase();
      this.nodeName = this.tagName;
      this.children = [];
      this.childNodes = this.children;
      this.attrs = new Map();
      this.listeners = new Map();
      this.style = {};
      this.className = '';
      this.textContent = '';
      this.value = '';
      this.hidden = false;
      this.disabled = false;
      this.checked = false;
      this.classList = {
        add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false,
      };
    }
    setAttribute(k, v) { this.attrs.set(k, String(v)); if (k === 'class') this.className = String(v); }
    getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
    removeAttribute(k) { this.attrs.delete(k); }
    appendChild(c) { if (c && typeof c === 'object') { c.parentNode = this; this.children.push(c); } return c; }
    remove() { if (this.parentNode) { const i = this.parentNode.children.indexOf(this); if (i >= 0) this.parentNode.children.splice(i, 1); } }
    replaceChildren(...cs) { this.children.length = 0; for (const c of cs) this.appendChild(c); }
    addEventListener(ev, fn) { if (!this.listeners.has(ev)) this.listeners.set(ev, []); this.listeners.get(ev).push(fn); }
    click() {
      if (this.disabled) return;
      for (const fn of this.listeners.get('click') || []) fn({ stopPropagation() {}, preventDefault() {}, target: this, currentTarget: this });
    }
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        for (const c of n.children || []) {
          if (sel === 'button' && c.tagName === 'BUTTON') out.push(c);
          else if (sel === '[role="switch"]' && c.getAttribute('role') === 'switch') out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }
  const doc = {
    createElement: (t) => new MiniEl(t),
    createTextNode: (s) => ({ nodeType: 3, textContent: String(s) }),
    body: new MiniEl('BODY'),
    documentElement: new MiniEl('HTML'),
    querySelector: () => null,
    dispatchEvent: () => true,
  };
  const lsMap = new Map();
  const win = {
    document: doc,
    location: { pathname: '/workspace/efra' },
    localStorage: {
      getItem: (k) => (lsMap.has(k) ? lsMap.get(k) : null),
      setItem: (k, v) => lsMap.set(k, String(v)),
      removeItem: (k) => lsMap.delete(k),
      get length() { return lsMap.size; },
      key: (i) => [...lsMap.keys()][i] || null,
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  const bridges = require(path.join(ROOT, 'vendor/prism-dock/dock-bridges.js'));
  const store = require(path.join(ROOT, 'vendor/prism-dock/dock-store.js'));
  const uiKit = require(path.join(ROOT, 'vendor/prism-dock/dock-ui-kit.js'));
  const ddr4 = require(path.join(ROOT, 'vendor/prism-dock/dock-ddr4-vibe.js'));
  const tabApp = require(path.join(ROOT, 'vendor/prism-dock/dock-tab-appearance.js'));
  const tabWs = require(path.join(ROOT, 'vendor/prism-dock/dock-tab-workspace.js'));
  const tabMas = require(path.join(ROOT, 'vendor/prism-dock/dock-tab-mascot.js'));
  const tabSysAbout = require(path.join(ROOT, 'vendor/prism-dock/dock-tab-system-about.js'));
  const tabSysMods = require(path.join(ROOT, 'vendor/prism-dock/dock-tab-system-modules.js'));
  const tabSys = require(path.join(ROOT, 'vendor/prism-dock/dock-tab-system.js'));

  const { rpc, entry, helpers } = makeMockRpc();
  const invalidKeys = [];
  const humanErrors = [];
  const cfg = {
    palette: 'hacker', accentTone: 'follow', themeOverride: 'dark', homeLayout: 'studio',
    telemetryModule: 'auto', telemetryQuotaMode: 'compact', telemetryContextMode: 'vial',
    periodicModelPicker: 'standard', mascot: 'off', language: 'en', hostLocalization: 'auto',
    hiddenDockTabs: '',
  };
  const ctx = {
    doc, win, bridges, store, uiKit, ddr4,
    state: { config: cfg, lang: 'en', open: true, activeSubtab: 'general' },
    t: (k, fb) => (typeof fb === 'string' ? fb : k),
    patchConfig: async (patch) => {
      for (const [k, v] of Object.entries(patch || {})) {
        if (!validateConfigEntry(k, v)) invalidKeys.push(`${k}=${JSON.stringify(v)}`);
        cfg[k] = v;
      }
      return { ok: true, config: { ...cfg } };
    },
    callDock: async (act, p) => handleDockBinding(rpc, entry, JSON.stringify({ id: 1, action: act, payload: p || {} }), 1, helpers),
    callRepo: async () => ({ ok: true, totalMb: 120, mainCount: 5, subagentCount: 2, subagentMb: 10, upToDate: true }),
    showHumanError: (e) => humanErrors.push(e),
    toast: () => {},
    openModal: () => ({ close() {} }),
    refresh: () => {},
    onTabCleanup: () => {},
  };

  let clickedCount = 0;
  for (const [name, fn] of [
    ['appearance', (c) => tabApp.render(c, ctx)],
    ['workspace', (c) => tabWs.render(c, ctx)],
    ['mascot', (c) => tabMas.render(c, ctx)],
    ['system-about', (c) => tabSysAbout.renderAbout(c, ctx)],
    ['system-modules', (c) => { ctx.state.activeSubtab = 'modules'; tabSysMods.renderModules(c, ctx); }],
    ['system-general', (c) => { ctx.state.activeSubtab = 'general'; tabSys.render(c, ctx); }],
  ]) {
    const host = new MiniEl('DIV');
    fn(host);
    await new Promise((r) => setTimeout(r, 10));
    const btns = host.querySelectorAll('button');
    assert.ok(btns.length > 0, `tab ${name} should render buttons`);
    for (const b of btns) {
      b.click();
      clickedCount += 1;
    }
    await new Promise((r) => setTimeout(r, 10));
  }

  assert.ok(clickedCount >= 40, `expected >= 40 buttons tested across tabs, got ${clickedCount}`);
  assert.deepEqual(invalidKeys, [], `Dock buttons patched schema-invalid keys: ${invalidKeys.join(', ')}`);
  assert.deepEqual(humanErrors, [], `Dock buttons triggered showHumanError: ${JSON.stringify(humanErrors)}`);

  const { buildCombinedUpdateStatus } = await import('../src/daemon/repo-update-coordinator.mjs');
  const pkgVersion = require('../package.json').version;
  const status = buildCombinedUpdateStatus(
    { rootDir: ROOT, gitRepoDir: ROOT, getCdp: () => ({ PLUGIN_VERSION: pkgVersion, readConfig: () => ({}) }), updateService: { getStatus: () => ({ latestVersion: pkgVersion, hasUpdate: false, checkedAt: Date.now() }) } },
    { gitState: { isGitRepo: true, hasRemote: true, behind: 0, branch: 'main', commit: '67e9b91' } }
  );
  assert.equal(status.repo, 'efracode/EFRA-HARNESS');
  assert.ok(Array.isArray(status.updateLog) && status.updateLog.length >= 2, 'updateLog should parse CHANGELOG.md');
  assert.ok(status.updateLog[0].includes(pkgVersion), `first log entry should mention version, got: ${status.updateLog[0]}`);

  const findAttr = (n, k, v) => {
    if (!n) return null;
    if (n.attrs && n.attrs.get(k) === v) return n;
    for (const ch of n.children || []) { const hit = findAttr(ch, k, v); if (hit) return hit; }
    return null;
  };
  const aboutHost = new MiniEl('DIV');
  const repoCalls = [];
  tabSysAbout.renderAbout(aboutHost, { ...ctx, version: '1.0.9', callRepo: async (act) => { repoCalls.push(act); return status; } });
  await new Promise((r) => setTimeout(r, 10));
  const meta = findAttr(aboutHost, 'data-testid', 'prism-repo-meta');
  const logBox = findAttr(aboutHost, 'data-testid', 'prism-update-log-list');
  assert.ok(meta && meta.textContent.includes('efracode/EFRA-HARNESS'), 'repo meta should show efracode/EFRA-HARNESS');
  assert.ok(logBox && logBox.children.length >= 2, 'Update Log box should render changelog lines');
  const checkBtn = findAttr(aboutHost, 'data-dock-action', 'check-update');
  assert.ok(checkBtn, 'Check Updates button must exist');
  checkBtn.click();
  await new Promise((r) => setTimeout(r, 10));
  assert.ok(repoCalls.includes('update-status') && repoCalls.includes('check-update'), `expected update-status & check-update calls, got ${repoCalls}`);
});
