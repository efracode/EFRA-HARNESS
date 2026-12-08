// Windows 脱 Job Object Watcher 编译安装、唤醒与 explorer.exe 离线归档移交引擎（L2 纯 CJS，零外部依赖）
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');
const {
  isPidAlive,
  inspectProcessSync,
  matchesExpectedDaemonSignature,
} = require('./process-probe.cjs');

const PLUGIN_MANAGED_WATCHER_MARKER = '.plugin-managed-watcher.json';
const UNSAFE_BATCH_CHARS_RE = /[\r\n\0"&|<>^`$;!%]/;
const WATCHER_SOURCE_RELS = Object.freeze([
  'installer/watcher/app.manifest',
  'installer/common/MiniJson.cs',
  'installer/common/CdpClient.cs',
  'installer/common/RuntimeChannels.cs',
  'installer/watcher/Program.cs',
  'installer/watcher/FilePicker.cs',
]);

function sleepSync(ms) {
  const dur = Math.max(1, Number(ms) || 1);
  try {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, dur);
  } catch {
    const end = Date.now() + dur;
    while (Date.now() < end) {}
  }
}

function isSymlinkSync(targetPath) {
  try {
    return fs.lstatSync(targetPath).isSymbolicLink();
  } catch {
    return false;
  }
}

function isRegularNonSymlinkFile(filePath, existsFn = fs.existsSync) {
  try {
    if (!filePath || !existsFn(filePath)) return false;
    const st = fs.lstatSync(filePath);
    return !st.isSymbolicLink() && st.isFile();
  } catch {
    return false;
  }
}

function assertNoSymlinkChain(targetPath, label) {
  let cur = path.resolve(String(targetPath || ''));
  while (cur) {
    try {
      if (fs.lstatSync(cur).isSymbolicLink()) {
        throw new Error(`Refusing symbolic link in ${label}: ${cur}`);
      }
    } catch (err) {
      if (err && err.code !== 'ENOENT') throw err;
    }
    const parent = path.dirname(cur);
    if (!parent || parent === cur) break;
    cur = parent;
  }
}

function resolveDefaultWindowsWatcherDir({ env = process.env, homeDir = os.homedir() } = {}) {
  const localAppData =
    typeof env?.LOCALAPPDATA === 'string' && env.LOCALAPPDATA.trim()
      ? env.LOCALAPPDATA.trim()
      : path.join(homeDir, 'AppData', 'Local');
  return path.join(path.resolve(localAppData), 'obsidian-prism');
}

function resolveWindowsWatcherBinaryPath(opts = {}) {
  const dir = opts.watcherDir
    ? path.resolve(String(opts.watcherDir))
    : resolveDefaultWindowsWatcherDir(opts);
  return path.join(dir, 'obsidian-prism-watcher.exe');
}

function readWatcherPidFile(pidFile) {
  try {
    if (!pidFile || !fs.existsSync(pidFile)) return 0;
    const st = fs.lstatSync(pidFile);
    if (st.isSymbolicLink() || !st.isFile() || st.size > 64) return 0;
    const raw = fs.readFileSync(pidFile, 'utf8').trim();
    if (!/^\d+$/.test(raw)) return 0;
    const pid = parseInt(raw, 10);
    return Number.isInteger(pid) && pid > 0 && pid !== process.pid ? pid : 0;
  } catch {
    return 0;
  }
}

function isPidAliveWithFn(pid, killFn = process.kill) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  if (killFn === process.kill) return isPidAlive(pid);
  try {
    killFn(pid, 0);
    return true;
  } catch (err) {
    return Boolean(err && err.code === 'EPERM');
  }
}

function isWindowsWatcherProcessAlive(opts = {}) {
  const watcherDir = opts.watcherDir
    ? path.resolve(String(opts.watcherDir))
    : resolveDefaultWindowsWatcherDir(opts);
  const watcherExe = resolveWindowsWatcherBinaryPath({ ...opts, watcherDir });
  const pidFile = opts.watcherPidFile ? path.resolve(String(opts.watcherPidFile)) : path.join(watcherDir, '.watch.pid');
  const pid = readWatcherPidFile(pidFile);
  if (!pid) return { alive: false, pid: 0, watcherDir, watcherExe };

  const killFn = typeof opts.killFn === 'function' ? opts.killFn : process.kill;
  if (!isPidAliveWithFn(pid, killFn)) {
    return { alive: false, pid: 0, watcherDir, watcherExe };
  }

  const plat = opts.platform || process.platform;
  const inspectFn = typeof opts.inspectFn === 'function' ? opts.inspectFn : (plat === 'win32' ? inspectProcessSync : null);
  if (typeof inspectFn === 'function') {
    const info = inspectFn(pid, opts);
    if (info && info.imageName && !matchesExpectedDaemonSignature(info.imageName, info.commandLine || '')) {
      return { alive: false, pid: 0, watcherDir, watcherExe };
    }
  }
  return { alive: true, pid, watcherDir, watcherExe };
}

function hasCompleteWatcherSources(rootDir) {
  if (!rootDir || isSymlinkSync(rootDir)) return false;
  return WATCHER_SOURCE_RELS.every((rel) => isRegularNonSymlinkFile(path.join(rootDir, ...rel.split('/'))));
}

function resolveWatcherCSharpSourceRoot({ pluginDir = '', sourceRepoDir = '' } = {}) {
  const candidates = [];
  if (sourceRepoDir) candidates.push(path.resolve(String(sourceRepoDir)));
  if (pluginDir) {
    const absPlugin = path.resolve(String(pluginDir));
    candidates.push(absPlugin);
    const metaPath = path.join(absPlugin, 'repo-meta.json');
    try {
      if (isRegularNonSymlinkFile(metaPath)) {
        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
        if (meta && typeof meta.sourceRepoDir === 'string' && meta.sourceRepoDir.trim()) {
          candidates.push(path.resolve(meta.sourceRepoDir.trim()));
        }
      }
    } catch {}
  }
  const seen = new Set();
  for (const cand of candidates) {
    const key = cand.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    if (hasCompleteWatcherSources(cand)) return cand;
  }
  return null;
}

function findDotNetFrameworkCsc({ env = process.env, existsSync = fs.existsSync } = {}) {
  const winDir = (env && (env.WINDIR || env.SystemRoot)) || 'C:\\Windows';
  const candidates = [
    path.join(winDir, 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe'),
    path.join(winDir, 'Microsoft.NET', 'Framework', 'v4.0.30319', 'csc.exe'),
  ];
  for (const cand of candidates) {
    try {
      if (existsSync(cand)) return cand;
    } catch {}
  }
  return null;
}

function canBootstrapWindowsWatcher(opts = {}) {
  const watcherExe = resolveWindowsWatcherBinaryPath(opts);
  const existsFn = typeof opts.existsSync === 'function' ? opts.existsSync : fs.existsSync;
  if (isRegularNonSymlinkFile(watcherExe, existsFn)) return true;
  return Boolean(resolveWatcherCSharpSourceRoot(opts) && findDotNetFrameworkCsc(opts));
}

function stopWindowsWatcherInDirSync(watcherDir, { inspectFn = inspectProcessSync, killFn = process.kill, timeoutMs = 1500, platform = process.platform } = {}) {
  const dir = path.resolve(String(watcherDir || ''));
  const pidFile = path.join(dir, '.watch.pid');
  const pid = readWatcherPidFile(pidFile);
  if (pid > 0 && isPidAliveWithFn(pid, killFn)) {
    let owned = false;
    if (typeof inspectFn === 'function') {
      const info = inspectFn(pid, { platform });
      owned = Boolean(info && info.imageName && matchesExpectedDaemonSignature(info.imageName, info.commandLine || ''));
    }
    if (owned) {
      try { killFn(pid); } catch {}
      const deadline = Date.now() + Math.max(100, Number(timeoutMs) || 1500);
      while (Date.now() < deadline && isPidAliveWithFn(pid, killFn)) {
        sleepSync(80);
      }
    }
  }
  try {
    if (fs.existsSync(pidFile) && !isSymlinkSync(pidFile)) fs.unlinkSync(pidFile);
  } catch {}
}

function resolveVersionTuple(rawVersion, rootDir) {
  let ver = String(rawVersion || '').trim().replace(/^v/i, '');
  if (!ver && rootDir) {
    try {
      const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
      if (pkg && typeof pkg.version === 'string') ver = pkg.version.trim().replace(/^v/i, '');
    } catch {}
  }
  const m = /^(\d+)\.(\d+)\.(\d+)/.exec(ver);
  if (!m) return { version: ver || '1.0.0', windows4: '1.0.0.0' };
  return { version: ver, windows4: `${m[1]}.${m[2]}.${m[3]}.0` };
}

function escapeCSharpLiteral(s) {
  return String(s ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ');
}

function buildWatcherAssemblyInfoCs({ version, windows4 }) {
  const year = new Date().getUTCFullYear();
  return [
    'using System.Reflection;',
    '',
    '[assembly: AssemblyTitle("EFRA HARNESS Watcher")]',
    '[assembly: AssemblyDescription("EFRA HARNESS Background Optical Bridge Watcher for Antigravity")]',
    '[assembly: AssemblyCompany("EFRA")]',
    '[assembly: AssemblyProduct("EFRA CUSTOM UI")]',
    `[assembly: AssemblyCopyright("Copyright (c) ${year} EFRA. Licensed under GPL-3.0-only.")]`,
    `[assembly: AssemblyVersion("${escapeCSharpLiteral(windows4)}")]`,
    `[assembly: AssemblyFileVersion("${escapeCSharpLiteral(windows4)}")]`,
    `[assembly: AssemblyInformationalVersion("${escapeCSharpLiteral(version)}")]`,
    '',
  ].join('\n');
}

function ensurePluginManagedWatcherManifestSync(watcherDir, { version = '1.0.0', overwrite = false } = {}) {
  try {
    if (!watcherDir || fs.existsSync(path.join(watcherDir, 'install-manifest.json'))) return false;
    const manifestPath = path.join(watcherDir, 'manifest.json');
    if (fs.existsSync(manifestPath)) {
      if (isSymlinkSync(manifestPath) || !overwrite) return false;
    }
    assertNoSymlinkChain(manifestPath, 'watcher manifest');
    const payload = {
      version: String(version || '1.0.0'),
      styleId: 'ag-prism-css',
      settingBinding: '__agPrismSetting',
      parts: [],
      defaultConfig: {},
      validators: {},
      removeExpression: '',
    };
    const tmpPath = `${manifestPath}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmpPath, manifestPath);
    return true;
  } catch {
    return false;
  }
}

function buildAndInstallWindowsWatcherSync(opts = {}) {
  const root = resolveWatcherCSharpSourceRoot({ pluginDir: opts.pluginDir, sourceRepoDir: opts.sourceRoot });
  if (!root) return { ok: false, built: false, reason: 'source-missing' };
  const csc = typeof opts.cscPath === 'string' && opts.cscPath ? opts.cscPath : findDotNetFrameworkCsc(opts);
  if (!csc) return { ok: false, built: false, reason: 'csc-missing' };

  const watcherDir = opts.watcherDir ? path.resolve(String(opts.watcherDir)) : resolveDefaultWindowsWatcherDir(opts);
  const watcherExe = resolveWindowsWatcherBinaryPath({ ...opts, watcherDir });
  assertNoSymlinkChain(watcherDir, 'watcherDir');

  const verTuple = resolveVersionTuple(opts.version, root);
  const execFn = typeof opts.execFileSyncFn === 'function' ? opts.execFileSyncFn : execFileSync;
  const stageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'efra-watcher-stage-'));
  try {
    const asmInfoPath = path.join(stageDir, 'WatcherAssemblyInfo.cs');
    const stagedExe = path.join(stageDir, 'obsidian-prism-watcher.exe');
    fs.writeFileSync(asmInfoPath, buildWatcherAssemblyInfoCs(verTuple), 'utf8');

    const cscArgs = [
      '/nologo',
      '/utf8output',
      '/codepage:65001',
      '/warnaserror',
      '/target:winexe',
      '/optimize+',
    ];
    if (Buffer.isBuffer(opts.icoBuffer) && opts.icoBuffer.length > 0) {
      const icoPath = path.join(stageDir, 'app.ico');
      fs.writeFileSync(icoPath, opts.icoBuffer);
      cscArgs.push(`/win32icon:${icoPath}`);
    }
    cscArgs.push(
      `/win32manifest:${path.join(root, 'installer', 'watcher', 'app.manifest')}`,
      `/out:${stagedExe}`,
      '/r:System.dll',
      '/r:System.Core.dll',
      '/r:System.Drawing.dll',
      '/r:System.Net.Http.dll',
      '/r:System.Windows.Forms.dll',
      asmInfoPath,
      ...WATCHER_SOURCE_RELS.slice(1).map((rel) => path.join(root, ...rel.split('/')))
    );

    execFn(csc, cscArgs, { windowsHide: true, stdio: 'pipe', timeout: 60000 });
    if (!fs.existsSync(stagedExe)) {
      return { ok: false, built: false, reason: 'compile-no-output' };
    }

    fs.mkdirSync(watcherDir, { recursive: true });
    assertNoSymlinkChain(watcherExe, 'watcherExe');
    stopWindowsWatcherInDirSync(watcherDir, opts);

    const tmpDest = `${watcherExe}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.copyFileSync(stagedExe, tmpDest);
    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        if (fs.existsSync(watcherExe)) {
          if (isSymlinkSync(watcherExe)) throw new Error('Refusing symlink watcher binary');
          try { fs.chmodSync(watcherExe, 0o666); } catch {}
        }
        fs.renameSync(tmpDest, watcherExe);
        break;
      } catch (err) {
        if (attempt >= 3) {
          try { fs.unlinkSync(tmpDest); } catch {}
          throw err;
        }
        sleepSync(120 * (attempt + 1));
      }
    }

    if (!fs.existsSync(path.join(watcherDir, 'install-manifest.json'))) {
      ensurePluginManagedWatcherManifestSync(watcherDir, { version: verTuple.version, overwrite: true });
      const markerPath = path.join(watcherDir, PLUGIN_MANAGED_WATCHER_MARKER);
      assertNoSymlinkChain(markerPath, 'watcher marker');
      const tmpMarker = `${markerPath}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
      fs.writeFileSync(
        tmpMarker,
        JSON.stringify(
          { schema: 1, managedBy: 'install-plugin', version: verTuple.version, installedAt: new Date().toISOString() },
          null,
          2
        ) + '\n',
        { encoding: 'utf8', mode: 0o600 }
      );
      fs.renameSync(tmpMarker, markerPath);
    }

    return { ok: true, built: true, watcherDir, watcherExe, version: verTuple.version };
  } catch (err) {
    return { ok: false, built: false, reason: 'compile-failed', error: String(err?.message || err), watcherDir, watcherExe };
  } finally {
    try { fs.rmSync(stageDir, { recursive: true, force: true }); } catch {}
  }
}

function resolveExplorerExePath(opts = {}) {
  if (typeof opts.explorerPath === 'string' && opts.explorerPath.trim()) {
    return opts.explorerPath.trim();
  }
  const winDir = (opts.env && (opts.env.WINDIR || opts.env.SystemRoot)) || process.env.WINDIR || 'C:\\Windows';
  return path.join(winDir, 'explorer.exe');
}

async function wakeWindowsWatcherOutOfJobAsync(opts = {}) {
  const pre = isWindowsWatcherProcessAlive(opts);
  if (pre.alive) {
    return { ok: true, alive: true, woken: false, pid: pre.pid, watcherExe: pre.watcherExe };
  }
  const existsFn = typeof opts.existsSync === 'function' ? opts.existsSync : fs.existsSync;
  if (!isRegularNonSymlinkFile(pre.watcherExe, existsFn)) {
    return { ok: false, alive: false, woken: false, reason: 'watcher-binary-missing', watcherExe: pre.watcherExe };
  }
  const verTuple = resolveVersionTuple(opts.version, opts.sourceRoot || opts.pluginDir);
  ensurePluginManagedWatcherManifestSync(pre.watcherDir, { version: verTuple.version, overwrite: false });

  const spawnFn = typeof opts.spawnFn === 'function' ? opts.spawnFn : spawn;
  const explorerExe = resolveExplorerExePath(opts);
  try {
    const child = spawnFn(explorerExe, [pre.watcherExe], {
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    });
    if (child && typeof child.on === 'function') child.on('error', () => {});
    if (child && typeof child.unref === 'function') child.unref();
  } catch (err) {
    return { ok: false, alive: false, woken: false, reason: 'explorer-spawn-failed', error: String(err?.message || err), watcherExe: pre.watcherExe };
  }

  const sleepFn = typeof opts.sleep === 'function' ? opts.sleep : (ms) => new Promise((r) => setTimeout(r, ms));
  const pollMs = Math.max(20, Number(opts.pollMs) || 120);
  const deadline = Date.now() + Math.max(200, Number(opts.waitAliveMs) || 4000);
  while (Date.now() <= deadline) {
    await sleepFn(pollMs);
    const probe = isWindowsWatcherProcessAlive(opts);
    if (probe.alive) {
      await sleepFn(Math.min(250, Math.max(40, pollMs * 2)));
      const confirm = isWindowsWatcherProcessAlive(opts);
      if (confirm.alive) {
        return { ok: true, alive: true, woken: true, pid: confirm.pid, watcherExe: pre.watcherExe };
      }
    }
  }
  return { ok: false, alive: false, woken: true, reason: 'wake-timeout', watcherExe: pre.watcherExe };
}

async function ensureWindowsOutOfJobWatcherAsync(opts = {}) {
  const pre = isWindowsWatcherProcessAlive(opts);
  if (pre.alive) {
    return { ok: true, alive: true, built: false, woken: false, pid: pre.pid, watcherExe: pre.watcherExe };
  }
  let built = false;
  const existsFn = typeof opts.existsSync === 'function' ? opts.existsSync : fs.existsSync;
  if (!isRegularNonSymlinkFile(pre.watcherExe, existsFn) && opts.allowCompile !== false) {
    const buildRes = buildAndInstallWindowsWatcherSync(opts);
    if (buildRes && buildRes.ok) built = true;
  }
  const wakeRes = await wakeWindowsWatcherOutOfJobAsync(opts);
  return { ...wakeRes, built };
}

function pruneStaleExplorerCmdFiles(archiveDir, maxAgeMs = 600000) {
  try {
    if (!archiveDir || !fs.existsSync(archiveDir) || isSymlinkSync(archiveDir)) return;
    const now = Date.now();
    for (const ent of fs.readdirSync(archiveDir, { withFileTypes: true })) {
      if (ent.isSymbolicLink() || !ent.isFile()) continue;
      if (!/^efra-offline-task-[0-9a-f]+\.cmd$/i.test(ent.name)) continue;
      const fp = path.join(archiveDir, ent.name);
      try {
        const st = fs.lstatSync(fp);
        if (!st.isSymbolicLink() && st.isFile() && now - st.mtimeMs > maxAgeMs) fs.unlinkSync(fp);
      } catch {}
    }
  } catch {}
}

async function spawnExplorerOutOfJobArchiveTaskAsync(arch, taskPayload, opts = {}) {
  const archiveDir = path.resolve(String(taskPayload?.archiveDir || arch.getDefaultArchiveDir()));
  assertNoSymlinkChain(archiveDir, 'archiveDir');
  fs.mkdirSync(archiveDir, { recursive: true });
  pruneStaleExplorerCmdFiles(archiveDir);

  let staged = null;
  try {
    arch.spawnDetachedArchiveTask(taskPayload, {
      ...opts,
      spawnHook: (info) => {
        staged = info;
        return { spawned: false, staged: true };
      },
    });
  } catch (err) {
    return { spawned: false, reason: 'stage-failed', error: String(err?.message || err) };
  }
  if (!staged || !staged.nodeExec || !staged.scriptPath || !staged.taskFile) {
    return { spawned: false, reason: 'stage-incomplete' };
  }
  if (
    UNSAFE_BATCH_CHARS_RE.test(staged.nodeExec) ||
    UNSAFE_BATCH_CHARS_RE.test(staged.scriptPath) ||
    UNSAFE_BATCH_CHARS_RE.test(staged.taskFile)
  ) {
    try { fs.unlinkSync(staged.taskFile); } catch {}
    return { spawned: false, reason: 'unsafe-batch-path' };
  }

  const cmdPath = path.join(archiveDir, `efra-offline-task-${crypto.randomBytes(6).toString('hex')}.cmd`);
  assertNoSymlinkChain(cmdPath, 'explorer offline cmd');
  const cmdLines = [
    '@echo off',
    'setlocal',
    staged.useElectronAsNode ? 'set "ELECTRON_RUN_AS_NODE=1"' : 'set "ELECTRON_RUN_AS_NODE="',
    `"${staged.nodeExec}" "${staged.scriptPath}" "--run-task=${staged.taskFile}"`,
    '',
  ];
  fs.writeFileSync(cmdPath, cmdLines.join('\r\n'), { encoding: 'utf8', mode: 0o600 });

  const spawnFn = typeof opts.spawnFn === 'function' ? opts.spawnFn : spawn;
  const explorerExe = resolveExplorerExePath(opts);
  try {
    const child = spawnFn(explorerExe, [cmdPath], {
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    });
    if (child && typeof child.on === 'function') child.on('error', () => {});
    if (child && typeof child.unref === 'function') child.unref();
  } catch (err) {
    try { fs.unlinkSync(cmdPath); } catch {}
    try { fs.unlinkSync(staged.taskFile); } catch {}
    return { spawned: false, reason: 'explorer-spawn-failed', error: String(err?.message || err) };
  }

  const sleepFn = typeof opts.sleep === 'function' ? opts.sleep : (ms) => new Promise((r) => setTimeout(r, ms));
  const pollMs = Math.max(20, Number(opts.pollMs) || 120);
  const deadline = Date.now() + Math.max(200, Number(opts.waitClaimMs) || 4500);
  while (Date.now() <= deadline) {
    await sleepFn(pollMs);
    const taskRemoved = !fs.existsSync(staged.taskFile);
    const activeInfo = typeof arch.inspectActiveArchiveTask === 'function' ? arch.inspectActiveArchiveTask(archiveDir) : null;
    const activeClaimed = Boolean(activeInfo?.active && Number(activeInfo.pid) > 0);
    if (taskRemoved || activeClaimed) {
      try { fs.unlinkSync(cmdPath); } catch {}
      return { spawned: true, method: 'explorer-cmd-handoff', taskFile: staged.taskFile };
    }
  }

  try { fs.unlinkSync(cmdPath); } catch {}
  try { fs.unlinkSync(staged.taskFile); } catch {}
  return { spawned: false, reason: 'explorer-handoff-timeout' };
}

module.exports = {
  PLUGIN_MANAGED_WATCHER_MARKER,
  resolveDefaultWindowsWatcherDir,
  resolveWindowsWatcherBinaryPath,
  isWindowsWatcherProcessAlive,
  resolveWatcherCSharpSourceRoot,
  findDotNetFrameworkCsc,
  canBootstrapWindowsWatcher,
  stopWindowsWatcherInDirSync,
  buildAndInstallWindowsWatcherSync,
  wakeWindowsWatcherOutOfJobAsync,
  ensureWindowsOutOfJobWatcherAsync,
  spawnExplorerOutOfJobArchiveTaskAsync,
};
