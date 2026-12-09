import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { createSettingsMiniDom } from './helpers/mini-dom.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const winBootstrap = require(path.join(ROOT, 'src', 'platform', 'win-watcher-bootstrap.cjs'));
const { uninstallPlugin } = require(path.join(ROOT, 'tools', 'install-plugin.cjs'));
const storageMsgs = require(path.join(ROOT, 'src', 'utils', 'service-messages-storage.cjs'));

function makeTmpDir(prefix = 'efra-win-watch-test-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function createFakeUpd(rootDir, stateDir) {
  let cfg = { autoArchiveOnExit: false, language: 'en' };
  const fakeTel = {
    getWarmReaderSummaries: () => ({}),
    getDiscoveredSubagents: () => new Map(),
    getStoreSessions: () => new Map(),
    getUsageDiskCacheScope: () => new Map(),
    flushUsageDiskCache: () => {},
    waitPendingUsageFlush: async () => {},
    ensureLsClient: async () => ({ call: async () => ({ trajectorySummaries: {} }) }),
    rememberDiscoveredSubagentList: () => {},
    beginActivity: () => {},
    endActivity: () => {},
  };
  return {
    rootDir,
    telemetry: fakeTel,
    _storageGuardStateFile: path.join(stateDir, 'sg-state.json'),
    getCdp: () => ({ readConfig: () => ({ ...cfg }) }),
    getSessions: () => new Map(),
    getBrowserPort: () => 0,
    getOverridePort: () => 0,
    getPortFile: () => '',
    invalidateStorageHealthCache: () => {},
    updateConfigSetting: (k, v) => {
      cfg[k] = v;
      return true;
    },
    invokeBroadcastConfigRefresh: async () => {},
    resolveGitRepoDir: () => rootDir,
    getAutoArchiveOnExitSetting: () => Boolean(cfg.autoArchiveOnExit),
  };
}

test('win-watcher-bootstrap resolves C# sources via repo-meta, rejects PID reuse, compiles Watcher with Law 7e PE metadata, and wakes via explorer.exe', async () => {
  const tmp = makeTmpDir();
  try {
    const pluginDir = path.join(tmp, 'plugin');
    const watcherDir = path.join(tmp, 'local-watcher');
    const cscPath = path.join(tmp, 'csc.exe');
    fs.mkdirSync(pluginDir, { recursive: true });
    fs.mkdirSync(watcherDir, { recursive: true });
    fs.writeFileSync(cscPath, 'stub', 'utf8');
    fs.writeFileSync(
      path.join(pluginDir, 'repo-meta.json'),
      JSON.stringify({ sourceRepoDir: ROOT }, null, 2),
      'utf8'
    );

    // 1) Source resolution via repo-meta.json
    const resolvedRoot = winBootstrap.resolveWatcherCSharpSourceRoot({ pluginDir });
    assert.equal(resolvedRoot, path.resolve(ROOT));
    assert.equal(winBootstrap.canBootstrapWindowsWatcher({ pluginDir, watcherDir, cscPath }), true);

    // 2) PID liveness & Windows PID-reuse rejection
    const pidFile = path.join(watcherDir, '.watch.pid');
    fs.writeFileSync(pidFile, '9101\n', 'utf8');
    const aliveWatcher = winBootstrap.isWindowsWatcherProcessAlive({
      platform: 'win32',
      watcherDir,
      killFn: () => true,
      inspectFn: () => ({ pid: 9101, imageName: 'obsidian-prism-watcher.exe', commandLine: '' }),
    });
    assert.equal(aliveWatcher.alive, true);
    assert.equal(aliveWatcher.pid, 9101);

    const reusedPid = winBootstrap.isWindowsWatcherProcessAlive({
      platform: 'win32',
      watcherDir,
      killFn: () => true,
      inspectFn: () => ({ pid: 9101, imageName: 'notepad.exe', commandLine: '' }),
    });
    assert.equal(reusedPid.alive, false);
    fs.unlinkSync(pidFile);

    // 3) Build & install Watcher via mocked csc.exe (writes .plugin-managed-watcher.json when install-manifest.json absent)
    let capturedCscArgs = [];
    let capturedAsmInfo = '';
    const buildRes = winBootstrap.buildAndInstallWindowsWatcherSync({
      pluginDir,
      watcherDir,
      cscPath,
      version: '1.0.9-beta.2',
      execFileSyncFn: (_exe, args) => {
        capturedCscArgs = args;
        const asmFile = args.find((a) => a.endsWith('WatcherAssemblyInfo.cs'));
        capturedAsmInfo = fs.readFileSync(asmFile, 'utf8');
        const outArg = args.find((a) => a.startsWith('/out:'));
        fs.writeFileSync(outArg.slice(5), 'MZ-FAKE-WATCHER', 'utf8');
      },
    });
    assert.equal(buildRes.ok, true);
    assert.equal(buildRes.built, true);
    assert.ok(fs.existsSync(buildRes.watcherExe));
    assert.ok(fs.existsSync(path.join(watcherDir, 'manifest.json')));
    assert.ok(fs.existsSync(path.join(watcherDir, winBootstrap.PLUGIN_MANAGED_WATCHER_MARKER)));
    assert.ok(capturedCscArgs.includes('/target:winexe'));
    assert.ok(capturedCscArgs.some((a) => a.startsWith('/win32manifest:')));
    assert.ok(capturedAsmInfo.includes('AssemblyTitle("EFRA HARNESS Watcher")'));
    assert.ok(capturedAsmInfo.includes('AssemblyVersion("1.0.9.0")'));

    // If install-manifest.json exists, plugin marker must NOT be written
    const installerDir = path.join(tmp, 'installer-watcher');
    fs.mkdirSync(installerDir, { recursive: true });
    fs.writeFileSync(path.join(installerDir, 'install-manifest.json'), '{"schemaVersion":2}', 'utf8');
    const instBuild = winBootstrap.buildAndInstallWindowsWatcherSync({
      sourceRoot: ROOT,
      watcherDir: installerDir,
      cscPath,
      execFileSyncFn: (_exe, args) => {
        const outArg = args.find((a) => a.startsWith('/out:'));
        fs.writeFileSync(outArg.slice(5), 'MZ-FAKE', 'utf8');
      },
    });
    assert.equal(instBuild.ok, true);
    assert.equal(fs.existsSync(path.join(installerDir, winBootstrap.PLUGIN_MANAGED_WATCHER_MARKER)), false);
    assert.equal(fs.existsSync(path.join(installerDir, 'manifest.json')), false);

    // 4) Wake out-of-job via explorer.exe & poll .watch.pid
    const spawnedCalls = [];
    const wakeRes = await winBootstrap.wakeWindowsWatcherOutOfJobAsync({
      platform: 'win32',
      watcherDir,
      explorerPath: 'C:\\Windows\\explorer.exe',
      waitAliveMs: 600,
      pollMs: 15,
      killFn: () => true,
      inspectFn: () => ({ pid: 9202, imageName: 'obsidian-prism-watcher.exe', commandLine: '' }),
      spawnFn: (exe, args, opts) => {
        spawnedCalls.push({ exe, args, opts });
        setTimeout(() => { fs.writeFileSync(pidFile, '9202\n', 'utf8'); }, 25);
        return { pid: 1001, unref() {}, on() {} };
      },
    });
    assert.equal(wakeRes.ok, true);
    assert.equal(wakeRes.alive, true);
    assert.equal(wakeRes.woken, true);
    assert.equal(wakeRes.pid, 9202);
    assert.equal(spawnedCalls.length, 1);
    assert.equal(spawnedCalls[0].exe, 'C:\\Windows\\explorer.exe');
    assert.deepEqual(spawnedCalls[0].args, [buildRes.watcherExe]);
    assert.equal(spawnedCalls[0].opts.detached, true);
    assert.equal(spawnedCalls[0].opts.windowsHide, false);

    // 5) uninstallPlugin removes plugin-managed Watcher, preserves installer-managed Watcher
    const fakePluginTarget = path.join(tmp, 'uninstall-plugin-target');
    fs.mkdirSync(fakePluginTarget, { recursive: true });
    await uninstallPlugin({
      targetDir: fakePluginTarget,
      noCdp: true,
      syncShortcuts: false,
      platformOverride: 'win32',
      removeWatcher: true,
      watcherDir,
      _winWatcherOpts: {
        platform: 'win32',
        killFn: () => { throw Object.assign(new Error('ESRCH'), { code: 'ESRCH' }); },
        inspectFn: () => null,
      },
    });
    assert.equal(fs.existsSync(buildRes.watcherExe), false);
    assert.equal(fs.existsSync(path.join(watcherDir, 'manifest.json')), false);
    assert.equal(fs.existsSync(path.join(watcherDir, winBootstrap.PLUGIN_MANAGED_WATCHER_MARKER)), false);

    await uninstallPlugin({
      targetDir: fakePluginTarget,
      noCdp: true,
      syncShortcuts: false,
      platformOverride: 'win32',
      removeWatcher: true,
      watcherDir: installerDir,
    });
    assert.equal(fs.existsSync(instBuild.watcherExe), true, 'Installer-managed Watcher must not be deleted by plugin uninstall');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('spawnExplorerOutOfJobArchiveTaskAsync claims task via explorer.exe .cmd handoff and cleans up on claim or timeout', async () => {
  const arch = await import(pathToFileURL(path.join(ROOT, 'sidecars', 'daemon', 'conversation-archive.mjs')).href);
  const tmp = makeTmpDir('efra-explorer-cmd-');
  try {
    const convDir = path.join(tmp, 'conversations');
    const archiveDir = path.join(tmp, 'archive');
    fs.mkdirSync(convDir, { recursive: true });
    fs.mkdirSync(archiveDir, { recursive: true });

    let launchedCmd = '';
    const okRes = await winBootstrap.spawnExplorerOutOfJobArchiveTaskAsync(
      arch,
      { action: 'archive-and-restart', convDir, archiveDir, gracefulQuit: true, relaunch: true },
      {
        scriptPath: path.join(ROOT, 'sidecars', 'daemon', 'conversation-archive.mjs'),
        explorerPath: 'C:\\Windows\\explorer.exe',
        waitClaimMs: 500,
        pollMs: 15,
        spawnFn: (_exe, args) => {
          launchedCmd = args[0];
          const cmdBody = fs.readFileSync(launchedCmd, 'utf8');
          const m = /"--run-task=([^"]+)"/.exec(cmdBody);
          assert.ok(m && m[1], '.cmd must invoke --run-task=<taskFile>');
          setTimeout(() => { try { fs.unlinkSync(m[1]); } catch {} }, 25);
          return { pid: 2222, unref() {}, on() {} };
        },
      }
    );
    assert.equal(okRes.spawned, true);
    assert.equal(okRes.method, 'explorer-cmd-handoff');
    assert.equal(fs.existsSync(launchedCmd), false, '.cmd must be cleaned up after claim');

    // Timeout cleans up both .cmd and .archive-task-*.json
    let timedOutCmd = '';
    let timedOutTask = '';
    const timeoutRes = await winBootstrap.spawnExplorerOutOfJobArchiveTaskAsync(
      arch,
      { action: 'archive-and-restart', convDir, archiveDir, gracefulQuit: true, relaunch: true },
      {
        scriptPath: path.join(ROOT, 'sidecars', 'daemon', 'conversation-archive.mjs'),
        explorerPath: 'C:\\Windows\\explorer.exe',
        waitClaimMs: 80,
        pollMs: 20,
        spawnFn: (_exe, args) => {
          timedOutCmd = args[0];
          const m = /"--run-task=([^"]+)"/.exec(fs.readFileSync(timedOutCmd, 'utf8'));
          if (m) timedOutTask = m[1];
          return { pid: 2223, unref() {}, on() {} };
        },
      }
    );
    assert.equal(timeoutRes.spawned, false);
    assert.equal(timeoutRes.reason, 'explorer-handoff-timeout');
    assert.equal(fs.existsSync(timedOutCmd), false);
    assert.equal(fs.existsSync(timedOutTask), false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('Coordinators handle Win32 Job Object pre-installed wake, auto-compile, explorer-cmd-handoff, total fallback, bootstrap-watcher, storage-auto-exit, and exit flush', async () => {
  const arch = await import(pathToFileURL(path.join(ROOT, 'sidecars', 'daemon', 'conversation-archive.mjs')).href);
  const { handleStorageAction } = await import(pathToFileURL(path.join(ROOT, 'src', 'daemon', 'storage-guard-actions.mjs')).href);
  const { handleRestoreArchiveAction } = await import(pathToFileURL(path.join(ROOT, 'src', 'daemon', 'storage-guard-coordinator.mjs')).href);
  const { executeRepoAction } = await import(pathToFileURL(path.join(ROOT, 'src', 'daemon', 'repo-update-coordinator.mjs')).href);
  const { UpdateStorageSubsystem } = await import(pathToFileURL(path.join(ROOT, 'src', 'daemon', 'update-storage-subsystem.mjs')).href);

  const tmp = makeTmpDir('efra-coord-handoff-');
  try {
    const convDir = path.join(tmp, 'conversations');
    const archiveDir = path.join(tmp, 'archive');
    const batchDir = path.join(archiveDir, 'batch-2026-12-01T00-00-00-11112222');
    const emptyDir = path.join(tmp, 'empty');
    fs.mkdirSync(convDir, { recursive: true });
    fs.mkdirSync(batchDir, { recursive: true });
    fs.mkdirSync(emptyDir, { recursive: true });
    fs.writeFileSync(
      path.join(batchDir, 'manifest.json'),
      JSON.stringify({ schema: 1, batchName: 'batch-2026-12-01T00-00-00-11112222', moved: [] }),
      'utf8'
    );

    const upd = createFakeUpd(ROOT, tmp);
    upd.handleStorageAction = (act, ov, raw) => handleStorageAction(upd, act, ov, raw);
    upd.handleRestoreArchiveAction = (raw, ov) => handleRestoreArchiveAction(upd, raw, ov);

    // A) Pre-installed Watcher auto-woken via explorer.exe -> watcher-handoff
    const wDirA = path.join(tmp, 'watcher-a');
    fs.mkdirSync(wDirA, { recursive: true });
    fs.writeFileSync(path.join(wDirA, 'obsidian-prism-watcher.exe'), 'MZ-PREINSTALLED', 'utf8');
    const resA = await handleStorageAction(
      upd,
      'archive-and-restart',
      {
        convDir, archiveDir, forceBusy: true, skipUsageSnapshot: true, lsMemoryMb: 0,
        platform: 'win32', inHostJobObject: true,
        detectHost: async () => ({ pid: 5001, exePath: 'C:\\Antigravity\\Antigravity.exe' }),
        winBootstrap: {
          watcherDir: wDirA,
          waitAliveMs: 400,
          pollMs: 15,
          killFn: () => true,
          inspectFn: () => ({ pid: 9301, imageName: 'obsidian-prism-watcher.exe', commandLine: '' }),
          spawnFn: () => {
            setTimeout(() => { fs.writeFileSync(path.join(wDirA, '.watch.pid'), '9301\n', 'utf8'); }, 20);
            return { pid: 111, unref() {}, on() {} };
          },
        },
      },
      { confirm: true, lang: 'en' }
    );
    assert.equal(resA.ok, true);
    assert.equal(resA.method, 'watcher-handoff');
    arch.clearPendingArchiveTask(archiveDir);
    arch.clearActiveArchiveTask(archiveDir);

    // B) Missing Watcher auto-compiled & woken -> watcher-handoff
    const wDirB = path.join(tmp, 'watcher-b');
    const cscB = path.join(tmp, 'csc-b.exe');
    fs.writeFileSync(cscB, 'csc', 'utf8');
    const resB = await handleStorageAction(
      upd,
      'archive-and-restart',
      {
        convDir, archiveDir, forceBusy: true, skipUsageSnapshot: true, lsMemoryMb: 0,
        platform: 'win32', inHostJobObject: true,
        detectHost: async () => ({ pid: 5002, exePath: 'C:\\Antigravity\\Antigravity.exe' }),
        winBootstrap: {
          watcherDir: wDirB,
          sourceRoot: ROOT,
          cscPath: cscB,
          waitAliveMs: 400,
          pollMs: 15,
          killFn: () => true,
          inspectFn: () => ({ pid: 9302, imageName: 'obsidian-prism-watcher.exe', commandLine: '' }),
          execFileSyncFn: (_exe, args) => {
            const outArg = args.find((a) => a.startsWith('/out:'));
            fs.writeFileSync(outArg.slice(5), 'MZ-COMPILED', 'utf8');
          },
          spawnFn: () => {
            setTimeout(() => { fs.writeFileSync(path.join(wDirB, '.watch.pid'), '9302\n', 'utf8'); }, 20);
            return { pid: 112, unref() {}, on() {} };
          },
        },
      },
      { confirm: true, lang: 'en' }
    );
    assert.equal(resB.ok, true);
    assert.equal(resB.method, 'watcher-handoff');
    assert.ok(fs.existsSync(path.join(wDirB, 'obsidian-prism-watcher.exe')));
    arch.clearPendingArchiveTask(archiveDir);
    arch.clearActiveArchiveTask(archiveDir);

    // C) Pure-Marketplace fallback (no Watcher binary / C# sources) -> explorer-cmd-handoff (archive & restore)
    const wDirC = path.join(tmp, 'watcher-c-missing');
    const makeExplorerClaimOpts = () => ({
      convDir, archiveDir, forceBusy: true, skipUsageSnapshot: true, lsMemoryMb: 0,
      platform: 'win32', inHostJobObject: true, allowWatcherCompile: false,
      detectHost: async () => ({ pid: 5003, exePath: 'C:\\Antigravity\\Antigravity.exe' }),
      winBootstrap: {
        watcherDir: wDirC,
        pluginDir: emptyDir,
        sourceRoot: emptyDir,
        waitClaimMs: 400,
        pollMs: 15,
        spawnFn: (_exe, args) => {
          const target = args[0];
          if (target.endsWith('.cmd')) {
            const m = /"--run-task=([^"]+)"/.exec(fs.readFileSync(target, 'utf8'));
            if (m) setTimeout(() => { try { fs.unlinkSync(m[1]); } catch {} }, 20);
          }
          return { pid: 113, unref() {}, on() {} };
        },
      },
    });
    const resCArch = await handleStorageAction(upd, 'archive-and-restart', makeExplorerClaimOpts(), { confirm: true, lang: 'en' });
    assert.equal(resCArch.ok, true);
    assert.equal(resCArch.method, 'explorer-cmd-handoff');

    const resCRest = await handleRestoreArchiveAction(upd, { confirm: true, batchName: 'latest', lang: 'en' }, makeExplorerClaimOpts());
    assert.equal(resCRest.ok, true);
    assert.equal(resCRest.method, 'explorer-cmd-handoff');

    // D) Total fallback -> WATCHER_REQUIRED_WIN32_SIDECAR with helperScriptPath & clipPath
    const resD = await handleStorageAction(
      upd,
      'archive-and-restart',
      {
        convDir, archiveDir, forceBusy: true, skipUsageSnapshot: true, lsMemoryMb: 0,
        platform: 'win32', inHostJobObject: true, allowWatcherCompile: false, allowExplorerHandoff: false,
        detectHost: async () => ({ pid: 5004, exePath: 'C:\\Antigravity\\Antigravity.exe' }),
        winBootstrap: { watcherDir: wDirC, pluginDir: emptyDir, sourceRoot: emptyDir, cscPath: null, existsSync: () => false },
      },
      { confirm: true, lang: 'zh-CN' }
    );
    assert.equal(resD.ok, false);
    assert.equal(resD.code, 'WATCHER_REQUIRED_WIN32_SIDECAR');
    assert.equal(resD.watcherRequired, true);
    assert.equal(resD.canBootstrapWatcher, false);
    assert.ok(resD.helperScriptPath && fs.existsSync(resD.helperScriptPath));
    assert.equal(resD.clipPath, resD.helperScriptPath);
    assert.equal(resD.error, storageMsgs.getStorageMessage('watcherRequiredWin32Sidecar', 'zh-CN'));

    // E) executeRepoAction('bootstrap-watcher') requires confirm:true & wakes watcher
    const unconfirmedBoot = await executeRepoAction(upd, { action: 'bootstrap-watcher', lang: 'en' });
    assert.equal(unconfirmedBoot.ok, false);
    assert.equal(unconfirmedBoot.error, 'confirm_required');
    const wDirE = path.join(tmp, 'watcher-e');
    const bootRes = await executeRepoAction(upd, {
      action: 'bootstrap-watcher',
      confirm: true,
      lang: 'en',
      _testOverrides: {
        winBootstrap: {
          watcherDir: wDirE,
          sourceRoot: ROOT,
          cscPath: cscB,
          waitAliveMs: 400,
          pollMs: 15,
          killFn: () => true,
          inspectFn: () => ({ pid: 9305, imageName: 'obsidian-prism-watcher.exe', commandLine: '' }),
          execFileSyncFn: (_exe, args) => {
            fs.writeFileSync(args.find((a) => a.startsWith('/out:')).slice(5), 'MZ-BOOT', 'utf8');
          },
          spawnFn: () => {
            setTimeout(() => { fs.writeFileSync(path.join(wDirE, '.watch.pid'), '9305\n', 'utf8'); }, 20);
            return { pid: 114, unref() {}, on() {} };
          },
        },
      },
    });
    assert.equal(bootRes.ok, true);
    assert.equal(bootRes.action, 'bootstrap-watcher');
    assert.equal(bootRes.alive, true);
    assert.equal(bootRes.built, true);
    assert.equal(bootRes.woken, true);

    let autoExitWoke = false;
    const wDirAuto = path.join(tmp, 'watcher-auto');
    fs.mkdirSync(wDirAuto, { recursive: true });
    fs.writeFileSync(path.join(wDirAuto, 'obsidian-prism-watcher.exe'), 'MZ-AUTO', 'utf8');
    const autoExitRes = await executeRepoAction(upd, {
      action: 'storage-auto-exit',
      autoArchiveOnExit: true,
      _testOverrides: {
        platform: 'win32',
        inHostJobObject: true,
        winBootstrap: {
          watcherDir: wDirAuto,
          waitAliveMs: 200,
          pollMs: 15,
          spawnFn: () => { autoExitWoke = true; return { pid: 115, unref() {}, on() {} }; },
        },
      },
    });
    assert.equal(autoExitRes.ok, true);
    assert.equal(autoExitRes.autoArchiveOnExit, true);
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(autoExitWoke, true, 'Enabling autoArchiveOnExit in Win32 Job Object must wake out-of-job Watcher');

    // F) triggerDetachedExitArchiveSync inside Win32 Job Object flushes catalog index and skips doomed child spawn
    const subsys = new UpdateStorageSubsystem({ rootDir: ROOT, getCdp: () => ({ readConfig: () => ({ autoArchiveOnExit: true }) }) });
    subsys._sawLiveHost = true;
    subsys.telemetry = {
      getWarmReaderSummaries: () => ({ '11111111-1111-4111-8111-111111111111': { stepCount: 1, title: 'Main' } }),
      getDiscoveredSubagents: () => new Map(),
      getStoreSessions: () => new Map(),
    };
    const archiveDirFlush = path.join(tmp, 'archive-flush');
    fs.mkdirSync(archiveDirFlush, { recursive: true });
    let flushSpy = false;
    const fakeArchFlush = {
      ...arch,
      spawnDetachedArchiveTask: () => { flushSpy = true; return { spawned: true }; },
    };
    const exitRan = subsys.triggerDetachedExitArchiveSync(fakeArchFlush, false, {
      convDir,
      archiveDir: archiveDirFlush,
      autoArchiveOnExit: true,
      platform: 'win32',
      inHostJobObject: true,
    });
    assert.equal(exitRan, false);
    assert.equal(flushSpy, false, 'Must skip doomed in-job detached spawn when inside Win32 Job Object');
    assert.equal(fs.existsSync(path.join(archiveDirFlush, '.last-catalog-index.json')), true, 'Must still flush .last-catalog-index.json before host exits');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('storage-guard-ui renders bootstrap-watcher & copy-offline-helper recovery buttons with 0 innerHTML', async () => {
  const { buildStorageGuardBannerExpression, STORAGE_GUARD_ROOT_ID } = await import(
    pathToFileURL(path.join(ROOT, 'sidecars', 'daemon', 'storage-guard-ui.mjs')).href
  );
  const { doc } = createSettingsMiniDom();
  const repoCalls = [];
  const copiedValues = [];
  const expr = buildStorageGuardBannerExpression({
    autoArchiveOnExit: false,
    copy: {
      title: 'Memory & Conversation DB Guard',
      summary: 'DB 1.71 GB',
      archiveRestartBtn: 'Archive & Restart',
      confirmBtn: 'Confirm & Restart',
      bootstrapWatcherBtn: 'Install Watcher & Restart',
      copyHelperBtn: 'Copy Offline Helper Path',
      helperCopiedTpl: 'Copied: {path}',
      scheduledMsg: 'Scheduled!',
    },
  });

  const sandbox = {
    document: doc,
    window: {
      __agPrismRepoBridge: async (payload) => {
        repoCalls.push(payload);
        if (payload.action === 'archive-and-restart' && !repoCalls.some((c) => c.action === 'bootstrap-watcher')) {
          return {
            ok: false,
            code: 'WATCHER_REQUIRED_WIN32_SIDECAR',
            watcherRequired: true,
            canBootstrapWatcher: true,
            helperScriptPath: 'C:\\Users\\test\\archive-subagents.cmd',
            error: 'Watcher required',
          };
        }
        if (payload.action === 'bootstrap-watcher') {
          return { ok: true, alive: true, built: true, woken: true };
        }
        return { ok: true, method: 'watcher-handoff' };
      },
    },
    navigator: {
      clipboard: {
        writeText: async (txt) => {
          copiedValues.push(txt);
        },
      },
    },
    Promise,
  };
  sandbox.window.window = sandbox.window;
  const res = vm.runInNewContext(expr, sandbox);
  assert.equal(res.mounted, true);

  const root = doc.getElementById(STORAGE_GUARD_ROOT_ID);
  assert.ok(root);
  root.querySelector('[data-ag-sg-action="open-confirm"]').click();
  root.querySelector('[data-ag-sg-action="confirm-archive-restart"]').click();
  await new Promise((r) => setTimeout(r, 20));

  const recBox = root.querySelector('[data-ag-sg-recovery="1"]');
  assert.equal(recBox.hidden, false);
  const bootBtn = root.querySelector('[data-ag-sg-action="bootstrap-watcher"]');
  const copyBtn = root.querySelector('[data-ag-sg-action="copy-offline-helper"]');
  assert.ok(bootBtn, 'bootstrap-watcher recovery button must mount');
  assert.ok(copyBtn, 'copy-offline-helper recovery button must mount');

  copyBtn.click();
  await new Promise((r) => setTimeout(r, 20));
  assert.deepEqual(copiedValues, ['C:\\Users\\test\\archive-subagents.cmd']);

  bootBtn.click();
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(
    repoCalls.map((c) => c.action),
    ['archive-and-restart', 'bootstrap-watcher', 'archive-and-restart']
  );
  assert.equal(recBox.hidden, true, 'Successful retry must clear & hide recovery buttons');
});
