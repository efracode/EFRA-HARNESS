// Channel 20 EFRA Right-Hand Dock Builder (L1 CJS, zero deps, 0 B when off)
'use strict';

const fs = require('fs');
const path = require('path');
const { getFileSig, sha256Text, computeHash, serializeJsonForEval } = require('../utils/fs-safe.cjs');
const { reconcileConfigAliases } = require('../config/schema.cjs');
const { resolveBundleCachePathOption } = require('../compiler/cache-validate.cjs');
const { minifySingleSource } = require('../compiler/js-string-pool.cjs');
const { CHANNEL_MAIN_FRAME_HOST_GUARD } = require('./host-guard.cjs');

const DOCK_REL_FILES = Object.freeze([
  'vendor/prism-dock/dock-i18n.js',
  'vendor/prism-dock/dock-styles.js',
  'vendor/prism-dock/dock-panels-ext.js',
  'vendor/prism-dock/dock-ddr4-vibe.js',
  'vendor/prism-dock/dock-tabs.js',
  'vendor/prism-dock/dock-client.js',
]);

function createDockChannelBuilders({ rootDir, readConfig, bundleCache }) {
  function shouldEnablePrismDock(config = null) {
    const cfg = config && typeof config === 'object' ? reconcileConfigAliases(config) : readConfig();
    return cfg.prismDock !== 'off' && cfg.prismDock !== false;
  }

  function readCompiledPrismDockAssets(opts = null) {
    const absPaths = DOCK_REL_FILES.map((rel) => path.join(rootDir, ...rel.split('/')));
    if (absPaths.some((p) => !fs.existsSync(p))) return { sig: '', minRuntime: '', codeHash: '' };
    const sig = absPaths.map((p) => getFileSig(p)).join('|');
    const cachePath = resolveBundleCachePathOption(opts);
    const curMem = bundleCache.getChannelMemCache('prismDock');
    if (!cachePath && curMem && curMem.sig === sig && curMem.codeHash) return curMem;
    const fileEntries = DOCK_REL_FILES.map((rel, i) => ({ rel, fullPath: absPaths[i] }));
    return bundleCache.resolveChannelAssetsWithDiskCache({
      channelName: 'prismDock',
      sig,
      fileEntries,
      opts,
      compileFn: () => {
        const parts = absPaths.map((p) => minifySingleSource(fs.readFileSync(p, 'utf8'), { allowMemberProps: false }));
        const minRuntime = parts.join(';\n');
        return { minRuntime, codeHash: computeHash(minRuntime) };
      },
      toCacheEntry: (assets, sourceHash) => ({
        sourceHash,
        codeHash: assets.codeHash,
        minRuntime: assets.minRuntime,
        payloadSha256: sha256Text(`${assets.codeHash}\0${assets.minRuntime}`),
        updatedAt: Date.now(),
      }),
      fromCacheEntry: (entry) => ({ minRuntime: entry.minRuntime, codeHash: entry.codeHash }),
    });
  }

  function buildPrismDockExpression(config = null, opts = null) {
    let resolvedCfg = config;
    let resolvedOpts = opts;
    if (
      !resolvedOpts &&
      config &&
      typeof config === 'object' &&
      ('cachePath' in config || 'noDiskCache' in config || 'deferCacheWrite' in config) &&
      !('prismDock' in config)
    ) {
      resolvedOpts = config;
      resolvedCfg = null;
    }
    const cfg = resolvedCfg && typeof resolvedCfg === 'object' ? reconcileConfigAliases(resolvedCfg) : readConfig();
    if (!shouldEnablePrismDock(cfg)) return '';
    const { minRuntime, codeHash } = readCompiledPrismDockAssets(resolvedOpts);
    if (!minRuntime || !codeHash) return '';

    const bootCfgJson = serializeJsonForEval(cfg);
    const hashJson = serializeJsonForEval(codeHash);

    return `(() => {
  try {
${CHANNEL_MAIN_FRAME_HOST_GUARD}

    const cleanupDock = () => {
      try { (window.__agPrismDock || globalThis.__agPrismDock)?.destroy?.(); } catch {}
      try { document.getElementById?.('ag-prism-dock-host')?.remove?.(); } catch {}
      try { document.getElementById?.('ag-prism-dock-trigger-css')?.remove?.(); } catch {}
      try { document.getElementById?.('ag-prism-theme-toggle')?.remove?.(); } catch {}
      try { document.querySelector?.('[data-testid="ag-prism-dock-trigger"]')?.remove?.(); } catch {}
      for (const k of ['__agPrismDock', '__agPrismDockFactory', '__agPrismDockI18n', '__agPrismDockStyles', '__agPrismDockTabs']) {
        try { delete window[k]; } catch {}
        try { delete globalThis[k]; } catch {}
      }
    };

    const bootCfg = ${bootCfgJson};
    const targetHash = ${hashJson};
    const mountOrReuse = () => {
      if (needDomMarkerOnReady && !hasDomMarker() && (isPlainHttpLocalhost || !/\\bantigravity\\b/i.test(String(document.title || '')))) {
        return { ok: false, status: 'skipped-non-host' };
      }
      let liveCfg = null;
      try {
        const st = (window.__agPrism || window.__agClaudeStyle)?.getState?.();
        if (st && st.cfg && typeof st.cfg === 'object') liveCfg = st.cfg;
      } catch {}
      if (liveCfg && (liveCfg.prismDock === 'off' || liveCfg.prismDock === false)) {
        cleanupDock();
        return { ok: true, status: 'off', skippedByLiveCfg: true };
      }
      const effectiveCfg = liveCfg || bootCfg;
      const existing = window.__agPrismDock || globalThis.__agPrismDock;
      if (existing && existing.__prismCodeHash === targetHash && !existing.isDestroyed?.()) {
        try { existing.sync?.(effectiveCfg); } catch {}
        return { ok: true, reused: true, codeHash: targetHash };
      }

      cleanupDock();
      ;${minRuntime};

      const factory = window.__agPrismDockFactory || globalThis.__agPrismDockFactory;
      let mounted = null;
      if (factory && typeof factory.mountPrismDock === 'function') {
        mounted = factory.mountPrismDock({ root: window, document, window, config: effectiveCfg });
      }
      if (mounted && typeof mounted === 'object') {
        mounted.__prismCodeHash = targetHash;
        try { window.__agPrismDock = mounted; } catch {}
        try { globalThis.__agPrismDock = mounted; } catch {}
      }
      return { ok: true, status: 'mounted', codeHash: targetHash };
    };

    if ((needDomMarkerOnReady || !document.documentElement) && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', () => { try { mountOrReuse(); } catch {} }, { once: true });
      return { ok: true, status: 'deferred', codeHash: targetHash };
    }
    return mountOrReuse();
  } catch (err) {
    return { ok: false, status: 'error', channel: 'prismDock', error: String(err && err.message || err).slice(0, 300), stack: String(err && err.stack || '').slice(0, 600) };
  }
  })()`;
  }

  return { shouldEnablePrismDock, buildPrismDockExpression };
}

module.exports = { createDockChannelBuilders };
