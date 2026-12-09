import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');

test('schema accepts calm-water palette', () => {
  const { VALIDATORS, validateConfigEntry } = require(path.join(ROOT, 'src/config/schema.cjs'));
  assert.ok(VALIDATORS.palette.includes('calm-water'));
  assert.equal(validateConfigEntry('palette', 'calm-water'), true);
});

test('css-pack injects pure-ASCII calm-water dark & light tokens without :has(', () => {
  const { packCssJsExpr } = require(path.join(ROOT, 'src/compiler/css-pack.cjs'));
  const rawCss = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  const packedExpr = packCssJsExpr(rawCss);
  const unpacked = vm.runInNewContext(`(${packedExpr})`);
  assert.ok(unpacked.includes('html[data-ag-cs-style][data-ag-cs-palette="calm-water"]'));
  assert.ok(unpacked.includes('html[data-ag-cs-style][data-ag-cs-palette="calm-water"][data-ag-cs-theme="light"]'));
  assert.ok(!unpacked.includes(':has('));
  assert.equal(/[^\x00-\x7F]/.test(unpacked), false);
});

test('ripple-core maps calm-water to spectrum code 9 in dark and light modes', () => {
  const ripple = require(path.join(ROOT, 'ripple-core.js'));
  assert.equal(ripple.resolveHorizonSpectrumCode('calm-water'), 9);
  const outD = [0, 0, 0];
  const outL = [0, 0, 0];
  ripple.spectrumRgb(0.5, outD, true, 9);
  ripple.spectrumRgb(0.5, outL, false, 9);
  assert.ok(outD[2] > outD[0], 'dark calm-water spectrum should be blue-dominant');
  assert.ok(outL[2] > outL[0], 'light calm-water spectrum should be blue-dominant');
  const hu = ripple.computeHorizonUniforms(true, 1, 0.5, 0, 1, 9, 0);
  assert.ok(hu.baseB[2] > hu.baseB[0], 'horizon uniform baseB should be blue-dominant');
  const fakeCanvas = {
    ownerDocument: {
      documentElement: {
        getAttribute(k) {
          if (k === 'data-ag-cs-palette') return 'calm-water';
          return '';
        },
      },
    },
  };
  assert.equal(ripple.detectHostSpectrumCode(fakeCanvas, true), 9);
});

test('prism-dock 9-locale i18n, bridge darkTone, and light-mode palette visibility', () => {
  const dockI18n = require(path.join(ROOT, 'vendor/prism-dock/dock-i18n.js'));
  assert.equal(dockI18n.TABLE.optCalmWater.length, 9);

  const g = { __agPrismDockI18n: { packs: {} } };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'vendor/prism-dock/dock-i18n-cjk.js'), 'utf8'), { globalThis: g, window: g, module: { exports: {} } });
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'vendor/prism-dock/dock-i18n-latin.js'), 'utf8'), { globalThis: g, window: g, module: { exports: {} } });
  const cjkRe = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
  for (const loc of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en', 'es', 'fr', 'de', 'tr']) {
    const label = g.__agPrismDockI18n.packs[loc]['ao.calmWater'];
    assert.ok(typeof label === 'string' && label.length > 0, `missing ao.calmWater for ${loc}`);
    if (!['zh-CN', 'zh-TW', 'ja', 'ko'].includes(loc)) {
      assert.equal(cjkRe.test(label), false, `unexpected CJK char in ${loc}: ${label}`);
    }
  }

  const bridges = require(path.join(ROOT, 'vendor/prism-dock/dock-bridges.js'));
  const attrs = bridges.resolveThemeAttrs({ palette: 'calm-water', themeOverride: 'light' }, null, null, {});
  assert.equal(attrs.darkTone, 'calm-water');
  assert.equal(attrs.theme, 'light');

  const appTab = require(path.join(ROOT, 'vendor/prism-dock/dock-tab-appearance.js'));
  const items = appTab.getSearchItems({
    getConfig: () => ({ palette: 'calm-water', themeOverride: 'light' }),
    defaults: { palette: 'obsidian', themeOverride: 'auto' },
    t: (k) => k,
  });
  assert.ok(items.some((it) => it.key === 'palette'), 'palette should remain searchable in light mode');
  assert.equal(items.some((it) => it.key === 'lightPreset'), false, 'lightPreset should hide when palette is calm-water');
});
