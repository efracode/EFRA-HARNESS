// Sakura 按需主题与 2D 花瓣编译器及零开销注入包装器（L1 src/compiler/）
'use strict';

const fs = require('fs');
const path = require('path');
const { getFileSig } = require('../utils/fs-safe.cjs');
const { flattenNestedCss, minifyCss, packCssJsExpr } = require('./css-pack.cjs');
const { tokenizeJs } = require('./js-tokenizer.cjs');
const { serializeTokens } = require('./js-serializer.cjs');
const { minifySingleSource } = require('./js-string-pool.cjs');

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const SAKURA_STYLE_ID = 'ag-prism-sakura-css';
const SAKURA_CANVAS_ID = 'ag-prism-sakura-canvas';
const MAX_ASSET_CACHE_ENTRIES = 8;

const _assetMemCache = new Map();

function isSakuraPalette(config) {
  return Boolean(config && typeof config === 'object' && config.palette === 'sakura');
}

function readSigSafe(filePath) {
  try {
    return getFileSig(filePath);
  } catch {
    return 'MISSING';
  }
}

function compileSakuraAssets(rootDir = ROOT_DIR) {
  const resolvedRoot = path.resolve(rootDir || ROOT_DIR);
  const cssPath = path.join(resolvedRoot, 'vendor', 'sakura', 'sakura-theme.css');
  const jsPath = path.join(resolvedRoot, 'src', 'runtime', 'sakura-petals.js');
  const cssSig = readSigSafe(cssPath);
  const jsSig = readSigSafe(jsPath);
  const cacheKey = `${resolvedRoot}\0${cssSig}\0${jsSig}`;

  const hit = _assetMemCache.get(cacheKey);
  if (hit) return hit;

  let flatCss = '';
  let cssExpr = '""';
  if (cssSig !== 'MISSING') {
    const rawCss = fs.readFileSync(cssPath, 'utf8');
    flatCss = minifyCss(flattenNestedCss(rawCss));
    cssExpr = flatCss ? packCssJsExpr(flatCss, { flatten: false }) : '""';
  }

  let minJsStmt = '';
  if (jsSig !== 'MISSING') {
    const rawJs = fs.readFileSync(jsPath, 'utf8');
    const minJs = rawJs ? minifySingleSource(rawJs, { allowMemberProps: false }) : '';
    if (minJs) {
      minJsStmt = minJs.endsWith(';') || minJs.endsWith('}') ? minJs : `${minJs};`;
    }
  }

  const compiled = Object.freeze({ cssSig, jsSig, flatCss, cssExpr, minJsStmt });
  if (_assetMemCache.size >= MAX_ASSET_CACHE_ENTRIES) {
    _assetMemCache.clear();
  }
  _assetMemCache.set(cacheKey, compiled);
  return compiled;
}

function buildMountStyleSnippet(cssExpr) {
  return (
    `const __D=document,__r=__D.head||__D.documentElement,__c=${cssExpr};` +
    `if(__r&&__c){` +
    `let __s=__D.getElementById?.(${JSON.stringify(SAKURA_STYLE_ID)});` +
    `if(!__s){__s=__D.createElement('style');__s.id=${JSON.stringify(SAKURA_STYLE_ID)};__s.setAttribute?.('data-ag-owned','1');}` +
    `if(__s.textContent!==__c)__s.textContent=__c;` +
    `if(__s.parentNode!==__r)__r.appendChild(__s);` +
    `}`
  );
}

function buildInitOrSyncPetalsSnippet(minJsStmt) {
  const initPart = minJsStmt ? `${minJsStmt}window.__agPrismSakuraPetals?.sync?.();` : '';
  return (
    `if(typeof window.__agPrismSakuraPetals?.sync==='function'){` +
    `window.__agPrismSakuraPetals.sync();` +
    `}else{${initPart}}`
  );
}

function buildSyncTitleBarSnippet() {
  return `window.__agPrismTitleBarOverlay?.syncTitleBarOverlay?.({win:window,doc:document,isDark:document.documentElement?.getAttribute?.('data-ag-cs-theme')!=='light',palette:'sakura',lightPreset:window.__agPrism?.getState?.()?.lightPreset||'crystal',teardown:false});`;
}

function stripTrailingSemi(expr) {
  return String(expr || '').trim().replace(/;+\s*$/, '');
}

function toEvaluatableExpr(rawExpr) {
  const s = stripTrailingSemi(rawExpr);
  if (!s) return 'undefined';
  if (!s.startsWith('{')) return `(${s})`;
  const tokens = tokenizeJs(s);
  const sigIndices = [];
  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    if (tk.type !== 'ws' && tk.type !== 'nl') sigIndices.push(i);
  }
  if (sigIndices.length < 3) return `(${s})`;
  const firstIdx = sigIndices[0];
  const lastIdx = sigIndices[sigIndices.length - 1];
  if (tokens[firstIdx].val !== '{' || tokens[lastIdx].val !== '}') return `(${s})`;
  const second = tokens[sigIndices[1]];
  const isBlockStmt =
    second.type === 'id' &&
    (second.val === 'const' || second.val === 'let' || second.val === 'var' || second.val === 'function');
  if (!isBlockStmt) return `(${s})`;

  let depth = 0;
  let lastStmtStartPos = 1;
  for (let p = 0; p < sigIndices.length - 1; p++) {
    const tk = tokens[sigIndices[p]];
    if (tk.type === 'lit' && tk.val.endsWith('${')) {
      depth++;
    } else if (tk.type === 'punc') {
      if (tk.val === '{' || tk.val === '(' || tk.val === '[') depth++;
      else if (tk.val === '}' || tk.val === ')' || tk.val === ']') depth--;
      else if (tk.val === ';' && depth === 1 && p + 1 < sigIndices.length - 1) {
        lastStmtStartPos = p + 1;
      }
    }
  }

  const splitTokIdx = sigIndices[lastStmtStartPos];
  const headTokens = tokens.slice(firstIdx + 1, splitTokIdx);
  const tailTokens = tokens.slice(splitTokIdx, lastIdx);
  if (tailTokens.length === 0) return `(${s})`;
  const firstTailSig = tokens[splitTokIdx];
  const needReturn = !(firstTailSig.type === 'id' && firstTailSig.val === 'return');
  const outTokens = needReturn
    ? [...headTokens, { type: 'id', val: 'return' }, { type: 'ws', val: ' ' }, ...tailTokens]
    : [...headTokens, ...tailTokens];
  return `(()=>{${serializeTokens(outTokens)}})()`;
}

function compileSakuraPayload(config, opts = null) {
  if (!isSakuraPalette(config)) return '';
  const { cssExpr, minJsStmt } = compileSakuraAssets(opts?.rootDir || ROOT_DIR);
  const styleSnippet = buildMountStyleSnippet(cssExpr);
  const petalsSnippet = buildInitOrSyncPetalsSnippet(minJsStmt);
  return `(()=>{try{if(window.__agPrism?.getState?.()?.cfg?.palette!=='sakura')return;${styleSnippet}${petalsSnippet}}catch{}})()`;
}

function wrapWithSakuraInject(expr, config, opts = null) {
  if (!isSakuraPalette(config)) return expr;
  const evalExpr = toEvaluatableExpr(expr);
  if (!String(expr || '').trim()) return expr;
  const { cssExpr, minJsStmt } = compileSakuraAssets(opts?.rootDir || ROOT_DIR);
  const styleSnippet = buildMountStyleSnippet(cssExpr);
  const petalsSnippet = buildInitOrSyncPetalsSnippet(minJsStmt);

  return (
    `(()=>{` +
    `const __res=${evalExpr};` +
    `if(!__res||__res.status==='skipped-non-host')return __res;` +
    `const __mountSakura=()=>{try{` +
    `if(window.__agPrism?.getState?.()?.cfg?.palette!=='sakura')return;` +
    `${styleSnippet}${petalsSnippet}${buildSyncTitleBarSnippet()}` +
    `}catch{}};` +
    `if(__res.status==='deferred'){` +
    `if(typeof document!=='undefined'&&typeof document.addEventListener==='function'){` +
    `let __done=false;` +
    `const __onReady=(ev)=>{` +
    `if(__done||!document.documentElement)return;` +
    `if(window.__agPrism?.getState?.()?.cfg?.palette==='sakura'){` +
    `__done=true;document.removeEventListener?.('DOMContentLoaded',__onReady);document.removeEventListener?.('readystatechange',__onReady);__mountSakura();` +
    `}else if(ev?.type==='DOMContentLoaded'||document.readyState==='complete'){` +
    `__done=true;document.removeEventListener?.('DOMContentLoaded',__onReady);document.removeEventListener?.('readystatechange',__onReady);` +
    `}};` +
    `document.addEventListener('DOMContentLoaded',__onReady);` +
    `document.addEventListener('readystatechange',__onReady);` +
    `}` +
    `return __res;` +
    `}` +
    `__mountSakura();` +
    `return __res;` +
    `})()`
  );
}

function wrapWithSakuraRefresh(expr, config, opts = null) {
  if (!isSakuraPalette(config)) return expr;
  const evalExpr = toEvaluatableExpr(expr);
  if (!String(expr || '').trim()) return expr;
  const { cssExpr, minJsStmt } = compileSakuraAssets(opts?.rootDir || ROOT_DIR);
  const styleSnippet = buildMountStyleSnippet(cssExpr);
  const petalsSnippet = buildInitOrSyncPetalsSnippet(minJsStmt);

  return (
    `(()=>{` +
    `const __res=${evalExpr};` +
    `try{` +
    `if(__res&&__res.refreshed&&!__res.skippedStale&&window.__agPrism?.getState?.()?.cfg?.palette==='sakura'){` +
    `${styleSnippet}${petalsSnippet}${buildSyncTitleBarSnippet()}` +
    `}` +
    `}catch{}` +
    `return __res;` +
    `})()`
  );
}

module.exports = {
  SAKURA_STYLE_ID,
  SAKURA_CANVAS_ID,
  isSakuraPalette,
  compileSakuraPayload,
  wrapWithSakuraInject,
  wrapWithSakuraRefresh,
};
