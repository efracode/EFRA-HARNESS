import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..', '..');

// Phase 1 root-file allowlist ratchet (see RFC #69):
// Metadata files + existing runtime modules awaiting Phase 2 src/ migration.
// Adding new ad-hoc files to the repository root fails this gate.
const ALLOWED_ROOT_FILES = new Set([
  // Repository & package metadata
  '.gitattributes',
  '.gitignore',
  'AGENTS.md',
  'CHANGELOG.md',
  'CITATION.cff',
  'LICENSE',
  'NOTICE',
  'README.md',
  'README.en.md',
  'THIRD_PARTY_NOTICES.md',
  'config.example.json',
  'package.json',
  'plugin.json',
  // Legacy runtime modules pending Phase 2 src/ consolidation
  'animated-icons.js',
  'cdp.js',
  'context-menu-btw.js',
  'conv-aura.js',
  'crystal-prism-core.js',
  'dual-mascot-rig.js',
  'home-ripple-host.js',
  'home-studio-panel.js',
  'host-workbench-enhancer.js',
  'i18n-core.js',
  'i18n-locales.js',
  'inject.js',
  'model-glyph-crystal.js',
  'motion-engine.js',
  'prism-rim-canvas.js',
  'pulse-vial-bridge.js',
  'remove.js',
  'ripple-core.js',
  'settings-panel.js',
  'smooth-caret.js',
  'stream-choreography.js',
  'style.css',
  'ui-runtime.js',
  'usage-core.js',
  'vial-core.js',
]);

// Existing legacy version-stamped test files grandfathered until Phase 3 consolidation.
// New tests MUST be named by domain (or appended to existing domain tests), never v10x-* / issueXX-*.
const LEGACY_VERSIONED_TESTS = new Set([
  'v107-beta2-thought-proxy.test.mjs',
  'v107-beta2-ui.test.mjs',
  'v107-beta3-compact-ctx.test.mjs',
  'v107-beta3-installer-hardening.test.mjs',
  'v107-beta3-qa-spinner.test.mjs',
  'v107-beta3-slider-slash.test.mjs',
  'v107-beta3-update-resilience.test.mjs',
  'v107-beta3-wallpaper.test.mjs',
  'v107-beta4-features.test.mjs',
  'v107-bundle-cache.test.mjs',
  'v107-channel5-thought.test.mjs',
  'v107-channel6-inline-diff.test.mjs',
  'v107-clawd-physics.test.mjs',
  'v107-context-menu-btw.test.mjs',
  'v107-notranslate-deadcode.test.mjs',
  'v107-redteam-regressions.test.mjs',
  'v107-select-dark-contrast.test.mjs',
  'v107-settings-and-fullscreen.test.mjs',
  'v107-settings-modules-fps.test.mjs',
  'v107-sidebar-resize-perf.test.mjs',
  'v107-vram-reclaim.test.mjs',
  'v107-wave3-canvas-i18n-perf.test.mjs',
  'v107-wave3-daemon-perf.test.mjs',
  'v107-wave3-ui-perf.test.mjs',
  'v108-conv-ripple.test.mjs',
  'v108-i18n-and-host-off.test.mjs',
  'v108-issue57-58.test.mjs',
  'v108-linux-support.test.mjs',
  'v108-ls-memory-guard.test.mjs',
  'v108-periodic-lock-and-cssom.test.mjs',
  'v108-split-view-multipane.test.mjs',
  'v234-compat.test.mjs',
  'v235-effort-and-locked-selectors.test.mjs',
  'v235-sidecar-theme-sync.test.mjs',
]);

function listTrackedRootFiles() {
  try {
    const out = execFileSync('git', ['ls-files', '--', ':!*/*'], {
      cwd: ROOT,
      encoding: 'utf8',
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return out
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.includes('/'));
  } catch {
    const ignored = new Set(['config.json', '.bundle-cache.json', '.DS_Store', 'package-lock.json']);
    return fs
      .readdirSync(ROOT, { withFileTypes: true })
      .filter((d) => d.isFile() && !ignored.has(d.name))
      .map((d) => d.name);
  }
}

const ADR_FILES = [
  'docs/adr/README.md',
  'docs/adr/ADR-001-zero-runtime-deps.md',
  'docs/adr/ADR-002-host-safety-and-cdp-allowlist.md',
  'docs/adr/ADR-003-anti-av-and-two-step-signing.md',
  'docs/adr/ADR-004-ch1-budget-and-single-channel-registry.md',
  'docs/adr/ADR-005-explicit-fsm-and-composition.md',
  'docs/adr/ADR-006-zero-innerhtml-and-cssom-hygiene.md',
];

test('Phase 1 directory hygiene: community docs live in .github/, multilingual docs in docs/, Windows bat scripts in scripts/win/, and root stays within allowlist', () => {
  // 1) Relocated & governance files exist at their canonical destinations
  for (const rel of [
    'AGENTS.md',
    '.github/ARCHITECTURE.md',
    '.github/CONTRIBUTING.md',
    '.github/CODE_OF_CONDUCT.md',
    '.github/SECURITY.md',
    'README.en.md',
    'docs/CONTRIBUTORS.md',
    ...ADR_FILES,
    'scripts/win/inject.bat',
    'scripts/win/watch.bat',
    'scripts/win/remove.bat',
    'scripts/run-tests.mjs',
    'scripts/bump-version.mjs',
    'test/helpers/mini-dom.mjs',
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Expected relocated/new file to exist: ${rel}`);
  }

  // 1b) CONTRIBUTING.md links prominently to ARCHITECTURE.md near the top; bidirectional links between AGENTS/ARCHITECTURE/ADR
  const contribTop = fs.readFileSync(path.join(ROOT, '.github/CONTRIBUTING.md'), 'utf8').split(/\r?\n/).slice(0, 12).join('\n');
  assert.ok(
    /ARCHITECTURE\.md/.test(contribTop),
    '.github/CONTRIBUTING.md must link to .github/ARCHITECTURE.md near the top of the document'
  );
  const archTop = fs.readFileSync(path.join(ROOT, '.github/ARCHITECTURE.md'), 'utf8').split(/\r?\n/).slice(0, 12).join('\n');
  assert.ok(/AGENTS\.md/.test(archTop), '.github/ARCHITECTURE.md must link to ../AGENTS.md near the top');
  assert.ok(/docs\/adr\/README\.md/.test(archTop), '.github/ARCHITECTURE.md must link to ../docs/adr/README.md near the top');
  const agentsText = fs.readFileSync(path.join(ROOT, 'AGENTS.md'), 'utf8');
  assert.ok(/\.github\/ARCHITECTURE\.md/.test(agentsText), 'AGENTS.md must link to .github/ARCHITECTURE.md');
  assert.ok(/docs\/adr\/README\.md/.test(agentsText), 'AGENTS.md must link to docs/adr/README.md');
  for (const rel of ['AGENTS.md', ...ADR_FILES]) {
    const txt = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal(/八方旅人|octopath/i.test(txt), false, `Forbidden terminology detected in governance doc: ${rel}`);
  }

  // 2) Relocated files must not remain duplicated at repository root
  for (const oldRoot of [
    'CONTRIBUTING.md',
    'CODE_OF_CONDUCT.md',
    'SECURITY.md',
    'CONTRIBUTORS.md',
    'inject.bat',
    'watch.bat',
    'remove.bat',
  ]) {
    assert.equal(fs.existsSync(path.join(ROOT, oldRoot)), false, `Relocated file must not remain at root: ${oldRoot}`);
  }

  // 3) Root file allowlist ratchet (prevents new ad-hoc files from accumulating at root)
  const trackedRoot = listTrackedRootFiles();
  const unexpected = trackedRoot.filter((f) => !ALLOWED_ROOT_FILES.has(f));
  assert.deepEqual(
    unexpected,
    [],
    `Unexpected root file(s) outside allowlist (place docs in docs/, governance in .github/, scripts in scripts/): ${unexpected.join(', ')}`
  );

  // 4) Windows helper .bat scripts resolve repo root two levels up from scripts/win/
  const injectBat = fs.readFileSync(path.join(ROOT, 'scripts', 'win', 'inject.bat'), 'utf8');
  const watchBat = fs.readFileSync(path.join(ROOT, 'scripts', 'win', 'watch.bat'), 'utf8');
  const removeBat = fs.readFileSync(path.join(ROOT, 'scripts', 'win', 'remove.bat'), 'utf8');
  assert.ok(injectBat.includes('..\\..\\inject.js'), 'scripts/win/inject.bat must resolve ../../inject.js');
  assert.ok(watchBat.includes('..\\..\\inject.js'), 'scripts/win/watch.bat must resolve ../../inject.js');
  assert.ok(removeBat.includes('..\\..\\remove.js'), 'scripts/win/remove.bat must resolve ../../remove.js');
});

test('Phase 1 documentation relative links and image assets resolve to real files on disk', () => {
  const docsToCheck = [
    'AGENTS.md',
    'README.md',
    'README.en.md',
    'docs/CONTRIBUTORS.md',
    ...ADR_FILES,
    'CHANGELOG.md',
    '.github/ARCHITECTURE.md',
    '.github/CONTRIBUTING.md',
  ];
  for (const relDoc of docsToCheck) {
    const absDoc = path.join(ROOT, relDoc);
    const rawContent = fs.readFileSync(absDoc, 'utf8');
    // Strip fenced code blocks and inline code spans so illustrative snippets like `<a href="http...">` are not parsed as links
    const content = rawContent.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]+`/g, '');
    const docDir = path.dirname(absDoc);

    // Check markdown links ](relative-path) and HTML src/srcset/href="relative-path"
    const mdLinks = [...content.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]);
    const htmlRefs = [...content.matchAll(/\b(?:src|srcset|href)="([^"]+)"/g)].map((m) => m[1]);
    for (const rawRef of [...mdLinks, ...htmlRefs]) {
      if (/^(?:https?:|mailto:|#)/i.test(rawRef)) continue;
      const cleanRef = rawRef.split('#')[0].split('?')[0];
      if (!cleanRef) continue;
      const target = path.resolve(docDir, cleanRef);
      assert.ok(
        fs.existsSync(target),
        `Broken relative link in ${relDoc}: "${rawRef}" (resolved to ${path.relative(ROOT, target)})`
      );
    }
  }
});

test('Phase 1 test naming ratchet & package.json fast/gates scripts + shared MiniDOM helper', async () => {
  // 1) Block new version-stamped or issue-stamped test filenames
  const testEntries = fs.readdirSync(path.join(ROOT, 'test'), { withFileTypes: true });
  const badNewVersioned = testEntries
    .filter((d) => d.isFile() && d.name.endsWith('.test.mjs'))
    .map((d) => d.name)
    .filter((name) => /^(?:v\d+|issue\d+)-/i.test(name) && !LEGACY_VERSIONED_TESTS.has(name));
  assert.deepEqual(
    badNewVersioned,
    [],
    `New tests must be named by domain or appended to an existing domain test (not v10x-*/issueXX-*): ${badNewVersioned.join(', ')}`
  );

  // 2) package.json exposes test:gates, test:fast, version:check, and npm test includes test/gates/
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.ok(
    typeof pkg.scripts['test:gates'] === 'string' &&
      (pkg.scripts['test:gates'].includes('--gates') || pkg.scripts['test:gates'].includes('test/gates/')),
    'package.json must expose test:gates'
  );
  assert.ok(typeof pkg.scripts['test:fast'] === 'string' && pkg.scripts['test:fast'].includes('run-tests.mjs'), 'package.json must expose test:fast');
  assert.ok(
    typeof pkg.scripts['version:check'] === 'string' && pkg.scripts['version:check'].includes('bump-version.mjs'),
    'package.json must expose version:check'
  );
  assert.ok(pkg.scripts.test.includes('test/gates/'), 'npm test must include test/gates/*.test.mjs');

  // 2b) All 5 architectural fitness gate suites are present in test/gates/
  for (const gateFile of [
    'repo-hygiene.test.mjs',
    'architecture-fitness.test.mjs',
    'bundle-budget.test.mjs',
    'security-redteam.test.mjs',
    'i18n-and-version-sync.test.mjs',
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, 'test', 'gates', gateFile)), `Expected gate test to exist: test/gates/${gateFile}`);
  }

  // 3) Shared test/helpers/mini-dom.mjs works cleanly
  const helperMod = await import('../helpers/mini-dom.mjs');
  assert.equal(typeof helperMod.createSettingsMiniDom, 'function');
  assert.equal(typeof helperMod.assertFileHygiene, 'function');
  assert.equal(typeof helperMod.assertCssHygiene, 'function');
  const { doc, dialog, panel } = helperMod.createSettingsMiniDom();
  assert.equal(doc.querySelector('[role="dialog"]'), dialog);
  assert.ok(panel.querySelector('div.space-y-2'));
  helperMod.assertFileHygiene([
    path.join(ROOT, 'test/helpers/mini-dom.mjs'),
    path.join(ROOT, 'test/gates/repo-hygiene.test.mjs'),
    path.join(ROOT, 'scripts/run-tests.mjs'),
  ]);
});

test('EFRA brand identity, logo SHA-256, GPL-3.0 LICENSE, upstream Obsidian Prism copyright & CODEOWNERS lock', () => {
  const sha256File = (rel) =>
    crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, rel))).digest('hex');

  // 1) Cryptographic SHA-256 lock on vector logos & GPL-3.0 LICENSE
  assert.equal(
    sha256File('assets/logo.svg'),
    '12f4f8155ffd306a2e220a769a73898aa38dce7a3591c7b431922cc81a95da9f',
    'assets/logo.svg SHA-256 mismatch: core EFRA brand logo must not be altered'
  );
  assert.equal(
    sha256File('assets/brand-mark-svg.js'),
    'd3c9c0e107364f1665fc6334b84ad184022448f82f84eb8ed42ed4efd85bd4a0',
    'assets/brand-mark-svg.js SHA-256 mismatch: inline EFRA brand mark must not be altered'
  );
  assert.equal(
    sha256File('LICENSE'),
    'ebdc0e5b7005f8b7597d69cdbf3d11a57d7c8b8fce39236e62e8b90882f4875c',
    'LICENSE SHA-256 mismatch: GPL-3.0 license file must remain verbatim'
  );

  // 2) Core identity manifests
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.name, 'efra-custom-ui');
  assert.equal(pkg.author, 'EFRA');
  assert.equal(pkg.license, 'GPL-3.0-only');

  const plugin = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin.json'), 'utf8'));
  assert.equal(plugin.name, 'obsidian-prism');
  assert.equal(plugin.displayName, 'EFRA CUSTOM UI');
  assert.equal(plugin.logo, 'assets/logo.svg');

  const sidecar = JSON.parse(fs.readFileSync(path.join(ROOT, 'sidecars/daemon/sidecar.json'), 'utf8'));
  assert.equal(sidecar.display_name, 'EFRA HARNESS Daemon');

  const citation = fs.readFileSync(path.join(ROOT, 'CITATION.cff'), 'utf8');
  assert.ok(citation.includes('title: "EFRA CUSTOM UI & EFRA HARNESS"'));
  assert.ok(citation.includes('name: "EFRA"'));
  assert.ok(citation.includes('license: GPL-3.0-only'));

  // 3) Legal & upstream Obsidian Prism GPL-3.0 copyright attribution lock
  for (const rel of ['NOTICE', 'THIRD_PARTY_NOTICES.md']) {
    const txt = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(txt.includes('EFRA CUSTOM UI & EFRA HARNESS'), `${rel} must retain EFRA product title`);
    assert.ok(txt.includes('EFRA'), `${rel} must retain EFRA attribution`);
    assert.ok(txt.includes('efracode/EFRA-HARNESS'), `${rel} must retain efracode/EFRA-HARNESS link`);
    assert.ok(txt.includes('RMvdesi/obsidian-prism'), `${rel} must retain upstream RMvdesi/obsidian-prism credit`);
    assert.ok(txt.includes('Copyright (C) 2026 RMvdesi'), `${rel} must retain Copyright (C) 2026 RMvdesi`);
  }

  // 4) CODEOWNERS & AGENTS.md Brand Lock presence
  const codeownersPath = path.join(ROOT, '.github/CODEOWNERS');
  assert.ok(fs.existsSync(codeownersPath), '.github/CODEOWNERS must exist');
  const codeowners = fs.readFileSync(codeownersPath, 'utf8');
  for (const rule of [
    '/assets/logo.svg @efracode',
    '/assets/brand-mark-svg.js @efracode',
    '/LICENSE @efracode',
    '/NOTICE @efracode',
    '/THIRD_PARTY_NOTICES.md @efracode',
    '/AGENTS.md @efracode',
    '/test/gates/ @efracode',
  ]) {
    assert.ok(codeowners.includes(rule), `.github/CODEOWNERS must contain "${rule}"`);
  }

  const agents = fs.readFileSync(path.join(ROOT, 'AGENTS.md'), 'utf8');
  assert.ok(agents.includes('Brand & Core Identity Lock'), 'AGENTS.md must enforce Brand & Core Identity Lock');
  assert.ok(agents.includes('assets/logo.svg'), 'AGENTS.md must protect assets/logo.svg');
  assert.ok(agents.includes('assets/brand-mark-svg.js'), 'AGENTS.md must protect assets/brand-mark-svg.js');
});
