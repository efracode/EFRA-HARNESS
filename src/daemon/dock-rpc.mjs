// Ch20 Prism Dock v2 RPC 处理器与 Wallpaper 扩展动作适配（零环依赖：上下文守卫由 rpc-dispatcher.mjs 注入）
import { sanitizeSecretText } from '../../sidecars/daemon/redact.mjs';
import { DOCK_MAX_PAYLOAD_BYTES } from './constants.mjs';
import { formatJsonArgForEval, serializeJsonForEval } from './fs-atomic.mjs';

export async function sendSettingAck(rpc, entry, parsed, updated, executionContextId, sendFireAndForgetEval) {
  if (!Number.isSafeInteger(parsed?.id) || !entry || entry.session?.closed) return;
  const safeId = Number(parsed.id) | 0;
  const cfg = typeof rpc.getCdp()?.readConfig === 'function' ? rpc.getCdp().readConfig() : {};
  const ackExpr = `(() => { if (typeof window.__agPrismSettingResolve === 'function') window.__agPrismSettingResolve(${safeId}, ${serializeJsonForEval({ ok: true, updated: Boolean(updated), config: cfg })}); })()`;
  await sendFireAndForgetEval(entry.session, ackExpr, executionContextId);
}

const OPTIONAL_MODULES = ['wallpaper', 'mascot', 'ai'];

function parseHiddenTabs(raw) {
  return new Set(
    String(raw || '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => OPTIONAL_MODULES.includes(s))
  );
}

export async function resolveWallpaperExtendedAction(svc, action, actionPayload) {
  if (!svc || typeof svc.handleAction !== 'function') {
    return { ok: false, error: 'wallpaper_service_unavailable' };
  }
  if (action === 'get-state') {
    const res = await svc.handleAction('get-config', actionPayload || {});
    const cfg = res && typeof res.config === 'object' ? res.config : {};
    return { ok: res?.ok !== false, ...(res || {}), config: cfg, serverRunning: true };
  }
  if (action === 'detect-steam' || action === 'scan-steam' || action === 'authorize-steam') {
    return { ok: true, steam: { available: false, items: [] }, items: [] };
  }
  if (action === 'reset-optics-field') {
    const field = String(actionPayload?.field || '').trim();
    const defaults = { opacity: 0.36, exposure: 0.36, blurPx: 0, fit: 'cover', pauseOnBlur: true, adaptiveTint: true };
    if (field && Object.prototype.hasOwnProperty.call(defaults, field)) {
      const patch = field === 'opacity' ? { opacity: 0.36, exposure: 0.36 } : { [field]: defaults[field] };
      return svc.handleAction('save-config', patch);
    }
    return svc.handleAction('get-config', {});
  }
  if (action === 'reset-media-preset' || action === 'select-recent' || action === 'remove-recent' || action === 'restore-recent' || action === 'toggle-favorite') {
    const res = await svc.handleAction('get-config', {});
    return { ok: true, ...(res || {}), config: res?.config || {} };
  }
  return svc.handleAction(action, actionPayload);
}

export async function handleDockBinding(
  rpc,
  entry,
  payload,
  executionContextId,
  { isTrustedHostContext, sendFireAndForgetEval } = {}
) {
  if (typeof isTrustedHostContext !== 'function' || typeof sendFireAndForgetEval !== 'function') return;
  const expectedDocGen = typeof entry?.sidebarDocument === 'number' ? entry.sidebarDocument : null;
  const expectedContext =
    typeof executionContextId === 'number' ? entry?.contextFrames?.get?.(executionContextId) : undefined;
  const checkCtx = () =>
    isTrustedHostContext(entry, executionContextId, expectedDocGen, {
      expectedContext,
      stopped: Boolean(rpc.channelOrchestrator && !rpc.channelOrchestrator.isRunning?.()),
    });
  if (!checkCtx()) return;
  if (typeof payload !== 'string' || payload.length > DOCK_MAX_PAYLOAD_BYTES) return;
  if (Buffer.byteLength(payload, 'utf8') > DOCK_MAX_PAYLOAD_BYTES) return;

  let parsed;
  try { parsed = JSON.parse(payload); } catch { return; }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
  const reqId = Number.isSafeInteger(parsed.id) && parsed.id >= 0 ? parsed.id : null;
  if (reqId === null) return;

  const action = typeof parsed.action === 'string' ? parsed.action.trim() : '';
  const data = parsed.payload && typeof parsed.payload === 'object' && !Array.isArray(parsed.payload) ? parsed.payload : {};
  const cdp = rpc.getCdp();
  const readCfg = () => (typeof cdp?.readConfig === 'function' ? cdp.readConfig() : {});

  let result;
  try {
    if (action === 'get-state') {
      result = { ok: true, config: readCfg() };
    } else if (action === 'config-export') {
      result = { ok: true, version: 1, exportedAt: new Date().toISOString(), writeFile: false, fileName: 'efra-custom-ui-config.json', config: readCfg() };
    } else if (action === 'config-patch' || action === 'config-import') {
      let entries = data.entries && typeof data.entries === 'object' ? data.entries : data.config && typeof data.config === 'object' ? data.config : data;
      if (action === 'config-import' && typeof data.json === 'string') {
        const parsedJson = JSON.parse(data.json);
        entries = parsedJson?.config && typeof parsedJson.config === 'object' ? parsedJson.config : parsedJson;
      }
      const updated = rpc.channelOrchestrator.updateConfigBatch(entries);
      if (updated) await rpc.invokeBroadcastConfigRefresh();
      result = { ok: true, updated: Boolean(updated), config: readCfg() };
    } else if (action === 'config-reset' || action === 'config-reset-preferences') {
      const defs = cdp?.DEFAULT_CONFIG && typeof cdp.DEFAULT_CONFIG === 'object' ? cdp.DEFAULT_CONFIG : {};
      const updated = rpc.channelOrchestrator.updateConfigBatch(defs);
      if (updated) await rpc.invokeBroadcastConfigRefresh();
      result = { ok: true, updated: Boolean(updated), config: readCfg() };
    } else if (action === 'dock-set-width') {
      result = { ok: true, config: readCfg() };
    } else if (action === 'module-disable' || action === 'module-enable' || action === 'module-undo') {
      const mod = String(data.moduleId || data.module || '').trim();
      const cur = readCfg();
      const hid = parseHiddenTabs(cur.hiddenDockTabs);
      const patch = {};
      if (action === 'module-disable' && OPTIONAL_MODULES.includes(mod)) {
        hid.add(mod);
        if (mod === 'mascot') patch.mascot = 'off';
        if (mod === 'ai') patch.thoughtTranslate = 'off';
      } else if ((action === 'module-enable' || action === 'module-undo') && OPTIONAL_MODULES.includes(mod)) {
        hid.delete(mod);
      }
      patch.hiddenDockTabs = OPTIONAL_MODULES.filter((m) => hid.has(m)).join(',');
      const updated = rpc.channelOrchestrator.updateConfigBatch(patch);
      if (updated) await rpc.invokeBroadcastConfigRefresh();
      result = { ok: true, config: readCfg() };
    } else if (action === 'modules-catalog') {
      const cur = readCfg();
      const hid = parseHiddenTabs(cur.hiddenDockTabs);
      result = {
        ok: true,
        modules: [
          { id: 'wallpaper', enabled: !hid.has('wallpaper'), impactLevel: 'high-gpu', tags: ['gpu'], attachedDlcs: [] },
          { id: 'mascot', enabled: !hid.has('mascot'), impactLevel: 'medium', tags: [], attachedDlcs: [] },
          { id: 'ai', enabled: !hid.has('ai'), impactLevel: 'light', tags: [], attachedDlcs: [] },
        ],
      };
    } else if (action === 'dlc-state' || action === 'dlc-install-status' || action === 'dlc-theme-manifest') {
      result = { ok: true, packs: [], installed: [], phase: 'idle' };
    } else if (action === 'snapshot-list') {
      result = { ok: true, snapshots: [] };
    } else if (action === 'proxy-get' || action === 'proxy-save') {
      result = { ok: true, proxy: { mode: 'system', url: String(data.url || '') } };
    } else if (action === 'host-bridge-open-settings' || action === 'host-bridge-open-appearance') {
      if (checkCtx()) {
        await sendFireAndForgetEval(entry.session, `(() => { const b = document.querySelector('[data-testid="settings-button"],button[aria-label*="Settings"],button[title*="Settings"]'); if (b && typeof b.click === 'function') b.click(); })()`, executionContextId);
      }
      result = { ok: true, openedSettings: true };
    } else if (action === 'mascot-stage-open') {
      const expr = typeof cdp?.buildMascotStageBundleExpression === 'function' ? cdp.buildMascotStageBundleExpression() : '';
      if (expr && checkCtx()) {
        await sendFireAndForgetEval(entry.session, expr, executionContextId);
        result = { ok: true, mounted: true };
      } else {
        result = { ok: false, error: 'mascot_stage_bundle_unavailable' };
      }
    } else if (action === 'mascot-codex-open') {
      const curCfg = readCfg();
      const expr = typeof cdp?.buildMascotBondChannelExpression === 'function'
        ? cdp.buildMascotBondChannelExpression(curCfg)
        : '';
      if (expr && checkCtx()) {
        await sendFireAndForgetEval(entry.session, expr, executionContextId);
        result = { ok: true, mounted: true };
      } else {
        result = { ok: false, error: 'mascot_codex_bundle_unavailable' };
      }
    } else if (action === 'host-bridge-probe') {
      result = { ok: true, fallbackToNative: true, probe: { entries: [] } };
    } else if (action === 'llm-state' || action === 'llm-save-bindings') {
      result = { ok: true, state: { profiles: [], bindings: { thought: { mode: 'off', profileId: '', modelOverride: '' }, suggester: { enabled: false, profileId: '', modelOverride: '' }, promptEnhancer: { enabled: false, profileId: '', modelOverride: '' } } } };
    } else if (action === 'thought-prefs-get' || action === 'thought-prefs-save') {
      result = { ok: true, translateToolSummaries: Boolean(data.translateToolSummaries), translateTitles: Boolean(data.translateTitles), stylePreset: String(data.stylePreset || 'technical'), customPrompt: String(data.customPrompt || '') };
    } else if (action === 'suggester-prefs-get' || action === 'suggester-prefs-save') {
      result = { ok: true, ttlMinutes: Number(data.ttlMinutes) || 15, cacheCount: 0 };
    } else {
      result = { ok: false, error: 'unsupported_dock_action', action };
    }
  } catch (err) {
    result = { ok: false, error: sanitizeSecretText(err?.message || err) };
  }

  if (checkCtx()) {
    const safeId = Number(reqId) | 0;
    const payloadExpr = formatJsonArgForEval(result);
    const resolveExpr = `(() => { const r = ${payloadExpr}; if (typeof window.__agPrismDockResolve === 'function') window.__agPrismDockResolve(${safeId}, r); else if (window.__agPrismDockBridge && typeof window.__agPrismDockBridge.resolve === 'function') window.__agPrismDockBridge.resolve(${safeId}, r); })()`;
    await sendFireAndForgetEval(entry.session, resolveExpr, executionContextId);
  }
  return result;
}
