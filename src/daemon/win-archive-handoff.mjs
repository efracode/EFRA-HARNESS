// EFRA HARNESS Windows 脱 Job Object 归档/还原移交与 Watcher 一键引导协调器（L3 ESM，零静态循环）
import path from 'node:path';
import { createRequire } from 'node:module';
import serviceLocale from '../utils/service-locale.cjs';
import storageMessages from '../utils/service-messages-storage.cjs';

const require = createRequire(import.meta.url);
const {
  canBootstrapWindowsWatcher,
  ensureWindowsOutOfJobWatcherAsync,
  spawnExplorerOutOfJobArchiveTaskAsync,
} = require('../platform/win-watcher-bootstrap.cjs');

const { resolveServiceLocale } = serviceLocale;
const { getStorageMessage } = storageMessages;

export async function prepareWindowsOutOfJobArchiveOrFallback(
  upd,
  arch,
  taskPayload,
  { inJobObject = false, watcherAlive = false, testOverrides = null } = {}
) {
  const allowAttempt =
    inJobObject &&
    !watcherAlive &&
    typeof testOverrides?.spawnHook !== 'function' &&
    (testOverrides?.watcherAlive !== false || Boolean(testOverrides?.winBootstrap));
  if (!allowAttempt) {
    return { watcherReady: false, directSpawnRes: null };
  }

  const bootstrapOpts = {
    pluginDir: upd?.rootDir || '',
    allowCompile: testOverrides?.allowWatcherCompile !== false,
    ...(testOverrides?.winBootstrap || {}),
  };

  try {
    const ensured = await ensureWindowsOutOfJobWatcherAsync(bootstrapOpts);
    if (ensured && ensured.alive) {
      return { watcherReady: true, directSpawnRes: null };
    }
  } catch {}

  if (testOverrides?.allowExplorerHandoff !== false && upd?.rootDir && arch) {
    try {
      const payload = {
        ...taskPayload,
        ownDaemonPid:
          Number.isInteger(Number(taskPayload?.ownDaemonPid)) && Number(taskPayload.ownDaemonPid) > 0
            ? Number(taskPayload.ownDaemonPid)
            : process.pid,
        pluginDir: upd.rootDir,
      };
      const expRes = await spawnExplorerOutOfJobArchiveTaskAsync(arch, payload, {
        scriptPath: path.join(upd.rootDir, 'sidecars', 'daemon', 'conversation-archive.mjs'),
        ...(testOverrides?.winBootstrap || {}),
      });
      if (expRes && expRes.spawned) {
        return { watcherReady: false, directSpawnRes: expRes };
      }
    } catch {}
  }

  return { watcherReady: false, directSpawnRes: null };
}

export function buildWatcherRequiredFallbackExtras(
  upd,
  arch,
  {
    archiveDir,
    isRestore = false,
    restoreBatch = 'latest',
    mode = 'subagents',
    subagentMaxAgeHours = 2,
    lang = 'en',
    testOverrides = null,
  } = {}
) {
  let helperScriptPath = '';
  if (upd?.rootDir && typeof arch?.writeHelperScripts === 'function') {
    try {
      const helpers = arch.writeHelperScripts({
        scriptPath: path.join(upd.rootDir, 'sidecars', 'daemon', 'conversation-archive.mjs'),
        archiveDir,
        mode,
        subagentMaxAgeHours,
        restoreBatch,
        writeArchiveScript: !isRestore,
        writeRestoreScript: isRestore,
        lang,
      });
      helperScriptPath = String((isRestore ? helpers?.restoreScriptPath : helpers?.archiveScriptPath) || '');
    } catch {}
  }

  let canBootstrap = false;
  try {
    canBootstrap = Boolean(
      canBootstrapWindowsWatcher({
        pluginDir: upd?.rootDir || '',
        ...(testOverrides?.winBootstrap || {}),
      })
    );
  } catch {}

  return {
    ...(helperScriptPath ? { helperScriptPath, clipPath: helperScriptPath } : {}),
    canBootstrapWatcher: canBootstrap,
  };
}

export async function handleBootstrapWatcherAction(upd, rawInput = {}, testOverrides = null) {
  const reqLang = resolveServiceLocale(
    {
      lang: rawInput && typeof rawInput === 'object' ? (rawInput.lang || rawInput.locale) : '',
      getConfig: () => upd?.getCdp?.()?.readConfig?.(),
    },
    'en'
  );
  const res = await ensureWindowsOutOfJobWatcherAsync({
    pluginDir: upd?.rootDir || '',
    allowCompile: testOverrides?.allowWatcherCompile !== false,
    ...(testOverrides?.winBootstrap || {}),
  });
  const alive = Boolean(res && res.alive);
  return {
    ok: alive,
    action: 'bootstrap-watcher',
    alive,
    built: Boolean(res && res.built),
    woken: Boolean(res && res.woken),
    pid: Number(res && res.pid) || 0,
    watcherExe: String((res && res.watcherExe) || ''),
    ...(alive ? {} : { error: getStorageMessage('watcherRequiredWin32Sidecar', reqLang) }),
  };
}
