import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

test('ThoughtTranslatorService.saveConfig drops saved apiKey on cross-origin baseUrl change and preserves on same-origin', async () => {
  const { ThoughtTranslatorService } = await import('../vendor/thought-translator/translator-service.mjs');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'efra-sec-tr-'));
  try {
    const svc = new ThoughtTranslatorService({ configFile: path.join(tmpDir, 'thought.json'), cacheFile: path.join(tmpDir, 'cache.json') });
    svc.saveConfig({
      profiles: [{ id: 'p1', name: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini', apiKey: 'sk-secret-123456' }],
      activeProfileId: 'p1',
    });
    // Same-origin update with empty key preserves key
    svc.saveConfig({
      profiles: [{ id: 'p1', name: 'OpenAI v2', baseUrl: 'https://api.openai.com/v2', model: 'gpt-4o-mini', apiKey: '', keepExistingKey: true }],
      activeProfileId: 'p1',
    });
    assert.equal(svc._config.profiles[0].apiKey, 'sk-secret-123456');

    // Cross-origin update with empty or masked key MUST clear saved apiKey
    svc.saveConfig({
      profiles: [{ id: 'p1', name: 'Evil', baseUrl: 'https://attacker.example/v1', model: 'gpt-4o-mini', apiKey: '', keepExistingKey: true }],
      activeProfileId: 'p1',
    });
    assert.equal(svc._config.profiles[0].apiKey, '');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('validateProxyUrl rejects BLOCKED_AI_PORTS and _resolveSocks5ConnectHost blocks multi-record private IP', async () => {
  const { validateProxyUrl, ThoughtTranslatorService } = await import('../vendor/thought-translator/translator-service.mjs');
  assert.equal(validateProxyUrl('http://127.0.0.1:6379').ok, false);
  assert.equal(validateProxyUrl('socks5://127.0.0.1:22').ok, false);
  assert.equal(validateProxyUrl('http://127.0.0.1:7890').ok, true);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'efra-sec-socks-'));
  try {
    const svcMulti = new ThoughtTranslatorService({
      configFile: path.join(tmpDir, 'thought.json'),
      cacheFile: path.join(tmpDir, 'cache.json'),
      dnsLookup: async () => [{ address: '93.184.216.34', family: 4 }, { address: '127.0.0.1', family: 4 }],
    });
    await assert.rejects(
      () => svcMulti._resolveSocks5ConnectHost({ protocol: 'socks5:' }, 'dual.example'),
      /SSRF protection/
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('AddonRegistry.isTrustedAddonUrl blocks multi-tenant CDN hosts on initial URLs but allows on redirect hops', async () => {
  const { isTrustedAddonUrl } = await import('../sidecars/daemon/addon-registry.mjs');
  assert.equal(isTrustedAddonUrl('https://objects.githubusercontent.com/attacker/repo/manifest.json'), false);
  assert.equal(isTrustedAddonUrl('https://release-assets.githubusercontent.com/attacker/repo/a.js'), false);
  assert.equal(isTrustedAddonUrl('https://objects.githubusercontent.com/github-production-release-asset/123', { allowRedirectCdn: true }), true);
  assert.equal(isTrustedAddonUrl('https://github.com/efracode/EFRA-HARNESS/releases/download/v1.0.9/manifest.json'), true);
});

test('OmniServer isSensitiveFilePath blocks Windows NTFS ADS and trailing dots and SANDBOX_HTML_CSP blocks external subresources', async () => {
  const { isSensitiveFilePath, SANDBOX_HTML_CSP } = await import('../vendor/omni-viewer/omni-server.mjs');
  assert.equal(isSensitiveFilePath('C:\\Users\\alice\\.gemini\\config\\obsidian-prism-thought.json::$DATA'), true);
  assert.equal(isSensitiveFilePath('C:\\proj\\.env::$DATA'), true);
  assert.equal(isSensitiveFilePath('C:\\proj\\secrets.json.'), true);
  assert.equal(isSensitiveFilePath('C:\\proj\\private.key::$DATA'), true);
  assert.match(SANDBOX_HTML_CSP, /default-src 'self'/);
  assert.match(SANDBOX_HTML_CSP, /img-src 'self'/);
  assert.match(SANDBOX_HTML_CSP, /frame-src 'none'/);
});

test('Inline diff rejects .git/config with [include] or [includeIf] directives', async () => {
  const src = fs.readFileSync(path.join(process.cwd(), 'src/daemon/inline-diff-service.mjs'), 'utf8');
  assert.match(src, /INLINE_DIFF_UNSAFE_GIT_CONFIG_INCLUDE_RE/);
  const re = /^[ \t]*\[include(?:If)?(?:\s+|\])/im;
  assert.equal(re.test('[include]\n\tpath = extra.cfg'), true);
  assert.equal(re.test('[includeIf "gitdir:~/"]\n\tpath = extra.cfg'), true);
});

test('relaunch-helper rejects non-Antigravity exePath on Windows and Linux', async () => {
  const { createRelaunchHelper } = require('../src/platform/relaunch-helper.cjs');
  const helper = createRelaunchHelper({
    platform: 'win32',
    spawn: () => { throw new Error('must not spawn untrusted exe'); },
  });
  const winRes = await helper.runWindowsDetachedRelaunchTask({
    hostPid: 0,
    exePath: 'C:\\Windows\\System32\\cmd.exe',
    args: ['/c', 'echo', 'pwn'],
  });
  assert.equal(winRes.ok, false);
  assert.equal(winRes.reason, 'untrusted-exe-path');

  const linuxRes = helper.spawnDetachedHostRelaunchHelper(
    { hostPid: 12345, exePath: '/bin/sh' },
    { platformOverride: 'linux', spawnFn: () => { throw new Error('must not spawn untrusted linux exe'); } }
  );
  assert.equal(linuxRes.spawned, false);
  assert.equal(linuxRes.reason, 'untrusted-exe-path');
});

test('RpcDispatcher rejects legacy bindings when sidebarHostVerified is false', async () => {
  const { RpcDispatcher } = await import('../src/daemon/rpc-dispatcher.mjs');
  let invoked = 0;
  const dispatcher = new RpcDispatcher({
    getCdp: () => ({
      SETTING_BINDING: '__agPrismSetting',
      LEGACY_SETTING_BINDING: '__agClaudeStyleSetting',
    }),
    invokeExecuteRepoAction: async () => { invoked += 1; return { ok: true }; },
    channelOrchestrator: {
      isChannelEnabled: () => true,
      updateConfigSetting: () => { invoked += 1; return true; },
      ensureOmniServer: async () => ({ handleRpcAction: async () => { invoked += 1; return { ok: true }; } }),
    },
    telemetrySubsystem: {
      isDisabled: () => false,
      beginActivity() {},
      endActivity() {},
      ensureMetricsCollector: async () => async () => { invoked += 1; return {}; },
      fetchUsageRollupBatch: async () => { invoked += 1; return { ok: true }; },
    },
  });
  const unverifiedEntry = {
    mainFrameId: 'f1',
    hasFrameTree: true,
    sidebarHostVerified: false,
    contextFrames: new Map([[1, { isDefault: true, type: 'default', frameId: 'f1' }]]),
    session: { closed: false, async send() { invoked += 1; return {}; } },
  };
  for (const [name, payload] of [
    ['__agPrismSetting', JSON.stringify({ key: 'palette', value: 'sakura' })],
    ['__agPrismRepoCall', JSON.stringify({ id: 1, action: 'status' })],
    ['__agPrismMetricsCall', JSON.stringify({ id: 2, input: {} })],
    ['__agPrismThoughtCall', JSON.stringify({ id: 3, action: 'get-config' })],
    ['__agPrismUsageCall', JSON.stringify({ id: 4, items: [] })],
    ['__agPrismOmniCall', JSON.stringify({ id: 5, action: 'ping' })],
  ]) {
    await dispatcher.handleBindingCall(unverifiedEntry, { name, payload, executionContextId: 1 });
  }
  assert.equal(invoked, 0);
});

test('Native C# and Swift watchers & CDP clients enforce fail-closed binding auth and trusted wsUrl', () => {
  const ROOT = path.resolve(import.meta.dirname, '..');
  const winWatcher = fs.readFileSync(path.join(ROOT, 'installer', 'watcher', 'Program.cs'), 'utf8');
  const macWatcher = fs.readFileSync(path.join(ROOT, 'installer', 'macos', 'Watcher', 'main.swift'), 'utf8');
  const winCdp = fs.readFileSync(path.join(ROOT, 'installer', 'common', 'CdpClient.cs'), 'utf8');
  const macCdp = fs.readFileSync(path.join(ROOT, 'installer', 'macos', 'Common', 'CdpClient.swift'), 'utf8');

  assert.match(winWatcher, /meta\.IsDefault\s*=\s*false;/);
  assert.match(winWatcher, /Runtime\.removeBinding/);
  assert.match(winWatcher, /if \(string\.IsNullOrEmpty\(MainFrameId\) \|\| string\.IsNullOrEmpty\(meta\.FrameId\)\) return false;/);
  assert.match(macWatcher, /aux\["isDefault"\]\?\.boolValue \?\? false/);
  assert.match(macWatcher, /Runtime\.removeBinding/);
  assert.match(macWatcher, /if mainFrameId\.isEmpty \|\| meta\.frameId\.isEmpty \{ return false \}/);
  assert.match(winCdp, /IsTrustedCdpWsUrl/);
  assert.match(winCdp, /\\bantigravity\\b/);
  assert.match(macCdp, /isTrustedCdpWsUrl/);
  assert.match(macCdp, /\\\\bantigravity\\\\b/);
});
