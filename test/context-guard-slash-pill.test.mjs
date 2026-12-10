import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
require('../vendor/context-guard/context-guard-i18n.js');
require('../vendor/context-guard/context-guard-shield.js');
const cgFactory = require('../vendor/context-guard/context-guard-client.js');

function makeMiniEl(tag, attrs = {}, children = []) {
  const map = new Map(Object.entries(attrs));
  const el = {
    tagName: tag.toUpperCase(),
    textContent: '',
    isConnected: true,
    disabled: false,
    parentElement: null,
    children: [],
    getAttribute(k) { return map.has(k) ? map.get(k) : null; },
    setAttribute(k, v) { map.set(k, String(v)); },
    hasAttribute(k) { return map.has(k); },
    removeAttribute(k) { map.delete(k); },
    contains(n) {
      if (n === el) return true;
      return el.children.some((c) => c === n || c.contains?.(n));
    },
    closest(sel) {
      for (let cur = el; cur; cur = cur.parentElement) {
        if (matchesSimple(cur, sel)) return cur;
      }
      return null;
    },
    matches(sel) { return matchesSimple(el, sel); },
    querySelector(sel) { return el.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const out = [];
      const walk = (node) => {
        for (const c of node.children || []) {
          if (matchesSimple(c, sel)) out.push(c);
          walk(c);
        }
      };
      walk(el);
      return out;
    },
    focus() {},
    blur() {},
    dispatchEvent() {},
    addEventListener() {},
    removeEventListener() {},
    getBoundingClientRect() { return { width: 100, height: 30 }; },
  };
  for (const c of children) {
    c.parentElement = el;
    el.children.push(c);
  }
  return el;
}

function matchesSimple(el, sel) {
  return sel.split(',').map((s) => s.trim()).some((part) => {
    if (!part || part.includes('.')) return false;
    const tagMatch = /^[a-z]+/i.exec(part);
    if (tagMatch && el.tagName !== tagMatch[0].toUpperCase()) return false;
    const attrRe = /\[([a-zA-Z0-9_-]+)(?:([\^*]?)=["']?([^"'\]]+)["']?)?(?:\s+i)?\]/g;
    let m;
    while ((m = attrRe.exec(part))) {
      const [, k, op, v] = m;
      const actual = el.getAttribute(k);
      if (op === undefined) { if (!el.hasAttribute(k)) return false; }
      else if (op === '') { if (actual !== v) return false; }
      else if (op === '^') { if (!String(actual || '').startsWith(v)) return false; }
      else if (op === '*') { if (!String(actual || '').toLowerCase().includes(v.toLowerCase())) return false; }
    }
    return true;
  });
}

test('Context Guard submits /compact when Lexical slash-pill converts textContent to "compact "', async () => {
  const cid = '83a8de6c-96cf-4995-93e9-8970d1d0f034';
  let sendClicks = 0;
  let slashClicks = 0;

  const editor = makeMiniEl('div', { 'data-lexical-editor': 'true', contenteditable: 'true' });
  const sendBtn = makeMiniEl('button', { 'data-testid': 'send-button', 'aria-label': 'Send message' });
  sendBtn.click = () => { sendClicks++; };

  const inputBox = makeMiniEl('div', { 'data-testid': 'agent-input-box' }, [editor, sendBtn]);
  const convView = makeMiniEl('div', { 'data-testid': 'conversation-view', 'data-cascade-id': cid }, [inputBox]);

  const lbl = makeMiniEl('span', { 'data-testid': 'menu-option-label' });
  lbl.textContent = 'compact';
  lbl.click = () => {
    slashClicks++;
    // Simulate Antigravity 2.39+ Lexical SlashCommand pill replacing "/compact" with "compact "
    editor.textContent = 'compact ';
  };
  const opt = makeMiniEl('div', { id: 'typeahead-item-0', role: 'option' }, [lbl]);
  const root = makeMiniEl('div', {}, [convView, opt]);

  const doc = {
    documentElement: makeMiniEl('html'),
    body: root,
    hidden: false,
    activeElement: null,
    querySelector: (s) => root.querySelector(s),
    querySelectorAll: (s) => root.querySelectorAll(s),
    getElementById: () => null,
    execCommand: (cmd, _ui, text) => {
      if (cmd === 'insertText') { editor.textContent = text; return true; }
      return false;
    },
    addEventListener() {},
    removeEventListener() {},
  };
  const win = {
    document: doc,
    location: { pathname: `/c/${cid}`, search: '', hash: '' },
    Event: class { constructor(t) { this.type = t; } },
    addEventListener() {},
    removeEventListener() {},
  };

  const ctl = cgFactory.createContextGuardController({
    doc, win, enabled: true, compactThreshold: '80',
    autoObserve: false, autoPoll: false,
    slashPollMs: 5, slashSubmitDelayMs: 10,
  });

  const res = ctl.triggerSilentCompact(cid);
  assert.equal(res.ok, true, JSON.stringify(res));
  await new Promise((r) => setTimeout(r, 40));

  assert.equal(slashClicks, 1, 'should click slash menu option');
  assert.equal(sendClicks, 1, 'should click send-button even after Lexical pill strips leading slash');
  ctl.destroy();
});

test('Context Guard preserves active countdown when getMetrics times out or returns { unchanged: true }', async () => {
  const cid = '83a8de6c-96cf-4995-93e9-8970d1d0f034';
  let call = 0;
  let nowMs = 100000;

  const editor = makeMiniEl('div', { 'data-lexical-editor': 'true', contenteditable: 'true' });
  const inputBox = makeMiniEl('div', { 'data-testid': 'agent-input-box' }, [editor]);
  const convView = makeMiniEl('div', { 'data-testid': 'conversation-view', 'data-cascade-id': cid }, [inputBox]);
  const root = makeMiniEl('div', {}, [convView]);
  const doc = {
    documentElement: makeMiniEl('html'),
    body: root,
    head: makeMiniEl('head'),
    hidden: false,
    activeElement: null,
    createElement: (tag) => {
      const el = makeMiniEl(tag);
      el.append = (...nodes) => { for (const n of nodes) { n.parentElement = el; n.parentNode = el; el.children.push(n); } };
      el.appendChild = (n) => { n.parentElement = el; n.parentNode = el; el.children.push(n); return n; };
      el.remove = () => { el.isConnected = false; el.parentNode = null; };
      return el;
    },
    querySelector: (s) => root.querySelector(s),
    querySelectorAll: (s) => root.querySelectorAll(s),
    getElementById: () => null,
    addEventListener() {},
    removeEventListener() {},
  };
  root.appendChild = (n) => { n.parentElement = root; n.parentNode = root; root.children.push(n); return n; };
  doc.head.appendChild = (n) => { n.parentElement = doc.head; n.parentNode = doc.head; doc.head.children.push(n); return n; };

  const win = {
    document: doc,
    location: { pathname: `/c/${cid}`, search: '', hash: '' },
    navigator: { language: 'en' },
    __agPrismMetricsBridge: {
      getMetrics(arg) {
        call++;
        assert.equal(arg.maxAgeMs, 4000);
        if (call === 1) return Promise.resolve({ connection: 'live', speed: { conversationId: cid, context: { usedFraction: 0.83 } } });
        if (call === 2) return new Promise(() => {}); // simulate timeout during active countdown
        return Promise.resolve({ unchanged: true });
      },
    },
    addEventListener() {},
    removeEventListener() {},
  };

  const ctl = cgFactory.createContextGuardController({
    doc, win, enabled: true, compactThreshold: '80',
    autoObserve: false, autoPoll: false,
    countdownMs: 8000, bridgeTimeoutMs: 20, now: () => nowMs,
  });

  await ctl.evaluateNow();
  assert.equal(ctl.getDebugState().countdownActive, true);
  assert.equal(ctl.getDebugState().countdownRemainingSec, 8);

  nowMs += 2000;
  await ctl.evaluateNow(); // call 2: timeout -> must NOT reset to 8s
  assert.equal(ctl.getDebugState().countdownActive, true);
  assert.equal(ctl.getDebugState().countdownRemainingSec, 6);

  nowMs += 2000;
  await ctl.evaluateNow(); // call 3: { unchanged: true } -> must keep counting down to 4s
  assert.equal(ctl.getDebugState().countdownActive, true);
  assert.equal(ctl.getDebugState().countdownRemainingSec, 4);

  ctl.destroy();
});
