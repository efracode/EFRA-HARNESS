// Channel 24 Context Guard & Auto-Compact Builder (L1 CJS, zero deps, 0 B when off)
'use strict';

const fs = require('fs');
const path = require('path');
const { getFileSig, sha256Text, computeHash, serializeJsonForEval } = require('../utils/fs-safe.cjs');
const { reconcileConfigAliases } = require('../config/schema.cjs');
const { resolveBundleCachePathOption } = require('../compiler/cache-validate.cjs');
const { minifySingleSource } = require('../compiler/js-string-pool.cjs');
const { CHANNEL_MAIN_FRAME_HOST_GUARD } = require('./host-guard.cjs');

const CH24_FILES = Object.freeze([
  'vendor/context-guard/context-guard-i18n.js',
  'vendor/context-guard/context-guard-shield.js',
  'vendor/context-guard/context-guard-client.js',
]);

const CH24_CONFIG_KEYS = Object.freeze([
  'contextGuard',
  'compactThreshold',
  'language',
  'lang',
  'motionLevel',
  'performanceMode',
]);

function createContextGuardChannelBuilders({ rootDir, readConfig, bundleCache }) {
  function shouldEnableContextGuard(config = null) {
    const cfg = config && typeof config === 'object' ? reconcileConfigAliases(config) : readConfig();
    return cfg.contextGuard === 'on' || cfg.contextGuard === true;
  }

  function readCompiledContextGuardAssets(opts = null) {
    const absPaths = CH24_FILES.map((rel) => path.join(rootDir, ...rel.split('/')));
    if (absPaths.some((p) => !fs.existsSync(p))) return { sig: '', minRuntime: '', codeHash: '' };
    const sig = absPaths.map((p) => getFileSig(p)).join('|');
    const cachePath = resolveBundleCachePathOption(opts);
    const curMem = bundleCache.getChannelMemCache('contextGuard');
    if (!cachePath && curMem && curMem.sig === sig && curMem.codeHash) return curMem;
    const fileEntries = CH24_FILES.map((rel, i) => ({ rel, fullPath: absPaths[i] }));
    return bundleCache.resolveChannelAssetsWithDiskCache({
      channelName: 'contextGuard',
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

  function buildContextGuardChannel(config = null, opts = null) {
    let resolvedCfg = config;
    let resolvedOpts = opts;
    if (
      !resolvedOpts &&
      config &&
      typeof config === 'object' &&
      ('cachePath' in config || 'noDiskCache' in config || 'deferCacheWrite' in config) &&
      !CH24_CONFIG_KEYS.some((k) => k in config)
    ) {
      resolvedOpts = config;
      resolvedCfg = null;
    }
    const cfg = resolvedCfg && typeof resolvedCfg === 'object' ? reconcileConfigAliases(resolvedCfg) : readConfig();
    if (!shouldEnableContextGuard(cfg)) return '';
    const { minRuntime, codeHash } = readCompiledContextGuardAssets(resolvedOpts);
    if (!minRuntime || !codeHash) return '';

    const lang = cfg.language || cfg.lang || 'auto';
    const bootCfgJson = serializeJsonForEval({
      contextGuard: cfg.contextGuard,
      compactThreshold: cfg.compactThreshold || '80',
      language: lang,
      lang,
      motionLevel: cfg.motionLevel || 'ultra',
      performanceMode: cfg.performanceMode || 'balanced',
    });
    const hashJson = serializeJsonForEval(codeHash);

    return `(() => {
  try {
${CHANNEL_MAIN_FRAME_HOST_GUARD}

    const cleanupGuard = () => {
      try { (window.__agPrismContextGuardPending || globalThis.__agPrismContextGuardPending)?.(); } catch {}
      try { (window.__agPrismContextGuard || globalThis.__agPrismContextGuard)?.destroy?.(); } catch {}
      try { document.getElementById?.('ag-prism-context-guard-cd-css')?.remove?.(); } catch {}
      try { document.querySelectorAll?.('[data-ag-prism-cg-owned="1"],[data-testid="ag-prism-context-guard-countdown"]')?.forEach?.((n) => n.remove?.()); } catch {}
      try {
        for (const sel of ['#ag-prism-pulse-bar', '[data-ag-prism-pulse-bar]', '#ag-pulse-status-bar', '[data-ag-pulse-bar="true"]']) {
          document.querySelectorAll?.(sel)?.forEach?.((h) => h?.shadowRoot?.querySelectorAll?.('[data-ag-prism-cg-owned="1"]')?.forEach?.((n) => n.remove?.()));
        }
      } catch {}
      try { if (window.__agSessionGuardOwner === 'obsidian-prism') delete window.__agSessionGuardOwner; } catch {}
      try { if (globalThis.__agSessionGuardOwner === 'obsidian-prism') delete globalThis.__agSessionGuardOwner; } catch {}
      for (const k of ['__agPrismContextGuard', '__agPrismContextGuardFactory', '__agPrismContextGuardShield', '__agPrismContextGuardI18n', '__agPrismContextGuardPending']) {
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
      const effectiveCfg = liveCfg ? Object.assign({}, bootCfg, liveCfg) : bootCfg;
      if (liveCfg && effectiveCfg.contextGuard !== 'on' && effectiveCfg.contextGuard !== true) {
        cleanupGuard();
        return { ok: true, status: 'off', skippedByLiveCfg: true };
      }
      const resolvedLang = effectiveCfg.language || effectiveCfg.lang || 'auto';
      const syncOpts = Object.assign({}, effectiveCfg, { enabled: true, lang: resolvedLang, language: resolvedLang });
      const existing = window.__agPrismContextGuard || globalThis.__agPrismContextGuard;
      if (existing && existing.__prismCodeHash === targetHash && !existing.getDebugState?.()?.destroyed) {
        try { existing.sync?.(syncOpts); } catch {}
        return { ok: true, reused: true, codeHash: targetHash };
      }

      cleanupGuard();
      ;${minRuntime};

      const factory = window.__agPrismContextGuardFactory || globalThis.__agPrismContextGuardFactory;
      let mounted = null;
      if (factory && typeof factory.createContextGuardController === 'function') {
        mounted = factory.createContextGuardController(syncOpts);
      }
      if (mounted && typeof mounted === 'object') {
        mounted.__prismCodeHash = targetHash;
        try { window.__agPrismContextGuard = mounted; } catch {}
        try { globalThis.__agPrismContextGuard = mounted; } catch {}
      }
      return { ok: true, status: 'mounted', codeHash: targetHash };
    };

    if ((needDomMarkerOnReady || !document.documentElement) && document.addEventListener) {
      const onReady = () => { try { mountOrReuse(); } catch {} };
      document.addEventListener('DOMContentLoaded', onReady, { once: true });
      const cancelPending = () => { try { document.removeEventListener('DOMContentLoaded', onReady); } catch {} };
      try { window.__agPrismContextGuardPending = cancelPending; } catch {}
      try { globalThis.__agPrismContextGuardPending = cancelPending; } catch {}
      return { ok: true, status: 'deferred', codeHash: targetHash };
    }
    return mountOrReuse();
  } catch (e) {
    return { ok: false, status: 'error', channel: 'contextGuard', error: String((e && e.message) || e).slice(0, 300), stack: String((e && e.stack) || '').slice(0, 600) };
  }
})()`;
  }

  return { shouldEnableContextGuard, buildContextGuardChannel };
}

module.exports = { createContextGuardChannelBuilders };
