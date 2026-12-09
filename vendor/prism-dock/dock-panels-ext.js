(function (G) {
  'use strict';

  const EXT_T = {
    'zh-CN': {
      scanFonts: '扫描本地字体',
      scanning: '扫描中...',
      fontDenied: '未授权访问本地字体',
      fontEmpty: '未检测到可用字体',
      wpImage: '壁纸地址 / URL',
      wpPlaceholder: 'https://... 或本地 file:// 路径',
      wpApply: '应用',
      wpClear: '清除图片',
      aiThoughtTitle: '思考译注工作台',
      aiSuggesterTitle: '提示词建议工作台',
      aiWait: '开启上方开关后在此展开完整配置',
      updTitle: '更新与仓库同步',
      updCheck: '检查更新',
      updApply: '应用更新',
      gitStatus: '仓库状态',
      gitPull: '拉取同步',
      dbTitle: '对话数据库健康与归档',
      dbCheck: '检查健康',
      dbArchive: '归档并重启',
      dbRestore: '恢复归档',
      goTitle: 'Go 内存上限 (GOMEMLIMIT)',
      goClear: '清除上限',
      cfgTitle: '配置导出 / 导入与缓存',
      cfgExport: '导出配置 JSON',
      cfgImport: '导入粘贴 JSON',
      cfgApply: '应用导入',
      cfgImportPh: '粘贴导出配置 JSON...',
      cfgClearLs: '清理 Prism 缓存',
      cfgResetAll: '恢复全部 49 项默认',
      cfgConfirmReset: '确认重置全部 49 项 Prism 设置为默认值？',
      aboutTitle: '关于与致谢',
      aboutBody: 'EFRA CUSTOM UI · 基于 RMvdesi/obsidian-prism (GPL-3.0-only) 与 MIT 组件重构优化',
      ready: '就绪',
      offline: '桥接未连接',
      done: '完成',
      err: '操作失败',
    },
    'zh-TW': {
      scanFonts: '掃描本機字型',
      scanning: '掃描中...',
      fontDenied: '未授權存取本機字型',
      fontEmpty: '未偵測到可用字型',
      wpImage: '桌布位址 / URL',
      wpPlaceholder: 'https://... 或本機 file:// 路徑',
      wpApply: '套用',
      wpClear: '清除圖片',
      aiThoughtTitle: '思考譯註工作台',
      aiSuggesterTitle: '提示詞建議工作台',
      aiWait: '開啟上方開關後在此展開完整設定',
      updTitle: '更新與倉庫同步',
      updCheck: '檢查更新',
      updApply: '套用更新',
      gitStatus: '倉庫狀態',
      gitPull: '拉取同步',
      dbTitle: '對話資料庫健康與封存',
      dbCheck: '檢查健康',
      dbArchive: '封存並重啟',
      dbRestore: '還原封存',
      goTitle: 'Go 記憶體上限 (GOMEMLIMIT)',
      goClear: '清除上限',
      cfgTitle: '設定匯出 / 匯入與快取',
      cfgExport: '匯出設定 JSON',
      cfgImport: '匯入貼上 JSON',
      cfgApply: '套用匯入',
      cfgImportPh: '貼上匯出設定 JSON...',
      cfgClearLs: '清理 Prism 快取',
      cfgResetAll: '還原全部 49 項預設',
      cfgConfirmReset: '確認重設全部 49 項 Prism 設定為預設值？',
      aboutTitle: '關於與致謝',
      aboutBody: 'EFRA CUSTOM UI · 基於 RMvdesi/obsidian-prism (GPL-3.0-only) 與 MIT 元件重構優化',
      ready: '就緒',
      offline: '橋接未連線',
      done: '完成',
      err: '操作失敗',
    },
    en: {
      scanFonts: 'Scan local fonts',
      scanning: 'Scanning...',
      fontDenied: 'Local font access denied',
      fontEmpty: 'No local fonts returned',
      wpImage: 'Wallpaper image URL',
      wpPlaceholder: 'https://... or local path',
      wpApply: 'Apply',
      wpClear: 'Clear image',
      aiThoughtTitle: 'Thought Translator Workbench',
      aiSuggesterTitle: 'Prompt Suggester Workbench',
      aiWait: 'Enable above to expand full configuration',
      updTitle: 'Updates & Git Sync',
      updCheck: 'Check update',
      updApply: 'Apply update',
      gitStatus: 'Repo status',
      gitPull: 'Git pull',
      dbTitle: 'DB Storage Health & Archive',
      dbCheck: 'Check health',
      dbArchive: 'Archive & restart',
      dbRestore: 'Restore archive',
      goTitle: 'Go Memory Limit (GOMEMLIMIT)',
      goClear: 'Clear limit',
      cfgTitle: 'Config Export / Import & Cache',
      cfgExport: 'Export JSON',
      cfgImport: 'Import JSON',
      cfgApply: 'Apply import',
      cfgImportPh: 'Paste exported config JSON...',
      cfgClearLs: 'Clear Prism cache',
      cfgResetAll: 'Reset all 49 defaults',
      cfgConfirmReset: 'Reset all 49 Prism settings to factory defaults?',
      aboutTitle: 'About & Credits',
      aboutBody: 'EFRA CUSTOM UI · GPL-3.0-only (upstream RMvdesi/obsidian-prism + MIT notices preserved)',
      ready: 'Ready',
      offline: 'Bridge offline',
      done: 'Done',
      err: 'Action failed',
    },
    ja: {
      scanFonts: 'ローカルフォント検出',
      scanning: 'スキャン中...',
      fontDenied: 'フォントアクセス拒否',
      fontEmpty: 'フォントが見つかりません',
      wpImage: '壁紙画像 URL',
      wpPlaceholder: 'https://... またはローカルパス',
      wpApply: '適用',
      wpClear: '画像をクリア',
      aiThoughtTitle: '思考翻訳ワークベンチ',
      aiSuggesterTitle: 'プロンプト提案ワークベンチ',
      aiWait: '上のスイッチを有効にすると詳細設定を表示します',
      updTitle: 'アップデートと Git 同期',
      updCheck: '更新を確認',
      updApply: '更新を適用',
      gitStatus: 'リポジトリ状態',
      gitPull: 'Git プル',
      dbTitle: 'DB ストレージ診断とアーカイブ',
      dbCheck: '診断を実行',
      dbArchive: 'アーカイブして再起動',
      dbRestore: 'アーカイブ復元',
      goTitle: 'Go メモリ上限 (GOMEMLIMIT)',
      goClear: '上限を解除',
      cfgTitle: '設定エクスポート / インポートとキャッシュ',
      cfgExport: 'JSON エクスポート',
      cfgImport: 'JSON インポート',
      cfgApply: 'インポート適用',
      cfgImportPh: 'エクスポートした JSON を貼り付け...',
      cfgClearLs: 'Prism キャッシュ削除',
      cfgResetAll: '全49項目を初期化',
      cfgConfirmReset: 'Prism の全49設定を初期値に戻しますか？',
      aboutTitle: '概要と謝辞',
      aboutBody: 'EFRA CUSTOM UI · GPL-3.0-only (RMvdesi/obsidian-prism + MIT)',
      ready: '準備完了',
      offline: 'ブリッジ未接続',
      done: '完了',
      err: '操作に失敗しました',
    },
    ko: {
      scanFonts: '로컬 글꼴 스캔',
      scanning: '스캔 중...',
      fontDenied: '글꼴 접근 거부됨',
      fontEmpty: '감지된 글꼴 없음',
      wpImage: '배경 이미지 URL',
      wpPlaceholder: 'https://... 또는 로컬 경로',
      wpApply: '적용',
      wpClear: '이미지 지우기',
      aiThoughtTitle: '사고 번역 워크벤치',
      aiSuggesterTitle: '프롬프트 추천 워크벤치',
      aiWait: '위 옵션을 켜면 전체 설정이 표시됩니다',
      updTitle: '업데이트 및 Git 동기화',
      updCheck: '업데이트 확인',
      updApply: '업데이트 적용',
      gitStatus: '저장소 상태',
      gitPull: 'Git 풀',
      dbTitle: 'DB 저장소 상태 및 보관',
      dbCheck: '상태 확인',
      dbArchive: '보관 후 재시작',
      dbRestore: '보관 복원',
      goTitle: 'Go 메모리 제한 (GOMEMLIMIT)',
      goClear: '제한 해제',
      cfgTitle: '설정 내보내기 / 가져오기 및 캐시',
      cfgExport: 'JSON 내보내기',
      cfgImport: 'JSON 가져오기',
      cfgApply: '가져오기 적용',
      cfgImportPh: '내보낸 설정 JSON 붙여넣기...',
      cfgClearLs: 'Prism 캐시 지우기',
      cfgResetAll: '49개 기본값 초기화',
      cfgConfirmReset: '49개 Prism 설정을 모두 기본값으로 초기화할까요?',
      aboutTitle: '정보 및 크레딧',
      aboutBody: 'EFRA CUSTOM UI · GPL-3.0-only (RMvdesi/obsidian-prism + MIT)',
      ready: '준비됨',
      offline: '브리지 오프라인',
      done: '완료',
      err: '작업 실패',
    },
    es: {
      scanFonts: 'Escanear fuentes locales',
      scanning: 'Escaneando...',
      fontDenied: 'Acceso a fuentes denegado',
      fontEmpty: 'No se detectaron fuentes',
      wpImage: 'URL de imagen de fondo',
      wpPlaceholder: 'https://... o ruta local',
      wpApply: 'Aplicar',
      wpClear: 'Quitar imagen',
      aiThoughtTitle: 'Banco de Traductor Mental',
      aiSuggesterTitle: 'Banco de Sugerencias',
      aiWait: 'Activa arriba para expandir toda la configuracion',
      updTitle: 'Actualizaciones y Git',
      updCheck: 'Buscar actualizacion',
      updApply: 'Aplicar actualizacion',
      gitStatus: 'Estado del repo',
      gitPull: 'Git pull',
      dbTitle: 'Salud BD y Archivo',
      dbCheck: 'Verificar salud',
      dbArchive: 'Archivar y reiniciar',
      dbRestore: 'Restaurar archivo',
      goTitle: 'Limite de memoria Go (GOMEMLIMIT)',
      goClear: 'Quitar limite',
      cfgTitle: 'Exportar / Importar y Cache',
      cfgExport: 'Exportar JSON',
      cfgImport: 'Importar JSON',
      cfgApply: 'Aplicar importacion',
      cfgImportPh: 'Pega aqui el JSON exportado...',
      cfgClearLs: 'Limpiar cache Prism',
      cfgResetAll: 'Restablecer 49 valores',
      cfgConfirmReset: 'Restablecer los 49 ajustes de Prism a valores por defecto?',
      aboutTitle: 'Acerca de y Creditos',
      aboutBody: 'EFRA CUSTOM UI · GPL-3.0-only (RMvdesi/obsidian-prism + MIT)',
      ready: 'Listo',
      offline: 'Puente desconectado',
      done: 'Hecho',
      err: 'Error en la accion',
    },
    fr: {
      scanFonts: 'Scanner polices locales',
      scanning: 'Analyse...',
      fontDenied: 'Acces polices refuse',
      fontEmpty: 'Aucune police detectee',
      wpImage: 'URL image fond',
      wpPlaceholder: 'https://... ou chemin local',
      wpApply: 'Appliquer',
      wpClear: 'Effacer image',
      aiThoughtTitle: 'Atelier Traducteur Pensee',
      aiSuggesterTitle: 'Atelier Suggestions',
      aiWait: 'Activez ci-dessus pour ouvrir tous les reglages',
      updTitle: 'Mises a jour et Git',
      updCheck: 'Verifier maj',
      updApply: 'Appliquer maj',
      gitStatus: 'Etat du depot',
      gitPull: 'Git pull',
      dbTitle: 'Sante BDD et Archive',
      dbCheck: 'Verifier sante',
      dbArchive: 'Archiver et relancer',
      dbRestore: 'Restaurer archive',
      goTitle: 'Limite memoire Go (GOMEMLIMIT)',
      goClear: 'Effacer limite',
      cfgTitle: 'Export / Import et Cache',
      cfgExport: 'Exporter JSON',
      cfgImport: 'Importer JSON',
      cfgApply: 'Appliquer import',
      cfgImportPh: 'Collez le JSON exporte...',
      cfgClearLs: 'Vider cache Prism',
      cfgResetAll: 'Reinitialiser 49 options',
      cfgConfirmReset: 'Reinitialiser les 49 parametres Prism par defaut ?',
      aboutTitle: 'A propos et Credits',
      aboutBody: 'EFRA CUSTOM UI · GPL-3.0-only (RMvdesi/obsidian-prism + MIT)',
      ready: 'Pret',
      offline: 'Pont hors ligne',
      done: 'Termine',
      err: 'Echec de action',
    },
    de: {
      scanFonts: 'Lokale Schriften scannen',
      scanning: 'Scanne...',
      fontDenied: 'Schriftzugriff verweigert',
      fontEmpty: 'Keine Schriften gefunden',
      wpImage: 'Hintergrundbild-URL',
      wpPlaceholder: 'https://... oder lokaler Pfad',
      wpApply: 'Anwenden',
      wpClear: 'Bild leeren',
      aiThoughtTitle: 'Gedanken-Uebersetzer',
      aiSuggesterTitle: 'Prompt-Vorschlaege',
      aiWait: 'Oben aktivieren fuer vollstaendige Einstellungen',
      updTitle: 'Updates & Git-Sync',
      updCheck: 'Update pruefen',
      updApply: 'Update anwenden',
      gitStatus: 'Repo-Status',
      gitPull: 'Git Pull',
      dbTitle: 'DB-Speicher & Archiv',
      dbCheck: 'Status pruefen',
      dbArchive: 'Archivieren & Neustart',
      dbRestore: 'Archiv herstellen',
      goTitle: 'Go Speicherlimit (GOMEMLIMIT)',
      goClear: 'Limit loeschen',
      cfgTitle: 'Export / Import & Cache',
      cfgExport: 'JSON exportieren',
      cfgImport: 'JSON importieren',
      cfgApply: 'Import anwenden',
      cfgImportPh: 'Exportiertes JSON einfuegen...',
      cfgClearLs: 'Prism-Cache leeren',
      cfgResetAll: 'Alle 49 zuruecksetzen',
      cfgConfirmReset: 'Alle 49 Prism-Einstellungen auf Standard zuruecksetzen?',
      aboutTitle: 'Info & Danksagung',
      aboutBody: 'EFRA CUSTOM UI · GPL-3.0-only (RMvdesi/obsidian-prism + MIT)',
      ready: 'Bereit',
      offline: 'Bridge offline',
      done: 'Fertig',
      err: 'Aktion fehlgeschlagen',
    },
    tr: {
      scanFonts: 'Yerel yazitiplerini tara',
      scanning: 'Taraniyor...',
      fontDenied: 'Yazitipi erisimi reddedildi',
      fontEmpty: 'Yazitipi bulunamadi',
      wpImage: 'Arka plan gorsel URL',
      wpPlaceholder: 'https://... veya yerel yol',
      wpApply: 'Uygula',
      wpClear: 'Gorseli temizle',
      aiThoughtTitle: 'Dusunce Cevirmeni',
      aiSuggesterTitle: 'Komut Onerici',
      aiWait: 'Tum ayarlar icin yukaridan etkinlestirin',
      updTitle: 'Guncellemeler ve Git',
      updCheck: 'Guncelleme denetle',
      updApply: 'Guncellemeyi uygula',
      gitStatus: 'Depo durumu',
      gitPull: 'Git pull',
      dbTitle: 'DB Saglik ve Arsiv',
      dbCheck: 'Saglik denetle',
      dbArchive: 'Arsivle ve yeniden baslat',
      dbRestore: 'Arsivi geri yukle',
      goTitle: 'Go Bellek Siniri (GOMEMLIMIT)',
      goClear: 'Siniri kaldir',
      cfgTitle: 'Disa / Ice Aktar ve Onbellek',
      cfgExport: 'JSON disa aktar',
      cfgImport: 'JSON ice aktar',
      cfgApply: 'Ice aktarmayi uygula',
      cfgImportPh: 'Disa aktarilan JSON yapistirin...',
      cfgClearLs: 'Prism onbellegi temizle',
      cfgResetAll: '49 varsayilana sifirla',
      cfgConfirmReset: 'Tum 49 Prism ayari varsayilana sifirlansin mi?',
      aboutTitle: 'Hakkinda ve Emekler',
      aboutBody: 'EFRA CUSTOM UI · GPL-3.0-only (RMvdesi/obsidian-prism + MIT)',
      ready: 'Hazir',
      offline: 'Kopru cevrimdisi',
      done: 'Tamam',
      err: 'Islem basarisiz',
    },
  };

  function getExtText(lang) {
    return EXT_T[lang] || EXT_T.en;
  }

  function mk(doc, tag, cls, txt) {
    const el = doc.createElement(tag);
    if (cls) el.className = cls;
    if (txt !== undefined) el.textContent = String(txt);
    return el;
  }

  function mkBtn(doc, cls, txt, onClick) {
    const b = mk(doc, 'button', cls, txt);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }

  const CRED_KEY_RE = /secret|token|password|passwd|pwd|api_?key|access_?key|private_?key|signing_?key|credential|auth|bearer|cookie|session_?key|dsn|connection_?string|hmac|proxy/i;
  function sanitizeConfigForExport(cfg) {
    const out = {};
    if (!cfg || typeof cfg !== 'object') return out;
    for (const [k, v] of Object.entries(cfg)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype' || CRED_KEY_RE.test(k)) continue;
      out[k] = v;
    }
    return out;
  }

  function buildFontWorkbench(doc, ctx) {
    const txt = getExtText(ctx.lang);
    const wrap = mk(doc, 'div', 'dk-wb');
    const row = mk(doc, 'div', 'dk-wb-actions');
    const note = mk(doc, 'div', 'dk-note', '');
    const list = mk(doc, 'div', 'dk-chips');
    note.hidden = true;
    list.hidden = true;

    const scanBtn = mkBtn(doc, 'dk-btn', txt.scanFonts, async () => {
      const fc = G.__agPrismFontCustomizer;
      if (!fc || typeof fc.listLocalFontFamilies !== 'function') {
        note.hidden = false;
        note.textContent = txt.offline;
        return;
      }
      scanBtn.disabled = true;
      scanBtn.textContent = txt.scanning;
      note.hidden = true;
      list.textContent = '';
      list.hidden = true;
      try {
        const res = await fc.listLocalFontFamilies(G);
        if (res?.denied) {
          note.hidden = false;
          note.textContent = txt.fontDenied;
        } else if (!Array.isArray(res?.families) || !res.families.length) {
          note.hidden = false;
          note.textContent = txt.fontEmpty;
        } else {
          list.hidden = false;
          for (const fam of res.families.slice(0, 24)) {
            const chip = mkBtn(doc, 'dk-chip', fam, () => {
              const cur = String(ctx.getCfg().chatFontCustom || '').trim();
              const next = cur ? `${fam}, ${cur}` : fam;
              ctx.saveBatch({ chatFont: 'custom', chatFontCustom: next });
            });
            list.appendChild(chip);
          }
        }
      } catch {
        note.hidden = false;
        note.textContent = txt.err;
      } finally {
        scanBtn.disabled = false;
        scanBtn.textContent = txt.scanFonts;
      }
    });

    row.appendChild(scanBtn);
    wrap.appendChild(row);
    wrap.appendChild(note);
    wrap.appendChild(list);
    return { el: wrap, sync() {} };
  }

  function buildWallpaperWorkbench(doc, ctx) {
    const txt = getExtText(ctx.lang);
    const box = mk(doc, 'div', 'dk-wb');
    const lbl = mk(doc, 'span', 'dk-lbl', txt.wpImage);
    const row = mk(doc, 'div', 'dk-wb-actions');
    const inp = doc.createElement('input');
    inp.type = 'text';
    inp.className = 'dk-inp';
    inp.placeholder = txt.wpPlaceholder;
    inp.setAttribute('aria-label', txt.wpImage);
    const applyBtn = mkBtn(doc, 'dk-btn dk-btn-primary', txt.wpApply, () => {
      ctx.saveBatch({ wallpaperImage: inp.value.trim(), wallpaper: true });
    });
    const clearBtn = mkBtn(doc, 'dk-btn', txt.wpClear, () => {
      inp.value = '';
      ctx.saveBatch({ wallpaperImage: '' });
    });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') applyBtn.click(); });
    row.appendChild(inp);
    row.appendChild(applyBtn);
    row.appendChild(clearBtn);
    box.appendChild(lbl);
    box.appendChild(row);
    return {
      el: box,
      sync(cfg) {
        const val = String(cfg?.wallpaperImage || '');
        if (doc.activeElement !== inp && inp.value !== val) inp.value = val;
      },
    };
  }

  function buildAiWorkbench(doc, ctx) {
    const txt = getExtText(ctx.lang);
    const wrap = mk(doc, 'div', 'dk-wb');
    const thSec = mk(doc, 'div', 'dk-wb-card');
    thSec.appendChild(mk(doc, 'div', 'dk-subhead', txt.aiThoughtTitle));
    const thSlot = mk(doc, 'div', 'dk-wb-slot');
    const thHint = mk(doc, 'div', 'dk-note', txt.aiWait);
    thSec.appendChild(thSlot);
    thSec.appendChild(thHint);

    const sgSec = mk(doc, 'div', 'dk-wb-card');
    sgSec.appendChild(mk(doc, 'div', 'dk-subhead', txt.aiSuggesterTitle));
    const sgSlot = mk(doc, 'div', 'dk-wb-slot');
    const sgHint = mk(doc, 'div', 'dk-note', txt.aiWait);
    sgSec.appendChild(sgSlot);
    sgSec.appendChild(sgHint);

    wrap.appendChild(thSec);
    wrap.appendChild(sgSec);

    let thHandle = null;
    let sgHandle = null;

    function sync(cfg, isVisible) {
      if (!isVisible) return;
      const mode = String(cfg?.thoughtTranslate || cfg?.thoughtTranslateMode || 'off');
      const thActive = mode === 'ai' || mode === 'machine';
      const thApi = G.__agPrismThoughtSettingsUi;
      if (thActive && thApi && typeof thApi.createThoughtAiConfigBox === 'function') {
        thHint.hidden = true;
        if (!thHandle) {
          thHandle = thApi.createThoughtAiConfigBox({
            mkEl: (t, c, s) => mk(doc, t, c, s),
            btnClass: 'dk-seg-b',
            lang: ctx.lang,
            getLang: () => ctx.lang,
            getMode: () => String(ctx.getCfg().thoughtTranslate || ctx.getCfg().thoughtTranslateMode || 'off'),
            hideViewBar: false,
            runGuardedMut: (fn) => fn(),
          });
          if (thHandle?.box) thSlot.appendChild(thHandle.box);
        }
        thHandle?.onModeSwitched?.(mode);
        thHandle?.onLanguageChanged?.(ctx.lang);
      } else {
        thHint.hidden = thActive && !!thHandle;
        thSlot.hidden = !thActive;
      }

      const sgActive = Boolean(cfg?.promptSuggestEnabled);
      const sgApi = G.__agPrismSuggesterSettingsUi;
      if (sgActive && sgApi && typeof sgApi.mountSuggesterUi === 'function') {
        sgHint.hidden = true;
        sgSlot.hidden = false;
        if (!sgHandle || !sgSlot.firstChild) {
          sgHandle = sgApi.mountSuggesterUi(sgSlot, {
            lang: ctx.lang,
            btnClass: 'dk-seg-b',
            runGuardedMut: (fn) => fn(),
          });
        } else {
          sgHandle.updateLang?.(ctx.lang);
        }
      } else {
        if (sgHandle?.destroy) { sgHandle.destroy(); sgHandle = null; }
        sgSlot.hidden = true;
        sgHint.hidden = false;
      }
    }

    return { el: wrap, sync };
  }

  function buildSystemWorkbench(doc, ctx) {
    const txt = getExtText(ctx.lang);
    const wrap = mk(doc, 'div', 'dk-wb');
    let probed = false;

    const callRepoBridge = (payload) => {
      const br = G.__agPrismRepoBridge;
      if (!br) return null;
      if (typeof br.call === 'function') return br.call(payload);
      if (typeof br === 'function') return br(payload);
      if (typeof br.request === 'function') return br.request(payload);
      if (typeof br.invoke === 'function') return br.invoke(payload);
      return null;
    };

    const invokeRepo = async (payload, outEl) => {
      const p = callRepoBridge(payload);
      if (!p) {
        outEl.textContent = txt.offline;
        return null;
      }
      outEl.textContent = '...';
      try {
        const res = await p;
        if (res?.offline) {
          outEl.textContent = txt.offline;
          return res;
        }
        const label =
          res?.message ||
          res?.summary ||
          (res?.value ? `GOMEMLIMIT: ${res.value}` : '') ||
          (res?.version ? `v${res.version}` : '') ||
          (res?.branch ? `${res.branch}${res.shortHash ? ` (${res.shortHash})` : ''}` : '') ||
          (res?.ok === false ? res?.error || txt.err : txt.done);
        outEl.textContent = label;
        return res;
      } catch {
        outEl.textContent = txt.err;
        return null;
      }
    };

    // 1. Updates & Git Sync
    const updCard = mk(doc, 'div', 'dk-wb-card');
    updCard.appendChild(mk(doc, 'div', 'dk-subhead', txt.updTitle));
    const updOut = mk(doc, 'div', 'dk-note', txt.ready);
    const updRow = mk(doc, 'div', 'dk-wb-actions');
    updRow.appendChild(mkBtn(doc, 'dk-btn', txt.updCheck, () => invokeRepo({ action: 'check-update' }, updOut)));
    updRow.appendChild(mkBtn(doc, 'dk-btn dk-btn-primary', txt.updApply, () => invokeRepo({ action: 'apply-update' }, updOut)));
    updRow.appendChild(mkBtn(doc, 'dk-btn', txt.gitStatus, () => invokeRepo({ action: 'status' }, updOut)));
    updRow.appendChild(mkBtn(doc, 'dk-btn', txt.gitPull, () => invokeRepo({ action: 'pull' }, updOut)));
    updCard.appendChild(updRow);
    updCard.appendChild(updOut);
    wrap.appendChild(updCard);

    // 2. DB Storage & Archive
    const dbCard = mk(doc, 'div', 'dk-wb-card');
    dbCard.appendChild(mk(doc, 'div', 'dk-subhead', txt.dbTitle));
    const dbOut = mk(doc, 'div', 'dk-note', txt.ready);
    const dbRow = mk(doc, 'div', 'dk-wb-actions');
    dbRow.appendChild(mkBtn(doc, 'dk-btn', txt.dbCheck, () => invokeRepo({ action: 'storage-health' }, dbOut)));
    dbRow.appendChild(mkBtn(doc, 'dk-btn', txt.dbArchive, () => invokeRepo({ action: 'archive-and-restart' }, dbOut)));
    dbRow.appendChild(mkBtn(doc, 'dk-btn', txt.dbRestore, () => invokeRepo({ action: 'restore-archive' }, dbOut)));
    dbCard.appendChild(dbRow);
    dbCard.appendChild(dbOut);
    wrap.appendChild(dbCard);

    // 3. GOMEMLIMIT
    const goCard = mk(doc, 'div', 'dk-wb-card');
    goCard.appendChild(mk(doc, 'div', 'dk-subhead', txt.goTitle));
    const goOut = mk(doc, 'div', 'dk-note', txt.ready);
    const goRow = mk(doc, 'div', 'dk-wb-actions');
    for (const val of ['512MiB', '1GiB', '2GiB', '4GiB']) {
      goRow.appendChild(mkBtn(doc, 'dk-btn', val, () => invokeRepo({ action: 'gomemlimit-set', value: val }, goOut)));
    }
    goRow.appendChild(mkBtn(doc, 'dk-btn', txt.goClear, () => invokeRepo({ action: 'gomemlimit-clear' }, goOut)));
    goCard.appendChild(goRow);
    goCard.appendChild(goOut);
    wrap.appendChild(goCard);

    // 4. Config Export / Import / Cache / Full Reset
    const cfgCard = mk(doc, 'div', 'dk-wb-card');
    cfgCard.appendChild(mk(doc, 'div', 'dk-subhead', txt.cfgTitle));
    const cfgOut = mk(doc, 'div', 'dk-note', '');
    const cfgRow = mk(doc, 'div', 'dk-wb-actions');
    const impArea = doc.createElement('textarea');
    impArea.className = 'dk-inp dk-ta';
    impArea.rows = 3;
    impArea.placeholder = txt.cfgImportPh;
    impArea.hidden = true;
    const impApply = mkBtn(doc, 'dk-btn dk-btn-primary', txt.cfgApply, () => {
      try {
        const parsed = JSON.parse(impArea.value || '{}');
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('invalid');
        ctx.saveBatch(sanitizeConfigForExport(parsed));
        impArea.hidden = true;
        impApply.hidden = true;
        cfgOut.textContent = txt.done;
      } catch {
        cfgOut.textContent = txt.err;
      }
    });
    impApply.hidden = true;
    cfgRow.appendChild(mkBtn(doc, 'dk-btn', txt.cfgExport, () => {
      try {
        const clean = JSON.stringify(sanitizeConfigForExport(ctx.getCfg()), null, 2);
        const blob = new Blob([clean], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = doc.createElement('a');
        a.href = url;
        a.download = 'efra-prism-config.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        cfgOut.textContent = txt.done;
      } catch {
        cfgOut.textContent = txt.err;
      }
    }));
    cfgRow.appendChild(mkBtn(doc, 'dk-btn', txt.cfgImport, () => {
      const next = !impArea.hidden;
      impArea.hidden = next;
      impApply.hidden = next;
    }));
    cfgRow.appendChild(mkBtn(doc, 'dk-btn', txt.cfgClearLs, () => {
      try {
        const ls = G.localStorage;
        if (ls) {
          for (let i = ls.length - 1; i >= 0; i--) {
            const k = ls.key(i);
            if (k && (k.startsWith('ag-prism-') || k.startsWith('ag_prism_'))) ls.removeItem(k);
          }
        }
        cfgOut.textContent = txt.done;
      } catch {
        cfgOut.textContent = txt.err;
      }
    }));
    const rstBtn = mkBtn(doc, 'dk-btn dk-btn-danger', txt.cfgResetAll, () => {
      if (typeof G.confirm === 'function' && !G.confirm(txt.cfgConfirmReset)) return;
      ctx.resetAll();
      cfgOut.textContent = txt.done;
    });
    cfgRow.appendChild(rstBtn);
    cfgCard.appendChild(cfgRow);
    cfgCard.appendChild(impArea);
    cfgCard.appendChild(impApply);
    cfgCard.appendChild(cfgOut);
    wrap.appendChild(cfgCard);

    // 5. About & Upstream GPL-3.0 / MIT Attribution
    const abCard = mk(doc, 'div', 'dk-wb-card');
    abCard.appendChild(mk(doc, 'div', 'dk-subhead', txt.aboutTitle));
    abCard.appendChild(mk(doc, 'div', 'dk-note', txt.aboutBody));
    wrap.appendChild(abCard);

    function sync(isVisible) {
      if (!isVisible || probed) return;
      probed = true;
      const br = G.__agPrismRepoBridge;
      if (br && (typeof br === 'function' || typeof br.call === 'function' || typeof br.request === 'function' || typeof br.invoke === 'function')) {
        void invokeRepo({ action: 'update-status' }, updOut);
        void invokeRepo({ action: 'storage-health' }, dbOut);
        void invokeRepo({ action: 'gomemlimit-status' }, goOut);
      } else {
        updOut.textContent = txt.offline;
        dbOut.textContent = txt.offline;
        goOut.textContent = txt.offline;
      }
    }

    return { el: wrap, sync };
  }

  G.__agPrismDockPanels = {
    buildFontWorkbench,
    buildWallpaperWorkbench,
    buildAiWorkbench,
    buildSystemWorkbench,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
