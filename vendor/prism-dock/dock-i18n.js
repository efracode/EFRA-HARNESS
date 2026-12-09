// EFRA CUSTOM UI - Channel 20 EFRA Dock 9-Locale Dictionary (0 CJK in Latin locales)
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const LOCALES = Object.freeze(['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr']);
  const IDX = Object.fromEntries(LOCALES.map((l, i) => [l, i]));

  function normalizeLang(raw, doc, win) {
    let cand = typeof raw === 'string' ? raw.trim() : '';
    if (!cand || cand.toLowerCase() === 'auto') {
      try {
        const d = doc || (typeof document !== 'undefined' ? document : null);
        const w = win || (typeof window !== 'undefined' ? window : G);
        cand =
          d?.documentElement?.getAttribute?.('data-ag-cs-lang') ||
          w?.navigator?.languages?.[0] ||
          w?.navigator?.language ||
          d?.documentElement?.getAttribute?.('lang') ||
          'en';
      } catch {
        cand = 'en';
      }
    }
    const r = String(cand || '').trim().toLowerCase().replace(/_/g, '-');
    if (!r || r === 'auto') return 'en';
    if (r === 'zh-tw' || r === 'zh-hk' || r === 'zh-mo' || r === 'zh-hant' || r.startsWith('zh-hant-')) return 'zh-TW';
    if (r === 'zh' || r === 'zh-cn' || r === 'zh-hans' || r.startsWith('zh-') || r === 'yue' || r.startsWith('yue-')) return 'zh-CN';
    if (r === 'tr' || r.startsWith('tr-') || r === 'turkish' || r === 'turkce') return 'tr';
    for (const c of ['ja', 'ko', 'es', 'fr', 'de']) {
      if (r === c || r.startsWith(c + '-')) return c;
    }
    return 'en';
  }

  // Columns: zh-CN, zh-TW, en, ja, ko, es, fr, de, tr
  const T = {
    dockTitle: ['EFRA Dock', 'EFRA Dock', 'EFRA Dock', 'EFRA Dock', 'EFRA Dock', 'EFRA Dock', 'EFRA Dock', 'EFRA Dock', 'EFRA Dock'],
    dockTriggerTip: ['打开 EFRA 设置侧栏', '開啟 EFRA 設定側欄', 'EFRA Dock Settings', 'EFRA Dock 設定', 'EFRA Dock 설정', 'Ajustes de EFRA Dock', 'Parametres EFRA Dock', 'EFRA Dock Einstellungen', 'EFRA Dock Ayarlari'],
    themeToggleTip: ['切换深色 / 浅色（右键恢复跟随宿主）', '切換深色 / 淺色（右鍵恢復跟隨宿主）', 'Toggle Dark / Light (Right-click: Follow Host)', 'ダーク / ライト切替（右クリックで自動へ戻す）', '다크 / 라이트 전환 (우클릭: 호스트 따름)', 'Alternar oscuro / claro (clic der.: host)', 'Basculer sombre / clair (clic droit: hote)', 'Dunkel / Hell wechseln (Rechtsklick: Host)', 'Koyu / Acik degistir (Sag tik: Ana Tema)'],
    pinTip: ['固定侧栏', '釘選側欄', 'Pin Dock', 'ドックを固定', '도크 고정', 'Fijar panel', 'Epingler', 'Anheften', 'Sabitle'],
    unpinTip: ['取消固定', '取消釘選', 'Unpin Dock', '固定解除', '고정 해제', 'Desfijar', 'Detacher', 'Losen', 'Sabitlemeyi kaldir'],
    peekTip: ['透视预览（点击切换透明度）', '透視預覽（點擊切換透明度）', 'Peek behind Dock', '透視プレビュー', '뒤 배경 미리보기', 'Vista previa detras', 'Apercu arriere-plan', 'Durchblick-Vorschau', 'Arka plan onizleme'],
    closeTip: ['关闭侧栏 (Esc)', '關閉側欄 (Esc)', 'Close (Esc)', '閉じる (Esc)', '닫기 (Esc)', 'Cerrar (Esc)', 'Fermer (Esc)', 'Schliessen (Esc)', 'Kapat (Esc)'],
    searchPh: ['搜索设置项…', '搜尋設定項目…', 'Search settings...', '設定を検索...', '설정 검색...', 'Buscar ajustes...', 'Rechercher...', 'Einstellungen suchen...', 'Ayarlarda ara...'],
    modBadge: ['{n} 项', '{n} 項', '{n} mod', '{n} 件', '{n} 개', '{n} mod', '{n} mod', '{n} Mod', '{n} mod'],
    noMatch: ['没有匹配的设置项', '沒有符合的設定項目', 'No matching settings', '一致する設定がありません', '일치하는 설정이 없습니다', 'Sin ajustes coincidentes', 'Aucun parametre correspondant', 'Keine passenden Einstellungen', 'Eslesen ayar yok'],
    tabAppearance: ['外观与排版', '外觀與排版', 'Appearance', '外観・タイポグラフィ', '외관 및 글꼴', 'Apariencia', 'Apparence', 'Darstellung', 'Gorunum'],
    tabWallpaper: ['背景壁纸', '背景桌布', 'Wallpaper', '壁紙', '배경화면', 'Fondo', 'Fond d ecran', 'Hintergrund', 'Duvar Kagidi'],
    tabWorkspace: ['工作台与效率', '工作台與效率', 'Workspace', 'ワークスペース', '작업 공간', 'Espacio de trabajo', 'Espace de travail', 'Arbeitsbereich', 'Calisma Alani'],
    tabMascot: ['桌面宠物', '桌面寵物', 'Mascot', 'マスコット', '마스코트', 'Mascota', 'Mascotte', 'Maskottchen', 'Maskot'],
    tabAi: ['AI 与语言', 'AI 與語言', 'AI & Language', 'AI・言語', 'AI 및 언어', 'IA e idioma', 'IA et langue', 'KI & Sprache', 'YZ ve Dil'],
    tabSystem: ['系统设置', '系統設定', 'System', 'システム', '시스템', 'Sistema', 'Systeme', 'System', 'Sistem'],
    secVisualInteractive: ['视觉与交互模块', '視覺與互動模組', 'Visual & Interactive', 'ビジュアルと対話機能', '시각 및 상호작용 모듈', 'Visual e interactivo', 'Visuel et interactif', 'Visuell & Interaktiv', 'Gorsel ve Etkilesimli'],
    subVisualInteractive: ['关闭后将从右侧图标栏隐藏并停止加载', '關閉後將從右側圖示欄隱藏並停止載入', 'Disabling hides it from the right rail and stops loading', '無効にすると右レールから非表示になり読み込みを停止します', '비활성화하면 오른쪽 아이콘 레일에서 숨겨지고 로드가 중지됩니다', 'Al desactivar se oculta de la barra derecha y deja de cargarse', 'Desactiver masque l icone a droite et arrete le chargement', 'Deaktivieren blendet die Leiste aus und stoppt das Laden', 'Devre disi birakmak sag cubuktan gizler ve yuklemeyi durdurur'],
    modWpTitle: ['壁纸', '桌布', 'Wallpaper', '壁紙', '배경화면', 'Fondo de pantalla', 'Fond d ecran', 'Hintergrundbild', 'Duvar Kagidi'],
    modWpDesc: ['本地图片与 MP4/WebM 动态背景', '本機圖片與 MP4/WebM 動態背景', 'Local images & live video backdrop', 'ローカル画像・MP4/WebM 動画背景', '로컬 이미지 및 MP4/WebM 배경', 'Imagenes locales y video MP4/WebM', 'Images locales et video MP4/WebM', 'Lokale Bilder & MP4/WebM-Video', 'Yerel gorsel ve MP4/WebM video'],
    modMascotTitle: ['桌面宠物', '桌面寵物', 'Mascot', 'マスコット', '마스코트', 'Mascota', 'Mascotte', 'Maskottchen', 'Maskot'],
    modMascotDesc: ['像素伙伴战队与互动舞台', '像素夥伴戰隊與互動舞台', 'Pixel squad & companion stage', 'ピクセル仲間とステージ', '픽셀 펫 스쿼드 및 스테이지', 'Escuadron pixel y escenario', 'Equipe pixel et scene interactive', 'Pixel-Begleiter & Buhne', 'Piksel ekip ve sahne'],
    modAiTitle: ['AI 与语言', 'AI 與語言', 'AI & Language', 'AI・翻訳・言語', 'AI 및 언어', 'IA y traduccion', 'IA et traduction', 'KI & Sprache', 'YZ ve Dil'],
    modAiDesc: ['思考流翻译与 9 语种界面', '思考流翻譯與 9 語種介面', 'Thought translation & locales', '思考翻訳と 9 言語設定', '사고 번역 및 9개 언어', 'Traduccion y 9 idiomas', 'Traduction et 9 langues', 'Gedankenubersetzung & Sprachen', 'Dusunce cevirisi ve diller'],
    stActive: ['已启用', '已啟用', 'Active', '有効', '활성', 'Activo', 'Actif', 'Aktiv', 'Etkin'],
    stDisabled: ['已停用 · 未加载', '已停用 · 未載入', 'Disabled - Inactive', '無効・未読込', '비활성 · 미로드', 'Desactivado - Inactivo', 'Desactive - Inactif', 'Deaktiviert - Inaktiv', 'Devre disi - Pasif'],
    stHighGpu: ['高 GPU', '高 GPU', 'High GPU', '高 GPU', '높은 GPU', 'GPU alta', 'GPU eleve', 'Hohe GPU', 'Yuksek GPU'],
    secPresets: ['场景预设', '場景預設', 'Quick Presets', 'シーンプリセット', '빠른 프리셋', 'Preajustes', 'Prereglages', 'Schnellprofile', 'Hizli Profiller'],
    presetUltra: ['完整光效', '完整光效', 'Full Visuals', 'フル表現', '전체 효과', 'Visual completo', 'Rendu complet', 'Volle Optik', 'Tam Efektler'],
    presetFocus: ['专注低噪', '專注低噪', 'Focused', 'フォーカス', '집중 모드', 'Enfoque', 'Concentration', 'Fokus', 'Odakli'],
    presetEco: ['极致省电', '極致省電', 'Power Saver', '省電力', '절전 모드', 'Ahorro', 'Economie', 'Energiespar', 'Guc Tasarrufu'],
    secTheme: ['配色与外观', '配色與外觀', 'Theme & Palette', 'テーマと配色', '테마 및 색상', 'Tema y paleta', 'Theme et palette', 'Farbschema', 'Tema ve Renk'],
    lblPalette: ['主题配色', '主題配色', 'Palette', 'カラーパレット', '팔레트', 'Paleta', 'Palette', 'Farbpalette', 'Renk Paleti'],
    optObsidian: ['黑曜石', '黑曜石', 'Obsidian', 'Obsidian', 'Obsidian', 'Obsidian', 'Obsidian', 'Obsidian', 'Obsidian'],
    optWarm: ['暖岩灰', '暖岩灰', 'Warm Stone', 'Warm Stone', 'Warm Stone', 'Piedra calida', 'Pierre chaude', 'Warm Stone', 'Sicak Tas'],
    optHacker: ['极客绿', '極客綠', 'Hacker Green', 'Hacker Green', '해커 그린', 'Verde Hacker', 'Vert Hacker', 'Hacker Grun', 'Hacker Yesili'],
    optSakura: ['樱花粉', '櫻花粉', 'Sakura', 'さくら', '사쿠라', 'Sakura', 'Sakura', 'Sakura', 'Sakura'],
    optCalmWater: ['静水蓝', '靜水藍', 'Calm Water', 'カームウォーター', '고요한 물', 'Agua Calma', 'Eau Calme', 'Stilles Wasser', 'Sakin Su'],
    optHost: ['跟随宿主', '跟隨宿主', 'Host Native', 'ホスト標準', '호스트 기본', 'Nativo del host', 'Natif hote', 'Host-Standard', 'Ana Tema'],
    lblLightPreset: ['浅色质感', '淺色質感', 'Light Preset', 'ライト質感', '라이트 프리셋', 'Estilo claro', 'Style clair', 'Heller Stil', 'Acik Stili'],
    optCrystal: ['水晶通透', '水晶通透', 'Crystal', 'クリスタル', '크리스탈', 'Cristal', 'Cristal', 'Kristall', 'Kristal'],
    optAlabaster: ['雪花石暖白', '雪花石暖白', 'Alabaster', 'アラバスター', '알라바스터', 'Alabastro', 'Albatre', 'Alabaster', 'Alabaster'],
    secHome: ['首页与提示词前缀', '首頁與提示詞前綴', 'Home Screen', 'ホーム画面', '홈 화면', 'Inicio', 'Accueil', 'Startseite', 'Ana Sayfa'],
    lblHomeLayout: ['首页布局', '首頁版面', 'Home Layout', 'ホーム配置', '홈 레이아웃', 'Diseno inicio', 'Mise en page', 'Start-Layout', 'Ana Ekran'],
    optStudio: ['Studio 仪表盘', 'Studio 儀表板', 'Studio', 'Studio', 'Studio', 'Studio', 'Studio', 'Studio', 'Studio'],
    optClassic: ['经典精简', '經典精簡', 'Classic', 'クラシック', '클래식', 'Clasico', 'Classique', 'Klassisch', 'Klasik'],
    optOff: ['关闭', '關閉', 'Off', 'オフ', '끄기', 'Desactivado', 'Desactive', 'Aus', 'Kapali'],
    optOn: ['开启', '開啟', 'On', 'オン', '켜기', 'Activado', 'Active', 'Ein', 'Acik'],
    optAuto: ['自动', '自動', 'Auto', '自動', '자동', 'Auto', 'Auto', 'Auto', 'Otomatik'],
    lblHomePrefix: ['首页终端前缀', '首頁終端前綴', 'Home Prompt Prefix', 'ホームプロンプト接頭辞', '홈 프롬프트 접두사', 'Prefijo de inicio', 'Prefixe d accueil', 'Start-Prompt-Prafix', 'Ana Ekran On Eki'],
    descHomePrefix: ['显示在首页账户名前的文本，留空用默认，只填空格隐藏', '顯示於首頁帳戶名前的文字，留空用預設，僅填空白隱藏', 'Shown before account name on Home; blank=default, spaces=hide', 'ホームのアカウント名前に表示。空で標準、空白のみで非表示', '홈 계정 이름 앞에 표시됩니다. 비움=기본값, 공백만=숨김', 'Antes del nombre en Inicio; vacio=predet., espacios=ocultar', 'Affiche avant le nom sur Accueil; vide=defaut, espaces=masquer', 'Vor Kontonamen auf Start; leer=Standard, Leerzeichen=aus', 'Ana sayfadaki hesap adindan once gorunur; bos=varsayilan'],
    btnReset: ['恢复默认', '恢復預設', 'Reset Default', 'リセット', '기본값 재설정', 'Restablecer', 'Reinitialiser', 'Zurucksetzen', 'Varsayilana Sifirla'],
    secOptics: ['光效与性能', '光效與效能', 'Optics & Performance', '光学とパフォーマンス', '광학 및 성능', 'Optica y rendimiento', 'Optique et performance', 'Optik & Leistung', 'Optik ve Performans'],
    lblDarkAura: ['对话边缘光效', '對話邊緣光效', 'Conversation Aura', '会話オーラ', '대화 오라', 'Aura de chat', 'Aura de chat', 'Chat-Aura', 'Sohbet Aurasi'],
    optSubtle: ['柔和', '柔和', 'Subtle', '控えめ', '은은함', 'Sutil', 'Subtil', 'Dezent', 'Hafif'],
    optBalanced: ['均衡', '均衡', 'Balanced', 'バランス', '균형', 'Equilibrado', 'Equilibre', 'Ausgewogen', 'Dengeli'],
    optVivid: ['浓郁', '濃郁', 'Vivid', '鮮やか', '선명함', 'Vivido', 'Vif', 'Lebhaft', 'Canli'],
    lblDarkAuraStyle: ['光效风格', '光效風格', 'Aura Style', 'オーラ種別', '오라 스타일', 'Estilo aura', 'Style aura', 'Aura-Stil', 'Aura Stili'],
    optPrism: ['棱镜', '稜鏡', 'Prism', 'Prism', '프리즘', 'Prisma', 'Prisme', 'Prisma', 'Prizma'],
    optNeon: ['霓虹', '霓虹', 'Neon', 'Neon', '네온', 'Neon', 'Neon', 'Neon', 'Neon'],
    lblHomeRipple: ['首页波纹矩阵', '首頁波紋矩陣', 'Home Wave Backdrop', 'ホーム波紋背景', '홈 웨이브 배경', 'Onda de fondo', 'Onde de fond', 'Start-Welle', 'Ana Sayfa Dalgasi'],
    lblHomeGlow: ['品牌辉光', '品牌輝光', 'Brand Glow', 'ブランド発光', '브랜드 글로우', 'Brillo de marca', 'Lueur marque', 'Marken-Glanz', 'Marka Pariltisi'],
    lblConvRipple: ['对话区背景波纹', '對話區背景波紋', 'Chat Backdrop Wave', '会話背景ウェーブ', '대화 배경 웨이브', 'Onda en chat', 'Onde dans le chat', 'Chat-Welle', 'Sohbet Dalgasi'],
    optMedium: ['中等', '中等', 'Medium', '標準', '보통', 'Medio', 'Moyen', 'Mittel', 'Orta'],
    optFull: ['完整', '完整', 'Full', 'フル', '전체', 'Completo', 'Complet', 'Voll', 'Tam'],
    lblAccent: ['强调色', '強調色', 'Accent Tone', 'アクセントカラー', '강조 색상', 'Tono de acento', 'Couleur accent', 'Akzentfarbe', 'Vurgu Rengi'],
    optFollow: ['跟随主题', '跟隨主題', 'Follow Theme', 'テーマ連動', '테마 따름', 'Seguir tema', 'Suivre theme', 'Wie Thema', 'Temayi Izle'],
    optCobalt: ['钴蓝', '鈷藍', 'Cobalt', 'コバルト', '코발트', 'Cobalto', 'Cobalt', 'Kobalt', 'Kobalt'],
    optIris: ['鸢尾紫', '鳶尾紫', 'Iris', 'アイリス', '아이리스', 'Iris', 'Iris', 'Iris', 'Iris'],
    optAmber: ['琥珀', '琥珀', 'Amber', 'アンバー', '앰버', 'Ambar', 'Ambre', 'Bernstein', 'Kehribar'],
    optMono: ['单色极简', '單色極簡', 'Mono', 'モノクロ', '모노', 'Mono', 'Mono', 'Mono', 'Mono'],
    lblCorner: ['圆角风格', '圓角風格', 'Corner Style', '角丸スタイル', '모서리 스타일', 'Esquinas', 'Coins', 'Eckenstil', 'Kose Stili'],
    optSharp: ['利落', '俐落', 'Sharp', 'シャープ', '직각', 'Afilado', 'Vif', 'Scharf', 'Keskin'],
    optSoft: ['柔和', '柔和', 'Soft', 'ソフト', '부드러움', 'Suave', 'Doux', 'Weich', 'Yumusak'],
    lblAmbient: ['环境光强度', '環境光強度', 'Ambient Intensity', '環境光強度', '주변광 강도', 'Intensidad ambiental', 'Intensite ambiante', 'Umgebungslicht', 'Ortam Isigi'],
    lblLogoInk: ['徽标着色', '徽標著色', 'Logo Ink', 'ロゴ配色', '로고 색상', 'Tinta de logo', 'Encre du logo', 'Logo-Farbe', 'Logo Rengi'],
    optFg: ['前景色', '前景色', 'Foreground', '前景色', '전경색', 'Primer plano', 'Premier plan', 'Vordergrund', 'On Plan'],
    lblPerfMode: ['性能档位', '效能檔位', 'Performance Tier', 'パフォーマンスモード', '성능 모드', 'Modo rendimiento', 'Performance', 'Leistungsmodus', 'Performans Modu'],
    optPerfEco: ['省电优先', '省電優先', 'Performance', '省負荷', '성능 우선', 'Rendimiento', 'Economie', 'Leistung', 'Performans'],
    optQuality: ['画质优先', '畫質優先', 'Quality', '高品質', '품질 우선', 'Calidad', 'Qualite', 'Qualitat', 'Kalite'],
    lblMotion: ['动画级别', '動畫級別', 'Motion Level', 'モーション', '애니메이션 수준', 'Nivel animacion', 'Niveau mouvement', 'Bewegung', 'Hareket Duzeyi'],
    lblIgnoreRm: ['无视系统减弱动效', '無視系統減弱動效', 'Ignore Reduced Motion', '視差効果低減を無視', '시스템 동작 줄이기 무시', 'Ignorar movimiento reducido', 'Ignorer mouvement reduit', 'Reduzierte Bewegung ignorieren', 'Azaltilmis Hareketi Yoksay'],
    lblFps: ['目标帧率', '目標幀率', 'Target FPS', '目標 FPS', '목표 FPS', 'FPS objetivo', 'IPS cible', 'Ziel-FPS', 'Hedef FPS'],
    secTypo: ['字体与排版', '字體與排版', 'Typography', 'タイポグラフィ', '글꼴 및 타이포그래피', 'Tipografia', 'Typographie', 'Typografie', 'Tipografi'],
    lblChatFont: ['对话字体', '對話字體', 'Chat Font', 'チャットフォント', '대화 글꼴', 'Fuente de chat', 'Police de chat', 'Chat-Schrift', 'Sohbet Yazi Tipi'],
    lblCodeFont: ['代码字体', '程式碼字體', 'Code Font', 'コードフォント', '코드 글꼴', 'Fuente de codigo', 'Police de code', 'Code-Schrift', 'Kod Yazi Tipi'],
    optDefault: ['默认', '預設', 'Default', '標準', '기본값', 'Predeterminado', 'Par defaut', 'Standard', 'Varsayilan'],
    optCustom: ['自定义', '自訂', 'Custom', 'カスタム', '사용자 지정', 'Personalizado', 'Personnalise', 'Benutzerdefiniert', 'Ozel'],
    phChatCustom: ['输入正文字体名称（逗号分隔）', '輸入正文字體名稱（逗號分隔）', 'Font families, comma-separated', 'フォント名（カンマ区切り）', '글꼴 이름 (쉼표 구분)', 'Familias tipograficas separadas por coma', 'Familles de polices, separees par virgules', 'Schriftarten, kommagetrennt', 'Virgulle ayrilmis yazi tipleri'],
    phCodeCustom: ['输入等宽字体名称（逗号分隔）', '輸入等寬字體名稱（逗號分隔）', 'Monospace fonts, comma-separated', '等幅フォント名（カンマ区切り）', '고정폭 글꼴 이름 (쉼표 구분)', 'Fuentes monoespaciadas, separadas por coma', 'Polices a chasse fixe, separees par virgules', 'Festbreitenschrift, kommagetrennt', 'Esit aralikli yazi tipleri'],
    lblLigatures: ['代码连字', '程式碼連字', 'Code Ligatures', 'コードリガチャ', '코드 합자', 'Ligaduras', 'Ligatures', 'Ligaturen', 'Kod Ligaturleri'],
    secComposerTelemetry: ['状态与配额', '狀態與配額', 'Status & Quota', 'ステータスとクォータ', '상태 및 할당량', 'Estado y cuota', 'Statut et quota', 'Status & Kontingent', 'Durum ve Kota'],
    lblTelMod: ['底部遥测胶囊', '底部遙測膠囊', 'Bottom Bar Status', '下部テレメトリバー', '하단 상태 바', 'Barra inferior', 'Barre inferieure', 'Untere Statusleiste', 'Alt Durum Cubugu'],
    lblTelQuota: ['配额显示模式', '配額顯示模式', 'Quota Display', 'クォータ表示', '할당량 표시', 'Vista de cuota', 'Affichage quota', 'Kontingentanzeige', 'Kota Gorunumu'],
    lblTelSpeedCard: ['悬浮速率卡片', '懸浮速率卡片', 'Floating Speed Card', 'フローティング速度カード', '플로팅 속도 카드', 'Tarjeta flotante de velocidad', 'Carte flottante de debit', 'Schwebende Tempokarte', 'Yuzen Hiz Karti'],
    descTelSpeedCard: ['显示实时速率、TTFT 与缓存命中率悬浮卡', '顯示即時速率、TTFT 與快取命中率懸浮卡', 'Show live speed, TTFT, and cache hit rate card', 'リアルタイム速度・TTFT・キャッシュ命中率カードを表示', '실시간 속도, TTFT, 캐시 적중률 카드 표시', 'Mostrar velocidad, TTFT y tasa de cache', 'Afficher debit, TTFT et taux de cache', 'Live-Tempo, TTFT und Cache-Treffer anzeigen', 'Canli hiz, TTFT ve onbellek kartini goster'],
    lblTelMetrics: ['底栏指标项', '底欄指標項', 'Bottom Bar Metrics', '下部バー指標', '하단 바 지표', 'Metricas barra inferior', 'Metriques barre', 'Statusleisten-Metriken', 'Alt Cubuk Metrikleri'],
    descTelMetrics: ['选择底栏与速率卡片显示的指标（至少 1 项）', '選擇底欄與速率卡片顯示的指標（至少 1 項）', 'Select bottom bar and speed card metrics (min 1)', '下部バーと速度カードの指標を選択（最低 1 項目）', '하단 바 및 속도 카드 지표 선택 (최소 1개)', 'Elige metricas para barra y tarjeta (min 1)', 'Choisir les metriques affichees (min 1)', 'Metriken fur Leiste & Karte wahlen (min. 1)', 'Alt cubuk ve kart metriklerini secin (en az 1)'],
    metAuto: ['智能配额', '智慧配額', 'Smart Quota', 'スマート枠', '스마트 할당', 'Cuota inteligente', 'Quota auto', 'Smart-Kontingent', 'Akilli Kota'],
    metFive: ['5h 配额', '5h 配額', '5h Quota', '5h 枠', '5h 할당', 'Cuota 5h', 'Quota 5h', '5h-Kontingent', '5s Kota'],
    metWeek: ['周配额', '週配額', 'Weekly Quota', '週間枠', '주간 할당', 'Cuota semanal', 'Quota hebdo', 'Wochenkontingent', 'Haftalik Kota'],
    metSpeed: ['生成速率', '生成速率', 'Gen Speed', '生成速度', '생성 속도', 'Velocidad', 'Debit', 'Tempo', 'Uretim Hizi'],
    metTtft: ['首字延迟', '首字延遲', 'TTFT', 'TTFT', 'TTFT', 'TTFT', 'TTFT', 'TTFT', 'TTFT'],
    metCache: ['缓存命中', '快取命中', 'Cache Hit', 'キャッシュ', '캐시 적중', 'Cache', 'Cache', 'Cache', 'Onbellek'],
    metTokens: ['令牌数', '權杖數', 'Tokens', 'トークン', '토큰', 'Tokens', 'Jetons', 'Tokens', 'Jetonlar'],
    metContext: ['上下文 %', '上下文 %', 'Context %', 'コンテキスト %', '컨텍스트 %', 'Contexto %', 'Contexte %', 'Kontext %', 'Baglam %'],
    lblTelCardOrder: ['卡片顺序', '卡片順序', 'Card Order', 'カード順序', '카드 순서', 'Orden de tarjetas', 'Ordre des cartes', 'Kartenreihenfolge', 'Kart Sirasi'],
    descTelCardOrder: ['调整遥测浮窗内 3 个区块的显示顺序', '調整遙測浮窗內 3 個區塊的顯示順序', 'Reorder the 3 sections in the telemetry popover', 'テレメトリ内の3セクションの順序を変更', '텔레메트리 팝오버 3개 섹션 순서 변경', 'Reordena las 3 secciones del panel', 'Reorganiser les 3 sections du panneau', 'Reihenfolge der 3 Bereiche andern', 'Telemetri penceresindeki 3 bolumu sirala'],
    ordCtx: ['上下文', '上下文', 'Context', 'コンテキスト', '컨텍스트', 'Contexto', 'Contexte', 'Kontext', 'Baglam'],
    ordPerf: ['速率与性能', '速率與效能', 'Speed & Perf', '速度・性能', '속도 및 성능', 'Velocidad y rend.', 'Debit & Perf', 'Tempo & Leistung', 'Hiz ve Perf'],
    ordQuota: ['配额', '配額', 'Quota', 'クォータ', '할당량', 'Cuota', 'Quota', 'Kontingent', 'Kota'],
    secContextGuard: ['自动压缩守卫', '自動壓縮守衛', 'Auto-Compact Guard', '自動圧縮ガード', '자동 압축 가드', 'Guardia auto-compactar', 'Garde auto-compact', 'Auto-Kompakt-Schutz', 'Oto-Sikistirma Koruyucu'],
    lblContextGuard: ['临近上限自动压缩', '臨近上限自動壓縮', 'Auto-Compact Near Limit', '上限付近で自動圧縮', '한계 근접 시 자동 압축', 'Auto-compactar al limite', 'Auto-compacter pres limite', 'Bei Limit auto-kompaktieren', 'Sinira Yaklasinca Sikistir'],
    lblCompactThreshold: ['压缩触发阈值', '壓縮觸發閾值', 'Compact Threshold', '圧縮しきい値', '압축 임계값', 'Umbral de compactacion', 'Seuil de compactage', 'Kompakt-Schwelle', 'Sikistirma Esigi'],
    lblTelContextMode: ['默认上下文视图', '預設上下文檢視', 'Default Context View', 'コンテキスト表示', '기본 컨텍스트 보기', 'Vista de contexto', 'Vue du contexte', 'Kontextansicht', 'Baglam Gorunumu'],
    optVial: ['试管 (Vial)', '試管 (Vial)', 'Vial', '試験管 (Vial)', '시험관 (Vial)', 'Tubo (Vial)', 'Fiole (Vial)', 'Gefaess (Vial)', 'Tup (Vial)'],
    optBar: ['进度条 (Bar)', '進度條 (Bar)', 'Bar', 'バー (Bar)', '막대 (Bar)', 'Barra (Bar)', 'Barre (Bar)', 'Balken (Bar)', 'Cubuk (Bar)'],
    lblTelAutoCompact: ['自动压缩 (/compact)', '自動壓縮 (/compact)', 'Auto-Compact (/compact)', '自動圧縮 (/compact)', '자동 압축 (/compact)', 'Auto-compactar (/compact)', 'Auto-compacter (/compact)', 'Auto-Kompakt (/compact)', 'Otomatik Sikistir (/compact)'],
    optCompact: ['精简', '精簡', 'Compact', 'コンパクト', '간략히', 'Compacto', 'Compact', 'Kompakt', 'Kompakt'],
    optBoth: ['5h + 周额度', '5h + 週額度', '5h + Weekly', '5h + 週間', '5h + 주간', '5h + Semanal', '5h + Hebdo', '5h + Woche', '5s + Haftalik'],
    lblEffortMod: ['推理力度滑块', '推理力度滑塊', 'Reasoning Effort Slider', '推論強さスライダー', '추론 강도 슬라이더', 'Control de esfuerzo', 'Curseur d effort', 'Denkaufwand-Regler', 'Akil Yurutme Surgu'],
    lblEffortMem: ['记忆每模型力度', '記憶每模型力度', 'Remember Effort per Model', 'モデル別強さを記憶', '모델별 강도 기억', 'Recordar por modelo', 'Memoriser par modele', 'Pro Modell merken', 'Model Basina Hatirla'],
    lblPeriodic: ['元素周期表选模器', '元素週期表選模器', 'Periodic Model Picker', '周期表モデルピッカー', '주기율표 모델 선택기', 'Selector periodico', 'Selecteur periodique', 'Perioden-Auswahl', 'Periyodik Secici'],
    optStandard: ['2D 轻量', '2D 輕量', '2D Standard', '2D 標準', '2D 표준', '2D estandar', '2D standard', '2D Standard', '2D Standart'],
    optKeyboard3d: ['3D 键盘', '3D 鍵盤', '3D Keyboard', '3D キーボード', '3D 키보드', 'Teclado 3D', 'Clavier 3D', '3D-Tastatur', '3D Klavye'],
    secComposerSidebar: ['输入区与侧边栏', '輸入區與側邊欄', 'Composer & Sidebar', '入力欄とサイドバー', '입력창 및 사이드바', 'Redactor y barra', 'Saisie et barre laterale', 'Eingabe & Seitenleiste', 'Duzenleyici ve Yan Cubuk'],
    lblComposer: ['优化输入框', '優化輸入框', 'Composer Restyle', '入力欄スタイル刷新', '입력창 스타일 개선', 'Estilo de editor', 'Style de saisie', 'Eingabe-Stil', 'Duzenleyici Stili'],
    lblPlaceholder: ['提示词占位风格', '提示詞佔位風格', 'Placeholder Style', 'プレースホルダー形式', '자리 표시자 스타일', 'Estilo marcador', 'Style texte indicatif', 'Platzhalter-Stil', 'Yer Tutucu Stili'],
    lblSmoothCaret: ['平滑光标', '平滑游標', 'Smooth Caret', 'スムーズキャレット', '부드러운 커서', 'Cursor fluido', 'Curseur fluide', 'Weicher Cursor', 'Akici Imlec'],
    lblScrollBottom: ['回到底部动效', '回到底部動效', 'Scroll-to-Bottom Motion', '最下部スクロール演出', '맨 아래로 이동 모션', 'Desplazamiento al fondo', 'Defilement vers le bas', 'Unten-Scroll-Effekt', 'Alta Kaydirma Hareketi'],
    optSmooth: ['平滑', '平滑', 'Smooth', 'スムーズ', '부드럽게', 'Suave', 'Fluide', 'Weich', 'Akici'],
    optInstant: ['瞬间', '瞬間', 'Instant', '瞬間', '즉시', 'Instantaneo', 'Instantane', 'Sofort', 'Anlik'],
    lblContextMenu: ['右键菜单与 /btw', '右鍵選單與 /btw', 'Context Menu & /btw', '右クリック・/btw', '컨텍스트 메뉴 · /btw', 'Menu contextual y /btw', 'Menu contextuel /btw', 'Kontextmenu & /btw', 'Sag Tik & /btw'],
    lblSidebar: ['优化侧边栏', '優化側邊欄', 'Sidebar Restyle', 'サイドバー装飾', '사이드바 스타일', 'Estilo barra lateral', 'Style barre laterale', 'Seitenleisten-Stil', 'Yan Cubuk Stili'],
    lblSidebarCompact: ['紧凑侧栏', '緊湊側欄', 'Compact Sidebar', 'コンパクトサイドバー', '컴팩트 사이드바', 'Barra compacta', 'Barre compacte', 'Kompakte Leiste', 'Kompakt Yan Cubuk'],
    lblSidebarFold: ['可折叠分组', '可摺疊分組', 'Collapsible Nav Groups', 'ナビ折畳み', '탐색 접기', 'Grupos plegables', 'Groupes pliables', 'Klappbare Gruppen', 'Daraltilabilir Gruplar'],
    lblPartitions: ['项目三级分区', '專案三級分區', 'Project Partitions', 'プロジェクト階層パーティション', '프로젝트 3단 분할', 'Particiones de proyecto', 'Partitions de projet', 'Projekt-Partitionen', 'Proje Bolumleri'],
    lblSidebarStudio: ['侧栏独立助手', '側欄獨立助手', 'Sidebar Studio', 'サイドバースタジオ', '사이드바 스튜디오', 'Sidebar Studio', 'Sidebar Studio', 'Sidebar Studio', 'Yan Cubuk Studyosu'],
    lblOmni: ['Omni 文件预览', 'Omni 檔案預覽', 'Omni File Viewer', 'Omni ファイルビューア', 'Omni 파일 뷰어', 'Visor Omni', 'Visionneuse Omni', 'Omni-Dateiansicht', 'Omni Dosya Goruntuleyici'],
    lblLinkTarget: ['链接打开方式', '連結開啟方式', 'Link Target', 'リンクの開き方', '링크 열기 방식', 'Destino de enlaces', 'Ouverture des liens', 'Link-Ziel', 'Baglanti Hedefi'],
    optBuiltin: ['内置预览', '內建預覽', 'Built-in Preview', '内蔵プレビュー', '내장 미리보기', 'Vista integrada', 'Apercu integre', 'Interne Vorschau', 'Dahili Onizleme'],
    optExternal: ['外部打开', '外部開啟', 'External', '外部で開く', '외부에서 열기', 'Externo', 'Externe', 'Extern', 'Harici'],
    secMascotCfg: ['像素伙伴编制', '像素夥伴編制', 'Mascot Roster', 'マスコット編成', '마스코트 구성', 'Escuadron de mascotas', 'Composition mascotte', 'Maskottchen-Team', 'Maskot Kadrosu'],
    lblMascotPreset: ['快捷编制', '快捷編制', 'Roster Preset', 'プリセット編成', '프리셋 구성', 'Preajuste equipo', 'Prereglage equipe', 'Team-Profil', 'Kadro Profili'],
    optCrab: ['经典双宠', '經典雙寵', 'Crab + Cat', 'カニ + ネコ', '게 + 고양이', 'Cangrejo + Gato', 'Crabe + Chat', 'Krabbe + Katze', 'Yengec + Kedi'],
    optMinis: ['双宠 + 小蟹群', '雙寵 + 小蟹群', 'Crab + Cat + Minis', '双子 + ミニ', '듀얼 + 미니', 'Dual + Minis', 'Duo + Minis', 'Duo + Minis', 'Ikili + Minikler'],
    optQuad: ['四神兽全员', '四神獸全員', 'All 4 Squad', '4 匹フル編成', '4종 전체 스쿼드', 'Escuadron de 4', 'Equipe de 4', 'Alle 4 Gefarten', '4lu Ekip'],
    optQuadMinis: ['四神兽 + 小蟹群', '四神獸 + 小蟹群', 'All 4 + Minis', '全員 + ミニ群', '전체 + 미니', '4 + Minis', '4 + Minis', 'Alle 4 + Minis', '4lu + Minikler'],
    lblCrab: ['螃蟹', '螃蟹', 'Crab', 'カニ', '게', 'Cangrejo', 'Crabe', 'Krabbe', 'Yengec'],
    lblCat: ['紫猫', '紫貓', 'Cat', 'ネコ', '고양이', 'Gato', 'Chat', 'Katze', 'Kedi'],
    lblDragon: ['冰龙', '冰龍', 'Dragon', 'ドラゴン', '드래곤', 'Dragon', 'Dragon', 'Drache', 'Ejderha'],
    lblWhale: ['蓝鲸', '藍鯨', 'Whale', 'クジラ', '고래', 'Ballena', 'Baleine', 'Wal', 'Balina'],
    lblMinis: ['伴行小蟹', '伴行小蟹', 'Mini Crabs', 'ミニカニ群', '미니 게', 'Mini cangrejos', 'Mini crabes', 'Mini-Krabben', 'Mini Yengecler'],
    secLangThought: ['界面语言与思考翻译', '介面語言與思考翻譯', 'Language & Thought Translation', '言語とインライン思考翻訳', '언어 및 사고 번역', 'Idioma y traduccion de pensamiento', 'Langue et traduction de pensee', 'Sprache & Gedankenubersetzung', 'Dil ve Dusunce Cevirisi'],
    lblLang: ['界面语言', '介面語言', 'Interface Language', '表示言語', '인터페이스 언어', 'Idioma interfaz', 'Langue interface', 'Sprache', 'Arayuz Dili'],
    lblHostI18n: ['宿主汉化 / 本地化', '宿主本地化', 'Host UI Localization', 'ホスト UI ローカライズ', '호스트 UI 현지화', 'Localizacion host', 'Localisation hote', 'Host-Lokalisierung', 'Ana Arayuz Yerellestirme'],
    lblThought: ['思考过程翻译', '思考過程翻譯', 'Thought Translation', '思考ストリーム翻訳', '사고 흐름 번역', 'Traduccion de pensamiento', 'Traduction de reflexion', 'Gedankenubersetzung', 'Dusunce Cevirisi'],
    optMachine: ['本地词库极速', '本地詞庫極速', 'Machine', '高速機械', '기계 번역', 'Maquina', 'Automatique', 'Maschinell', 'Makine'],
    optAi: ['AI 流式', 'AI 流式', 'AI Stream', 'AI ストリーム', 'AI 스트리밍', 'IA streaming', 'IA temps reel', 'KI-Stream', 'YZ Akis'],
    lblThoughtTrigger: ['翻译触发时机', '翻譯觸發時機', 'Translation Trigger', '翻訳トリガー', '번역 시점', 'Disparador', 'Declencheur', 'Ausloser', 'Tetikleyici'],
    optPreload: ['实时流式', '即時流式', 'Preload Live', '常時リアルタイム', '실시간 미리 번역', 'En vivo', 'En direct', 'Live vorab', 'Canli On'],
    optExpand: ['展开时', '展開時', 'On Expand', '展開時のみ', '펼칠 때만', 'Al expandir', 'A l ouverture', 'Beim Aufklappen', 'Acilinca'],
    lblThoughtView: ['译文展示', '譯文展示', 'Display Mode', '表示モード', '표시 방식', 'Modo de vista', 'Mode affichage', 'Anzeigemodus', 'Gorunum Modu'],
    optImmersive: ['沉浸单语', '沉浸單語', 'Immersive', '没入単一', '단일 번역', 'Inmersivo', 'Immersif', 'Immersiv', 'Tek Dil'],
    optBilingual: ['双语对照', '雙語對照', 'Bilingual', 'バイリンガル並記', '이중 언어', 'Bilingue', 'Bilingue', 'Zweisprachig', 'Iki Dilli'],
    secSysBackup: ['守护与配置备份', '守護與配置備份', 'System & Config Backup', 'システムと設定バックアップ', '시스템 및 설정 백업', 'Sistema y respaldo', 'Systeme et sauvegarde', 'System & Sicherung', 'Sistem ve Yedek'],
    lblAutoArchive: ['退出时自动轻量归档', '退出時自動輕量歸檔', 'Auto-Archive on Exit', '終了時自動アーカイブ', '종료 시 자동 아카이브', 'Auto-archivar al salir', 'Archivage auto a la sortie', 'Auto-Archiv bei Beenden', 'Cikista Oto-Arsiv'],
    btnExport: ['导出安全配置 JSON', '匯出安全配置 JSON', 'Export Safe Config', '安全設定を書き出す', '안전 설정 내보내기', 'Exportar configuracion', 'Exporter config sure', 'Sichere Konfig exportieren', 'Guvenli Ayari Disa Aktar'],
    btnResetAll: ['全部恢复默认', '全部恢復預設', 'Reset All Defaults', 'すべて初期化', '전체 기본값 초기화', 'Restablecer todo', 'Tout reinitialiser', 'Alles zurucksetzen', 'Tumunu Sifirla'],
    btnResetConfirm: ['再次点击确认重置', '再次點擊確認重置', 'Click again to confirm', 'もう一度クリックで確定', '다시 클릭하여 확인', 'Clic de nuevo para confirmar', 'Cliquer pour confirmer', 'Erneut klicken zum Bestatigen', 'Onaylamak icin tekrar tiklayin'],
    msgExported: ['已导出安全配置（无密钥）', '已匯出安全配置（無金鑰）', 'Safe config exported (no API keys)', '安全な設定をエクスポートしました', '안전 설정을 내보냈습니다', 'Configuracion exportada (sin claves)', 'Config exportee (sans cles)', 'Sichere Konfig exportiert', 'Guvenli ayar disa aktarildi'],
    secAbout: ['关于 EFRA CUSTOM UI', '關於 EFRA CUSTOM UI', 'About EFRA CUSTOM UI', 'EFRA CUSTOM UI について', 'EFRA CUSTOM UI 정보', 'Acerca de EFRA CUSTOM UI', 'A propos d EFRA CUSTOM UI', 'Uber EFRA CUSTOM UI', 'EFRA CUSTOM UI Hakkinda'],
    aboutDesc: ['基于 RMvdesi/obsidian-prism (GPL-3.0-only) · 作者：EFRA (@efracode)', '基於 RMvdesi/obsidian-prism (GPL-3.0-only) · 作者：EFRA (@efracode)', 'Author: EFRA (@efracode) - Based on RMvdesi/obsidian-prism (GPL-3.0-only)', 'Author: EFRA (@efracode) · RMvdesi/obsidian-prism (GPL-3.0-only) 準拠', '작성자: EFRA (@efracode) · RMvdesi/obsidian-prism (GPL-3.0-only) 기반', 'Autor: EFRA (@efracode) - Basado en RMvdesi/obsidian-prism (GPL-3.0-only)', 'Auteur: EFRA (@efracode) - Base sur RMvdesi/obsidian-prism (GPL-3.0-only)', 'Autor: EFRA (@efracode) - Basiert auf RMvdesi/obsidian-prism (GPL-3.0-only)', 'Yazar: EFRA (@efracode) - RMvdesi/obsidian-prism (GPL-3.0-only) tabanli'],
    wpHintOffline: ['守护进程离线，无法读取本机壁纸服务', '守護行程離線，無法讀取本機桌布服務', 'Background daemon offline; local wallpaper service unavailable', 'デーモンがオフラインのため壁紙サービスを利用できません', '백그라운드 데몬 오프라인으로 배경화면 서비스를 사용할 수 없습니다', 'Demonio sin conexion; servicio local no disponible', 'Demon hors ligne; service fond indisponible', 'Hintergrunddienst offline; Dienst nicht verfugbar', 'Arka plan servisi cevrimdisi'],
    wpEnable: ['启用背景壁纸', '啟用背景桌布', 'Enable Wallpaper', '壁紙を有効化', '배경화면 사용', 'Activar fondo', 'Activer fond d ecran', 'Hintergrund aktivieren', 'Duvar Kagidini Ac'],
    wpPick: ['选择图片 / 视频', '選擇圖片 / 影片', 'Choose Image / Video', '画像 / 動画を選択', '이미지 / 동영상 선택', 'Elegir imagen / video', 'Choisir image / video', 'Bild / Video wahlen', 'Gorsel / Video Sec'],
    wpApply: ['应用', '套用', 'Apply', '適用', '적용', 'Aplicar', 'Appliquer', 'Anwenden', 'Uygula'],
    wpClear: ['清除', '清除', 'Clear', 'クリア', '지우기', 'Limpiar', 'Effacer', 'Leeren', 'Temizle'],
    wpPathPh: ['本地图片或 MP4/WebM 绝对路径…', '本機圖片或 MP4/WebM 絕對路徑…', 'Absolute path to local image or MP4/WebM...', '画像または MP4/WebM の絶対パス...', '로컬 이미지/MP4/WebM 절대 경로...', 'Ruta absoluta a imagen o MP4/WebM...', 'Chemin absolu vers image ou MP4/WebM...', 'Absoluter Pfad zu Bild oder MP4/WebM...', 'Yerel gorsel/video tam yolu...'],
    wpOpacity: ['壁纸透明度', '桌布透明度', 'Opacity', '不透明度', '불투명도', 'Opacidad', 'Opacite', 'Deckkraft', 'Opaklik'],
    wpBlur: ['高斯模糊', '高斯模糊', 'Blur', 'ぼかし量', '블러', 'Desenfoque', 'Flou', 'Unscharfe', 'Bulaniklastirma'],
    wpDim: ['护眼遮罩', '護眼遮罩', 'Eye-Care Dim', '暗幕オーバーレイ', '화면 어둡게', 'Atenuacion', 'Assombrissement', 'Abdunklung', 'Karartma'],
    wpScrim: ['对话区蒙版', '對話區遮罩', 'Chat Scrim', 'チャット背景マスク', '대화 영역 마스크', 'Velo de chat', 'Voile du chat', 'Chat-Maske', 'Sohbet Perdesi'],
    wpFit: ['铺满模式', '鋪滿模式', 'Fit Mode', '表示モード', '맞춤 모드', 'Ajuste', 'Ajustement', 'Anpassung', 'Sigdirma'],
    wpCover: ['铺满裁切', '鋪滿裁切', 'Cover', '画面いっぱい', '채우기', 'Cubrir', 'Couvrir', 'Fullen', 'Kapla'],
    wpContain: ['完整居中', '完整置中', 'Contain', '全体表示', '전체 맞춤', 'Contener', 'Contenir', 'Einpassen', 'Sigdir'],
    wpPauseBlur: ['失焦暂停视频', '失焦暫停影片', 'Pause Video on Blur', '非アクティブ時に停止', '포커스 해제 시 일시정지', 'Pausar al perder foco', 'Pause hors focus', 'Bei Fokusverlust pausieren', 'Odak Kaybinda Duraklat'],
  };

  function getDockStrings(lang, doc, win) {
    const l = normalizeLang(lang, doc, win);
    const col = IDX[l] ?? 2;
    const out = { _lang: l };
    for (const k of Object.keys(T)) out[k] = T[k][col] ?? T[k][2];
    return out;
  }

  const api = { LOCALES, TABLE: T, normalizeLang, getDockStrings };
  G.__agPrismDockI18n = api;
  if (typeof window !== 'undefined') window.__agPrismDockI18n = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
