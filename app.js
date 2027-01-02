(() => {
  const DATA = window.NIHONGO_DATA;
  const ANIME = window.NIHONGO_ANIME || { ranks: [], senseiQuotes: [], phrases: [], sfx: [], builders: {} };
  const MANGA = window.NIHONGO_MANGA || { episodes: [], contractions: [], roles: [] };
  const GRAMMAR_DB = Array.isArray(window.NIHONGO_GRAMMAR_DB) ? window.NIHONGO_GRAMMAR_DB : [];
  const THEORY = window.NIHONGO_THEORY || { verbGroups: [], allVerbForms: [], adjectives: [], counters: [] };
  const STORE_KEY = "nihongo_lab_state_v2";

  const defaultState = {
    theme: "light",
    accent: "rose",
    motionLevel: "lively",
    view: "dashboard",
    mentor: "yuu",
    audioEnabled: false,
    voices: { yuu: "", mai: "" },
    activeLessonId: null,
    activeGrammarId: null,
    xp: 0,
    lessonsDone: {},
    grammarDone: {},
    kanjiLearned: {},
    readingsDone: {},
    vocabKnown: {},
    animeLearned: {},
    kanaTab: "hiragana",
    kanaSub: "basic",
    showRomaji: true,
    kanjiFilter: "ALL",
    grammarFilter: "ALL",
    readingFilter: "ALL",
    animeFilter: "ALL",
    showFurigana: true,
    lessonsCollapsed: { "0": true, "N5": true, "N4": true, "N3": true, "N2": true, "N1": true },
    lessonsCollapseV34: true,
    fcDeck: "vocab",
    fcFilter: "ALL",
    fcIndex: 0,
    fcFlipped: false
  };

  let state = { ...defaultState };
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || localStorage.getItem("nihongo_lab_state_v1") || "{}");
    const nextCollapsed = saved.lessonsCollapseV34
      ? { ...defaultState.lessonsCollapsed, ...(saved.lessonsCollapsed || {}) }
      : { "0": true, "N5": true, "N4": true, "N3": true, "N2": true, "N1": true };
    state = {
      ...defaultState,
      ...saved,
      lessonsCollapsed: nextCollapsed,
      lessonsCollapseV34: true
    };
  } catch {}

  const save = () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
    updateRankUI();
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const ICO = {
    sound: `<svg class="ico-inline" viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
    play: `<svg class="ico-inline" viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
    check: `<svg class="ico-inline" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>`,
    chevron: `<svg class="ico-inline lg-chevron" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>`,
    translate: `<svg class="ico-inline" viewBox="0 0 24 24"><path d="M5 8l6 6"/><path d="M4 14l6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="M22 22l-5-10-5 10"/><path d="M14 18h6"/></svg>`,
    notes: `<svg class="ico-inline" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`
  };


  // Smart natural Japanese TTS with per-mentor voice selection
  let jaVoices = [];
  function loadJaVoices() {
    if (!("speechSynthesis" in window)) return [];
    const all = window.speechSynthesis.getVoices() || [];
    jaVoices = all.filter((v) => /^ja(-|_|$)/i.test(v.lang));
    return jaVoices;
  }
  if ("speechSynthesis" in window) {
    loadJaVoices();
    window.speechSynthesis.onvoiceschanged = () => loadJaVoices();
  }

  function scoreVoice(v, mentorId) {
    const n = (v.name + " " + v.voiceURI).toLowerCase();
    let s = 0;
    if (/natural|neural|online|premium|enhanced|siri|wavenet/.test(n)) s += 100;
    if (/google/.test(n)) s += 45;
    if (/kyoko|otoya|nanami|keita|o-ren|hattori|haruka|ayumi|daichi|aoi/.test(n)) s += 30;
    const isMale = /otoya|keita|hattori|ichiro|daichi|naoki|reed|rocko|eddy|grandpa|male/.test(n);
    const isFemale = /kyoko|nanami|o-ren|haruka|ayumi|aoi|mayu|shiori|sandy|shelley|flo|grandma|female/.test(n);
    if (mentorId === "yuu" && isMale) s += 40;
    if (mentorId === "mai" && isFemale) s += 40;
    if (mentorId === "yuu" && isFemale) s -= 15;
    if (mentorId === "mai" && isMale) s -= 15;
    return s;
  }

  function getVoiceForMentor(mentorId = state.mentor || "yuu") {
    const voices = jaVoices.length ? jaVoices : loadJaVoices();
    if (!voices.length) return null;
    const saved = state.voices && state.voices[mentorId];
    if (saved) {
      const exact = voices.find((v) => v.name === saved);
      if (exact) return exact;
    }
    return [...voices].sort((a, b) => scoreVoice(b, mentorId) - scoreVoice(a, mentorId))[0];
  }

  function createUtterance(text, mentorId = state.mentor || "yuu") {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "ja-JP";
    const voice = getVoiceForMentor(mentorId);
    if (voice) u.voice = voice;
    if (mentorId === "yuu") {
      u.pitch = 0.90;
      u.rate = 0.95;
    } else {
      u.pitch = 1.04;
      u.rate = 0.91;
    }
    return u;
  }

  // Lightweight pre-rendered MP3 audio clips for mentor phrases (works on all devices)
  const AUDIO_CLIPS = {
    "迷うな。まず声に出して読め。": "assets/audio/yuu_1.mp3",
    "悪くないな。その調子で行くぞ。": "assets/audio/yuu_2.mp3",
    "毎日十分でも、それが一番強い。": "assets/audio/yuu_3.mp3",
    "焦らなくていい。言葉の空気を感じてみて。": "assets/audio/mai_1.mp3",
    "いい集中力ね。次の話へ進みましょう。": "assets/audio/mai_2.mp3",
    "間違いは、ちゃんと前に進んでいる証拠よ。": "assets/audio/mai_3.mp3"
  };
  let activeAudio = null;

  function speak(text, mentorId = state.mentor || "yuu") {
    if (!state.audioEnabled) return;
    if (activeAudio) {
      activeAudio.pause();
      activeAudio = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    const clip = AUDIO_CLIPS[text];
    if (clip) {
      const a = new Audio(clip + "?v=8.3");
      activeAudio = a;
      a.play().catch(() => {
        if ("speechSynthesis" in window) window.speechSynthesis.speak(createUtterance(text, mentorId));
      });
      return;
    }
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.speak(createUtterance(text, mentorId));
  }

  function speakSequence(list, mentorId = state.mentor || "yuu") {
    if (!("speechSynthesis" in window) || !list.length) return;
    window.speechSynthesis.cancel();
    list.forEach((txt) => window.speechSynthesis.speak(createUtterance(txt, mentorId)));
  }

  function openVoiceModal() {
    const voices = loadJaVoices();
    const curM = state.mentor || "yuu";
    const mName = curM === "yuu" ? "Юу (ユウ先生)" : "Маи (マイ先生)";
    const chosen = getVoiceForMentor(curM);
    openModal(`
      <h2 style="margin:0 0 10px;font-family:var(--font-serif);">Настройки</h2>
      <div style="padding:12px 14px;border-radius:10px;background:var(--surface-alt);margin-bottom:12px;">
        <div style="font-size:13px;font-weight:700;margin-bottom:8px;">Цвет акцента</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="chip ${state.accent !== "indigo" ? "active" : ""}" data-set-accent="rose">Приглушённый розовый</button>
          <button type="button" class="chip ${state.accent === "indigo" ? "active" : ""}" data-set-accent="indigo">Сумеречный индиго</button>
        </div>
        <div style="font-size:11.5px;color:var(--text-muted);margin-top:6px;">Фон и карточки всегда остаются нейтральными без розового оттенка.</div>
      </div>
      <div style="padding:12px 14px;border-radius:10px;background:var(--surface-alt);margin-bottom:12px;">
        <div style="font-size:13px;font-weight:700;margin-bottom:8px;">Анимации</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="chip ${state.motionLevel === "lively" || !state.motionLevel ? "active" : ""}" data-set-motion="lively">Поживее</button>
          <button type="button" class="chip ${state.motionLevel === "soft" ? "active" : ""}" data-set-motion="soft">Спокойные</button>
          <button type="button" class="chip ${state.motionLevel === "off" ? "active" : ""}" data-set-motion="off">Минимум</button>
        </div>
      </div>
      <label style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:10px;background:var(--surface-alt);margin-bottom:12px;cursor:pointer;">
        <span><strong>Показывать фуригану</strong><br><small style="color:var(--text-muted);">При скрытии чтение видно при наведении на слово</small></span>
        <input type="checkbox" id="furiganaModalCheck" ${state.showFurigana ? "checked" : ""} style="width:20px;height:20px;accent-color:var(--rose);" />
      </label>
      <label style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:10px;background:var(--surface-alt);margin-bottom:14px;cursor:pointer;">
        <span><strong>Включить озвучку</strong><br><small style="color:var(--text-muted);">Когда выключена, кнопки звука скрываются</small></span>
        <input type="checkbox" id="audioEnabledCheck" ${state.audioEnabled ? "checked" : ""} style="width:20px;height:20px;accent-color:var(--rose);" />
      </label>
      <p style="margin:0 0 14px;font-size:13.5px;color:var(--text-muted);">
        Выбери самый натуральный японский голос из доступных в твоём браузере. Настройка сохраняется отдельно для Юу и Маи.
      </p>
      <div style="font-size:12.5px;font-weight:700;color:var(--vermilion);margin-bottom:6px;">Сейчас выбран: ${mName}</div>
      ${voices.length ? `
        <select id="voiceSelect" style="width:100%;padding:10px 12px;border-radius:9px;border:1px solid var(--border-strong);background:var(--surface-alt);color:var(--text);font:inherit;margin-bottom:12px;">
          <option value="">Авто (лучший натуральный)</option>
          ${voices.map((v) => `<option value="${v.name}" ${(state.voices && state.voices[curM] === v.name) ? "selected" : ""}>${v.name} (${v.lang})</option>`).join("")}
        </select>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn-primary" id="testVoiceBtn">${ICO.sound} Проверить голос</button>
          <button class="btn-subtle" id="saveVoiceBtn">Сохранить</button>
        </div>
        <div style="font-size:12px;color:var(--text-muted);margin-top:12px;">
          Активный сейчас: <strong>${chosen ? chosen.name : "—"}</strong><br>
          Совет: самые живые встроенные голоса есть в <strong>Microsoft Edge</strong> (<em>Keita / Nanami Online Natural</em>) и на <strong>macOS / iOS</strong> (расширенные <em>Otoya / Kyoko</em> в Настройках → Универсальный доступ → Чтение вслух).
        </div>
      ` : `<div class="card" style="box-shadow:none;">Японские голоса не найдены в этом браузере. Попробуй Chrome, Safari или Edge.</div>`}
      <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <span style="font-size:12px;color:var(--text-muted);">Сброс всех отметок и опыта</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${resetConfirmArmed
            ? `<button type="button" class="btn-subtle" id="cancelResetBtn">Отмена</button><button type="button" class="btn-primary" style="background:#b84a55;border-color:#b84a55;" id="confirmResetAllBtn">Точно сбросить?</button>`
            : `<button type="button" class="btn-subtle" id="armResetAllBtn" style="color:#b84a55;border-color:rgba(184,74,85,0.4);">Сбросить прогресс</button>`}
        </div>
      </div>
      <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
          <div>
            <div style="font-size:13px;font-weight:700;">Обновления и версия</div>
            <div style="font-size:12px;color:var(--text-muted);">Текущая: <strong>v${APP_VERSION}</strong> — ${(CHANGELOG.find((c) => c.ver === APP_VERSION) || CHANGELOG[0] || {}).note || ""}</div>
          </div>
          <button type="button" class="btn-subtle" id="checkUpdateBtn" style="padding:6px 11px;font-size:12px;">Проверить</button>
        </div>
        <div id="updateCheckStatus" style="font-size:11.8px;color:var(--text-muted);margin-bottom:8px;display:none;"></div>
        <details class="reveal-box">
          <summary class="reveal-summary" style="padding:7px 11px;font-size:12.5px;">
            <span class="reveal-label">История изменений</span>
            ${ICO.chevron}
          </summary>
          <div class="reveal-body changelog-list">
            ${CHANGELOG.map((item) => `
              <div class="changelog-item">
                <div class="changelog-head">
                  <span class="lg-badge" style="font-size:10px;padding:2px 6px;">v${item.ver}</span>
                  <span style="font-size:11px;color:var(--text-muted);">${item.date}</span>
                </div>
                <div style="font-size:12.5px;color:var(--text);margin-top:3px;line-height:1.45;">${item.note}</div>
              </div>
            `).join("")}
          </div>
        </details>
      </div>
    `);
  }

  const CHANGELOG = [
    { ver: "0.26.1", date: "2 янв", note: "100% связка уроков с разделом «Грамматика»: привязаны все оставшиеся 20 уроков N2 (n2-1..n2-12) и N1 (n1-1..n1-8) к их карточкам грамматики (0 битых ссылок)." },
    { ver: "0.26.0", date: "2 янв", note: "+6 новых полноценных уроков (всего 126: во всех уровнях N5–N1 минимум по 24 урока!) — с диалогами Юу и Маи с полной фуриганой, словарём, квизами и ссылками на грамматику." },
    { ver: "0.25.0", date: "2 янв", note: "Большое обновление раздела «Теория»: 24 формы глаголов, 35 уникальных счётных суффиксов (убраны дубли), 22 частицы, новые вкладки «Кэйго и стили» и «Местоимения», а также перекрёстные ссылки прямо на уроки и грамматику." },
    { ver: "0.24.0", date: "31 дек", note: "Все кандзи на сайте теперь кликабельны! Нажми на любой иероглиф в уроках, диалогах, словарях, текстах, грамматике, аниме или манге — откроется карточка с порядком черт, чтениями, значением и примерами." },
    { ver: "0.23.2", date: "31 дек", note: "Критический фикс: исправлено открытие ВСЕХ 300 карточек грамматики (в том числе из блока «Грамматика этого урока» — убран ReferenceError из-за лишнего блока d.scheme). Также улучшен однопроходный автопарсер фуриганы в диалогах (без вложенных тегов)." },
    { ver: "0.23.1", date: "31 дек", note: "Добавлена фуригана (<ruby>) во все диалоги уроков, включая самый первый урок N5 (俺 おれ, 君 きみ, 名前 なまえ и т. д.). Автоподпись иероглифов подчиняется переключателю фуриганы и подсказке при наведении, а озвучка читает чистый текст без дублирования чтений." },
    { ver: "0.23.0", date: "31 дек", note: "Рубеж 300 правил грамматики! +16 карточек (всего 300), +5 новых уроков (всего 120) и +8 объёмных текстов и диалогов (всего 108)." },
    { ver: "0.22.0", date: "31 дек", note: "Рубеж 100 текстов! +9 правил грамматики (всего 284), +5 уроков (всего 115) и +10 новых текстов и диалогов включая юбилейный 100-й (всего 100)." },
    { ver: "0.21.0", date: "31 дек", note: "Во всех уровнях N5–N1 теперь минимум по 20 уроков! +10 правил грамматики (всего 275), +5 уроков (всего 110) и +6 объёмных текстов и диалогов (всего 90)." },
    { ver: "0.20.0", date: "31 дек", note: "Новая волна контента: +10 правил грамматики (всего 265), +5 уроков (N4/N3/N2 ровно по 20, всего 105) и +6 объёмных текстов и диалогов (всего 84)." },
    { ver: "0.19.1", date: "30 дек", note: "Исправлено описание текущей версии в настройках — теперь всегда подтягивается актуальная запись из истории изменений." },
    { ver: "0.19.0", date: "30 дек", note: "Рубеж 100 уроков! +10 правил грамматики (всего 255), +6 новых уроков включая юбилейный 100-й (всего 100) и +6 объёмных текстов и диалогов (всего 78)." },
    { ver: "0.18.0", date: "30 дек", note: "Новая волна контента: +12 подробных правил грамматики N4–N1 (всего 245), +6 новых уроков N3–N1 (всего 94) и +6 объёмных текстов и диалогов N5–N1 (всего 72)." },
    { ver: "0.17.0", date: "30 дек", note: "Новая волна контента: +12 подробных правил грамматики N3–N1 (всего 233), +6 новых уроков N4–N1 (всего 88) и +6 объёмных текстов и диалогов N5–N1 (всего 66)." },
    { ver: "0.16.0", date: "30 дек", note: "Большая волна контента: +10 новых подробных правил грамматики N3–N1 (всего 221), +8 новых уроков N3–N1 (всего 82) и +6 объёмных многоабзацных текстов и диалогов N4–N1 (всего 60)." },
    { ver: "0.15.0", date: "30 дек", note: "Тексты для закрепления теперь встроены целиком прямо внутрь уроков (с фуриганой, переводом, подробным разбором и кнопкой «В разделе Чтение →»). Добавлены 10 новых больших многоабзацных текстов и диалогов (N5–N1, всего 54 текста) и исправлен порядок загрузки ссылок на чтение." },
    { ver: "0.14.2", date: "30 дек", note: "Фикс ширины кнопок в блоке «Тексты для закрепления» внутри урока — больше не вылезают за правый край карточки." },
    { ver: "0.14.1", date: "30 дек", note: "Клик по тексту внутри урока теперь открывает нужную страницу чтения, прокручивает к нему и подсвечивает карточку." },
    { ver: "0.14.0", date: "30 дек", note: "Во все уроки N5–N1 добавлена подгрузка полного среза из всех 2 136 дзёё-кандзи (по классам 1–8 KANJIDIC2), распределённых равномерно по урокам." },
    { ver: "0.13.0", date: "30 дек", note: "Во все 74 урока добавлены блоки «Необходимые кандзи урока» (100% покрытие базы) и «Тексты для закрепления» со ссылками на чтение." },
    { ver: "0.12.3", date: "30 дек", note: "Фикс отступов модального окна на iPhone (ниже статус-бара), ровное перекрестие порядка черт кандзи и индикатор загрузки слов из базы." },
    { ver: "0.12.2", date: "30 дек", note: "Верхняя шапка жёстко зафиксирована (position: fixed), чтобы не уезжала при прокрутке на iPhone." },
    { ver: "0.12.1", date: "30 дек", note: "Фикс верхней шапки на iPhone: иконка темы больше не обрезается справа." },
    { ver: "0.12.0", date: "30 дек", note: "Схемы (SVG-диаграммы), мини-тексты, расширенный словарь и интерактивные упражнения с вводом ответа внутри уроков." },
    { ver: "0.11.1", date: "30 дек", note: "Единый статус ступеней без дублей (убран старый «Путник» и римские цифры), ручная проверка обновлений, история версий и тонкие скроллбары." },
    { ver: "0.11.0", date: "30 дек", note: "Пагинация в «Чтении» (по 8 текстов), +6 форм глаголов (18), +10 счётных суффиксов (30) и новая вкладка «Частицы»." },
    { ver: "0.10.1", date: "30 дек", note: "Одна умная кнопка «Развернуть все / Свернуть все» в разделе «Уроки»." },
    { ver: "0.10.0", date: "30 дек", note: "Переход на SemVer (MAJOR.MINOR.PATCH) и полная прокачка всех 8 уроков N1." },
    { ver: "0.9.x",  date: "29–30 дек", note: "Углублённые уроки N4 (16/16), N3 (10/10) и N2 (12/12), 44 текста с многоуровневыми разборами, 211 статей грамматики." },
    { ver: "0.8.x",  date: "29 дек", note: "Журнал опыта (XP) с прокруткой, авто-синхронизация без висящих очков, сброс прогресса с подтверждением." },
    { ver: "0.7.x",  date: "29 дек", note: "Динамическая система ступеней и 5 подэтапов внутри каждого уровня (Новичок → Мастер) с обязательными условиями перехода." },
    { ver: "0.6.x",  date: "29 дек", note: "Иконка шестерёнки, переключатель акцента (Розовый / Индиго), режимы анимаций, блик на логотипе и нейтральный фон." },
    { ver: "0.5.x",  date: "29 дек", note: "Автообновление как в GeulSpace (Service Worker + version.json), фиксы безопасных зон iPhone." }
  ];

  // XP & Ranks
  function getRank(xp) {
    let cur = ANIME.ranks[0] || { xp: 0, jp: "見習い", ru: "Ученик", badge: "見" };
    let next = null;
    for (let i = 0; i < ANIME.ranks.length; i++) {
      if (xp >= ANIME.ranks[i].xp) {
        cur = ANIME.ranks[i];
        next = ANIME.ranks[i + 1] || null;
      }
    }
    const pct = next ? Math.min(100, Math.round(((xp - cur.xp) / (next.xp - cur.xp)) * 100)) : 100;
    return { cur, next, pct };
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $("#xpToast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2200);
  }

  function addXp(amount, label = "") {
    if (!amount) return;
    state.xp = Math.max(0, (state.xp || 0) + amount);
    save();
    const sign = amount > 0 ? `+${amount}` : `${amount}`;
    showToast(`${sign} XP ${label ? "· " + label : "桜"}`);
  }

  function syncExactXp() {
    const entries = getXpEntries();
    const exact = entries.reduce((s, e) => s + e.xp, 0);
    state.xp = exact;
    return exact;
  }

  let resetConfirmArmed = false;
  let resetConfirmTimer = null;

  function resetAllProgress() {
    state.xp = 0;
    state.lessonsDone = {};
    state.grammarDone = {};
    state.kanjiLearned = {};
    state.readingsDone = {};
    state.animeLearned = {};
    state.vocabKnown = {};
    resetConfirmArmed = false;
    clearTimeout(resetConfirmTimer);
    save();
    render();
    showToast("Весь прогресс и XP сброшены");
  }

  // Stage-based progression system with mandatory advancement criteria
  const STAGE_RANKS = [
    { id: "0",  code: "STAGE 0", kanji: "序", title: "Искатель каны",   sub: "Начни с азбук и первых слогов", gate: null },
    { id: "N5", code: "STAGE 0✓", kanji: "芽", title: "Ученик ростка",  sub: "Stage 0 пройден — путь к N5 открыт", gate: { lessonsLvl: "0", readingsLvl: "0", readingsNeed: 2 } },
    { id: "N4", code: "N5",      kanji: "歩", title: "Путник Токио",    sub: "N5 поколён — уверенные бытовые диалоги", gate: { lessonsLvl: "N5", kanjiTotal: 20, grammarTotal: 20, readingsLvl: "N5", readingsNeed: 3 } },
    { id: "N3", code: "N4",      kanji: "響", title: "Голос улиц",      sub: "N4 поколён — живая речь и манга", gate: { lessonsLvl: "N4", kanjiTotal: 60, grammarTotal: 40, readingsTotal: 5 } },
    { id: "N2", code: "N3",      kanji: "翼", title: "Свободное крыло", sub: "N3 поколён — аниме и сокращения", gate: { lessonsLvl: "N3", kanjiTotal: 120, grammarTotal: 70, readingsTotal: 8 } },
    { id: "N1", code: "N2",      kanji: "道", title: "Хранитель слов",  sub: "N2 поколён — статьи и новости", gate: { lessonsLvl: "N2", kanjiTotal: 200, grammarTotal: 100, readingsTotal: 12 } },
    { id: "MAX", code: "N1",     kanji: "極", title: "Мастер японского", sub: "N1 поколён — полная свобода чтения", gate: { lessonsLvl: "N1", grammarTotal: 120, readingsTotal: 15 } }
  ];

  function evalStageGate(gate) {
    if (!gate) return { ok: true, items: [] };
    const items = [];
    const kanjiDone = Object.values(state.kanjiLearned || {}).filter(Boolean).length;
    const grammarDone = Object.values(state.grammarDone || {}).filter(Boolean).length;
    const readingsDoneTotal = Object.values(state.readingsDone || {}).filter(Boolean).length;

    if (gate.lessonsLvl) {
      const ls = DATA.lessons.filter((l) => l.level === gate.lessonsLvl);
      const d = ls.filter((l) => state.lessonsDone && state.lessonsDone[l.id]).length;
      const lbl = gate.lessonsLvl === "0" ? "Уроки Stage 0" : `Уроки ${gate.lessonsLvl}`;
      items.push({ label: lbl, cur: d, need: ls.length, ok: ls.length > 0 && d >= ls.length, view: "lessons" });
    }
    if (gate.kanjiTotal) {
      items.push({ label: "Выучено кандзи", cur: kanjiDone, need: gate.kanjiTotal, ok: kanjiDone >= gate.kanjiTotal, view: "kanji" });
    }
    if (gate.grammarTotal) {
      items.push({ label: "Правил грамматики", cur: grammarDone, need: gate.grammarTotal, ok: grammarDone >= gate.grammarTotal, view: "grammar" });
    }
    if (gate.readingsLvl) {
      const rs = DATA.readings.filter((r) => r.level === gate.readingsLvl);
      const d = rs.filter((r) => state.readingsDone && state.readingsDone[r.id]).length;
      const need = Math.min(gate.readingsNeed || rs.length, rs.length);
      items.push({ label: gate.readingsLvl === "0" ? "Тексты Stage 0" : `Тексты ${gate.readingsLvl}`, cur: d, need, ok: d >= need, view: "reading" });
    } else if (gate.readingsTotal) {
      items.push({ label: "Текстов прочитано", cur: readingsDoneTotal, need: gate.readingsTotal, ok: readingsDoneTotal >= gate.readingsTotal, view: "reading" });
    }
    return { ok: items.every((x) => x.ok), items };
  }

  const SUB_TIERS = [
    { min: 0,  roman: "I",   name: "Новичок" },
    { min: 20, roman: "II",  name: "Ученик" },
    { min: 50, roman: "III", name: "Практик" },
    { min: 75, roman: "IV",  name: "Знаток" },
    { min: 100, roman: "V",  name: "Мастер" }
  ];

  function computeCurrentStage() {
    let achievedIdx = 0;
    for (let i = 1; i < STAGE_RANKS.length; i++) {
      const res = evalStageGate(STAGE_RANKS[i].gate);
      if (res.ok) achievedIdx = i;
      else break;
    }
    const current = STAGE_RANKS[achievedIdx];
    const next = STAGE_RANKS[achievedIdx + 1] || null;
    const nextEval = next ? evalStageGate(next.gate) : { ok: true, items: [] };
    const totalPct = nextEval.items.length
      ? Math.round(nextEval.items.reduce((s, i) => s + Math.min(1, i.cur / Math.max(1, i.need)), 0) / nextEval.items.length * 100)
      : 100;
    let subIdx = 0;
    if (!next) {
      subIdx = 4;
    } else {
      for (let i = 0; i < SUB_TIERS.length - 1; i++) {
        if (totalPct >= SUB_TIERS[i].min) subIdx = i;
      }
    }
    const subTier = SUB_TIERS[subIdx];
    const targetLvl = next && next.gate && next.gate.lessonsLvl ? next.gate.lessonsLvl : "N1";
    const targetCode = targetLvl === "0" ? "Stage 0" : targetLvl;
    const fullRankLabel = next ? `${targetCode} · ${subTier.name}` : "N1 · Мастер";
    return { current, next, nextEval, achievedIdx, totalPct, subIdx, subTier, targetCode, fullRankLabel };
  }

  function updateRankUI() {
    const exact = getXpEntries().reduce((s, e) => s + e.xp, 0);
    if (state.xp !== exact) state.xp = exact;
    const st = computeCurrentStage();
    const rt = $("#rankText");
    if (rt) rt.textContent = `${st.fullRankLabel} · ${state.xp || 0} XP`;
    const rb = $("#rankBadge");
    if (rb) rb.title = `${st.fullRankLabel} · ${state.xp || 0} XP — открыть журнал`;
  }

  let xpFilter = "ALL";
  function getXpEntries() {
    const entries = [];
    Object.keys(state.lessonsDone || {}).forEach((id) => {
      if (!state.lessonsDone[id]) return;
      const l = DATA.lessons.find((x) => x.id === id);
      entries.push({ kind: "lesson", cat: "Уроки", id, title: l ? l.title : id, xp: 30 });
    });
    Object.keys(state.grammarDone || {}).forEach((id) => {
      if (!state.grammarDone[id]) return;
      const g = GRAMMAR_DB.find((x) => x.id === id);
      entries.push({ kind: "grammar", cat: "Грамматика", id, title: g ? `${g.pattern} — ${g.title}` : id, xp: 15 });
    });
    Object.keys(state.readingsDone || {}).forEach((id) => {
      if (!state.readingsDone[id]) return;
      const r = DATA.readings.find((x) => x.id === id);
      const ep = (MANGA.episodes || []).find((x) => x.id === id);
      entries.push({ kind: "reading", cat: "Чтение", id, title: r ? r.title : (ep ? ep.title : id), xp: 15 });
    });
    Object.keys(state.kanjiLearned || {}).forEach((ch) => {
      if (!state.kanjiLearned[ch]) return;
      const k = DATA.kanji.find((x) => x.c === ch);
      entries.push({ kind: "kanji", cat: "Кандзи", id: ch, title: k ? `${ch} — ${k.m}` : ch, xp: 10 });
    });
    Object.keys(state.animeLearned || {}).forEach((id) => {
      if (!state.animeLearned[id]) return;
      const p = (ANIME.phrases || []).find((x) => x.id === id);
      entries.push({ kind: "anime", cat: "Аниме", id, title: p ? `${p.jp} — ${p.meaning}` : id, xp: 10 });
    });
    Object.keys(state.vocabKnown || {}).forEach((id) => {
      if (!state.vocabKnown[id]) return;
      const v = (DATA.vocab || []).find((x) => (x.id || x.jp) === id);
      entries.push({ kind: "vocab", cat: "Слова", id, title: v ? `${v.jp} — ${v.ru}` : id, xp: 5 });
    });
    return entries;
  }

  function removeXpEntry(kind, id) {
    let label = "";
    let delta = 0;
    if (kind === "lesson" && state.lessonsDone[id]) { state.lessonsDone[id] = false; delta = -30; label = "Урок снят"; }
    else if (kind === "grammar" && state.grammarDone && state.grammarDone[id]) { state.grammarDone[id] = false; delta = -15; label = "Грамматика снята"; }
    else if (kind === "reading" && state.readingsDone[id]) { state.readingsDone[id] = false; delta = -15; label = "Чтение снято"; }
    else if (kind === "kanji" && state.kanjiLearned[id]) { state.kanjiLearned[id] = false; delta = -10; label = "Кандзи снят"; }
    else if (kind === "anime" && state.animeLearned[id]) { state.animeLearned[id] = false; delta = -10; label = "Аниме-фраза снята"; }
    else if (kind === "vocab" && state.vocabKnown[id]) { state.vocabKnown[id] = false; delta = -5; label = "Слово снято"; }
    if (delta) addXp(delta, label);
    render();
    openXpModal();
  }

  function openXpModal() {
    const entries = getXpEntries();
    const sumFromItems = entries.reduce((s, e) => s + e.xp, 0);
    const st = computeCurrentStage();
    const cats = ["ALL", "Уроки", "Грамматика", "Кандзи", "Чтение", "Аниме", "Слова"];
    const shown = entries.filter((e) => xpFilter === "ALL" || e.cat === xpFilter);
    const byCat = {};
    entries.forEach((e) => { byCat[e.cat] = (byCat[e.cat] || 0) + e.xp; });
    const hasDiff = sumFromItems !== (state.xp || 0);

    openModal(`
      <h2 style="margin:0 0 6px;font-family:var(--font-serif);">Журнал опыта (XP)</h2>
      <p style="margin:0 0 12px;font-size:13px;color:var(--text-muted);">
        Убрав любую строку здесь, ты сразу снимешь очки <strong>и</strong> галочку в нужном разделе.
      </p>
      <div class="xp-summary-card">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;">
          <div>
            <strong style="font-size:20px;">${state.xp || 0} XP</strong>
            <span class="lg-badge" style="margin-left:8px;">${st.fullRankLabel}</span>
          </div>
          <span style="font-size:12px;color:var(--text-muted);">Прогресс ступени: ${st.totalPct}%</span>
        </div>
        <div class="bar-track" style="margin:8px 0 6px;"><div class="bar-fill" style="width:${st.totalPct}%;"></div></div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px;color:var(--text-muted);">
          <span>По отмеченным пунктам: ${sumFromItems} XP (${entries.length} шт.)</span>
          ${hasDiff ? `<button type="button" class="btn-subtle" id="recalcXpBtn" style="padding:3px 9px;font-size:11.5px;">Синхронизировать XP</button>` : ""}
        </div>
      </div>

      <div class="xp-cat-grid">
        ${["Уроки","Грамматика","Кандзи","Чтение","Аниме","Слова"].map((c) => `
          <div class="xp-cat-pill">
            <span>${c}</span>
            <strong>${byCat[c] || 0} XP</strong>
          </div>
        `).join("")}
      </div>

      <div class="chips" style="margin:10px 0 10px;">
        ${cats.map((c) => `<button type="button" class="chip ${xpFilter === c ? "active" : ""}" data-xp-filter="${c}">${c === "ALL" ? "Все" : c}</button>`).join("")}
      </div>

      <div class="xp-list">
        ${shown.length ? shown.map((e) => `
          <div class="xp-row">
            <div class="xp-row-main">
              <span class="xp-row-cat">${e.cat}</span>
              <span class="xp-row-title">${e.title}</span>
            </div>
            <div class="xp-row-right">
              <span class="xp-row-val">+${e.xp} XP</span>
              <button type="button" class="xp-row-del" data-xp-del-kind="${e.kind}" data-xp-del-id="${e.id}" title="Убрать очки и снять отметку">×</button>
            </div>
          </div>
        `).join("") : `<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:13px;">Пока нет отмеченных пунктов в этой категории</div>`}
      </div>
      ${entries.length || (state.xp || 0) > 0 ? `
        <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
          ${resetConfirmArmed
            ? `<button type="button" class="btn-subtle" id="cancelResetBtn">Отмена</button><button type="button" class="btn-primary" style="background:#b84a55;border-color:#b84a55;" id="confirmResetAllBtn">Точно сбросить всё</button>`
            : `<button type="button" class="btn-subtle" id="armResetAllBtn" style="color:#b84a55;border-color:rgba(184,74,85,0.4);">Сбросить весь прогресс</button>`}
        </div>
      ` : ""}
    `);
  }

  // Theme
  function applyTheme() {
    document.body.classList.toggle("dark", state.theme === "dark");
    document.body.classList.toggle("accent-rose", state.accent !== "indigo");
    document.body.classList.toggle("accent-indigo", state.accent === "indigo");
    const ml = state.motionLevel || "lively";
    document.body.classList.toggle("motion-lively", ml === "lively");
    document.body.classList.toggle("motion-soft", ml === "soft");
    document.body.classList.toggle("motion-off", ml === "off");
    document.body.classList.toggle("audio-off", !state.audioEnabled);
    document.body.classList.toggle("no-furigana", !state.showFurigana);
    const fb = $("#furiganaToggleBtn");
    if (fb) {
      fb.classList.toggle("is-off", !state.showFurigana);
      fb.setAttribute("aria-pressed", state.showFurigana ? "true" : "false");
      fb.title = state.showFurigana
        ? "Фуригана: вкл (нажми, чтобы скрыть)"
        : "Фуригана: выкл (наведи на слово или нажми, чтобы включить)";
    }
    const tf = $("#toggleFurigana");
    if (tf) tf.textContent = state.showFurigana ? "Скрыть фуригану" : "Показать фуригану";
    const tfa = $("#toggleFuriganaAnime");
    if (tfa) tfa.textContent = state.showFurigana ? "Скрыть фуригану" : "Показать фуригану";
    const ab = $("#audioToggleBtn");
    if (ab) ab.title = state.audioEnabled ? "Настройки (озвучка вкл)" : "Настройки";
    const icon = $("#themeIcon");
    if (icon) {
      icon.innerHTML = state.theme === "dark"
        ? '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>'
        : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    }
  }

  // Hash Routing so lessons open on their own dedicated page
  function setView(view, itemId = null, pushHash = true) {
    state.view = view;
    state.activeLessonId = view === "lesson" ? itemId : null;
    state.activeGrammarId = view === "grammar-page" ? itemId : null;
    if (view === "grammar-page" && !itemId) {
      state.view = "grammar";
    }
    if (view === "lesson" && !itemId) {
      state.view = "lessons";
    }
    save();
    const navView = state.view === "lesson" ? "lessons" : (state.view === "grammar-page" ? "grammar" : state.view);
    $$(".nav-btn, .tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.view === navView));
    if (pushHash) {
      let hash = `#${state.view}`;
      if (state.view === "lesson" && itemId) hash = `#lesson=${encodeURIComponent(itemId)}`;
      if (state.view === "grammar-page" && itemId) hash = `#grammar=${encodeURIComponent(itemId)}`;
      if (location.hash !== hash) history.pushState(null, "", hash);
    }
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function applyHash() {
    const h = decodeURIComponent((location.hash || "").replace(/^#/, ""));
    if (h.startsWith("lesson=")) {
      const id = h.slice(7);
      if (DATA.lessons.some((l) => l.id === id)) { setView("lesson", id, false); return true; }
      setView("lessons", null, false); return true;
    } else if (h.startsWith("grammar=")) {
      const id = h.slice(8);
      if (GRAMMAR_DB.some((g) => g.id === id)) { setView("grammar-page", id, false); return true; }
      setView("grammar", null, false); return true;
    } else if (["dashboard", "kana", "lessons", "kanji", "grammar", "theory", "reading", "anime", "flashcards"].includes(h)) {
      setView(h, null, false); return true;
    }
    return false;
  }

  // Modal (for kanji details)
  function openModal(html) {
    $("#modalBody").innerHTML = html;
    $("#modalBackdrop").classList.remove("hidden");
  }
  function closeModal() {
    $("#modalBackdrop").classList.add("hidden");
  }

  // Dashboard
  function renderDashboard() {
    const lessonsDone = Object.values(state.lessonsDone).filter(Boolean).length;
    const kanjiDone = Object.values(state.kanjiLearned).filter(Boolean).length;
    const readDone = Object.values(state.readingsDone).filter(Boolean).length;
    const animeDone = Object.values(state.animeLearned).filter(Boolean).length;
    const mentors = ANIME.mentors || [];
    const activeMentor = mentors.find((m) => m.id === state.mentor) || mentors[0];
    const qList = activeMentor ? activeMentor.quotes : (ANIME.senseiQuotes || []);
    const quote = qList[new Date().getDate() % Math.max(1, qList.length)] || { jp: "がんばろう！", ru: "Вперёд!" };
    const daily = ANIME.phrases[new Date().getDate() % Math.max(1, ANIME.phrases.length)];

    return `
      <div class="hero">
        <div class="hero-copy">
          <span class="eyebrow">JLPT N5 → N1 · アニメ · 漢字 · 読解</span>
          <h2>Твоя аниме-студия японского</h2>
          <p>Уроки открываются на отдельных страницах с практикой, озвучкой и сборкой фраз. Копи XP, читай манга-главы с фуриганой и учи живые выражения с Юу и Маи.</p>
          <div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn-primary" data-goto="lessons">Открыть уроки</button>
            <button class="btn-subtle" data-goto="anime">Манга и аниме</button>
            <button class="btn-subtle" data-goto="reading">Тексты и чтение</button>
          </div>
        </div>
        <div class="hero-duo">
          ${mentors.map((m) => `
            <div class="hero-portrait ${activeMentor && activeMentor.id === m.id ? "active" : ""}" data-mentor="${m.id}" title="Выбрать ${m.name}">
              <img src="${m.img}" onerror="this.onerror=null;this.src='${m.fallback}';" alt="${m.name}" />
              <span>${m.name}</span>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="sensei-banner">
        <div class="sensei-avatar" title="${activeMentor ? activeMentor.name : "Наставник"}">
          ${activeMentor ? `<img src="${activeMentor.img}" onerror="this.onerror=null;this.src='${activeMentor.fallback}';" alt="${activeMentor.name}" />` : "悠"}
        </div>
        <div class="speech-bubble">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <span class="vn-nameplate">${activeMentor ? activeMentor.name : "Наставник"}</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="audio-btn" data-open-voice="1">Голос</button>
              <button class="audio-btn" data-speak="${quote.jp}">${ICO.sound} Послушать</button>
            </div>
          </div>
          <div class="jp" style="font-weight:700;font-size:17px;margin-top:4px;">${quote.jp}</div>
          <div style="font-size:13.5px;color:rgba(240,238,244,0.74);margin-top:3px;">${quote.ru}</div>
        </div>
      </div>

      ${daily ? `
        <div class="card" style="margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;">
          <div>
            <span class="sfx-badge">今日の一言 · Фраза дня</span>
            <div class="anime-jp" style="margin-top:8px;">${daily.jp}</div>
            <div style="font-size:14px;font-weight:600;">${daily.meaning} <span style="color:var(--text-muted);font-weight:400;">(${daily.reading})</span></div>
            <div style="font-size:12.5px;color:var(--text-muted);margin-top:2px;">${daily.scene}</div>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="audio-btn" data-speak="${daily.jp}">${ICO.sound} Озвучить</button>
            <button class="btn-subtle" data-goto="anime">Все фразы →</button>
          </div>
        </div>
      ` : ""}

      <div class="grid-4" style="margin-bottom:18px;">
        <div class="card stat-card"><strong>${lessonsDone} / ${DATA.lessons.length}</strong><span>Уроков пройдено</span></div>
        <div class="card stat-card"><strong>${kanjiDone} / 2 136</strong><span>Кандзи выучено (дзёё)</span></div>
        <div class="card stat-card"><strong>${readDone} / ${DATA.readings.length}</strong><span>Текстов прочитано</span></div>
        <div class="card stat-card"><strong>${animeDone} / ${ANIME.phrases.length}</strong><span>Аниме-фраз в копилке</span></div>
      </div>

      ${(() => {
        const st = computeCurrentStage();
        const cur = st.current;
        const next = st.next;
        const items = st.nextEval.items;
        const doneCount = items.filter((i) => i.ok).length;
        const totalPct = st.totalPct;
        return `
          <div class="card stage-status-card">
            <div class="stage-status-bg" aria-hidden="true">${cur.kanji}</div>
            <div class="stage-status-top">
              <div>
                <div class="stage-status-kicker">
                  <span class="lg-badge">${st.fullRankLabel}</span>
                  <span class="stage-status-label">${cur.title}</span>
                </div>
                <div class="stage-status-title">${st.fullRankLabel}</div>
                <div class="stage-status-sub">${next ? `Выполни условия уровня ${st.targetCode}, чтобы перейти на ${next.id === "MAX" ? "N1 · Мастер" : (next.id === "N5" ? "N5 · Новичок" : next.id + " · Новичок")}` : cur.sub}</div>
              </div>
              <div class="stage-status-pct">
                <strong>${totalPct}%</strong>
                <span>${next ? `ступень ${st.subTier.roman} / V` : "максимум"}</span>
              </div>
            </div>
            <div class="subtier-pips" aria-label="Подэтапы уровня">
              ${SUB_TIERS.map((t, idx) => `
                <div class="subtier-pip ${idx < st.subIdx ? "is-past" : ""} ${idx === st.subIdx ? "is-cur" : ""}">
                  <span class="subtier-bar"></span>
                  <span class="subtier-lbl">${t.roman} · ${t.name}</span>
                </div>
              `).join("")}
            </div>
            ${next ? `
              <div class="bar-track" style="margin:10px 0 12px;"><div class="bar-fill" style="width:${totalPct}%"></div></div>
              <div class="stage-criteria-head">Обязательные условия перехода (${doneCount} / ${items.length}):</div>
              <div class="stage-criteria-grid">
                ${items.map((it) => `
                  <button type="button" class="criteria-chip ${it.ok ? "is-ok" : ""}" data-goto="${it.view}">
                    <span class="criteria-mark">${it.ok ? ICO.check : "○"}</span>
                    <span class="criteria-label">${it.label}</span>
                    <strong class="criteria-num">${Math.min(it.cur, it.need)} / ${it.need}</strong>
                  </button>
                `).join("")}
              </div>
            ` : `<div style="margin-top:10px;font-size:13px;font-weight:600;color:var(--rose);">Все ступени пройдены — поздравляем, ты Мастер японского!</div>`}
          </div>
        `;
      })()}

      <div class="page-head">
        <div>
          <h1>Дорожная карта обучения</h1>
          <p>6 этапов — от первых слогов до свободного чтения</p>
        </div>
      </div>

      <div class="grid-2">
        ${DATA.stages.map((s) => `
          <div class="card stage-card" data-goto="${s.targetView}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span class="pill ${s.badge}">${s.level === "0" ? "Этап 0" : "JLPT " + s.level}</span>
              <span style="font-size:12px;color:var(--text-muted);">${s.duration}</span>
            </div>
            <h3>${s.title}</h3>
            <p style="margin:0;font-size:13px;color:var(--text-muted);">${s.summary}</p>
            <div class="stage-meta">
              <span>漢 Кандзи: <strong>${s.kanjiTarget}</strong></span>
              <span>Лексика: <strong>${s.vocabTarget}</strong></span>
            </div>
          </div>
        `).join("")}
      </div>
    `;
  }

  // Kana view + Quiz
  let quizItem = null;
  let quizLocked = false;
  let quizScore = 0;
  let quizTotal = 0;

  function pickQuizItem() {
    const pool = DATA.kana[state.kanaTab].basic.filter((x) => x[0]);
    const target = pool[Math.floor(Math.random() * pool.length)];
    const options = new Set([target[1]]);
    while (options.size < 4) options.add(pool[Math.floor(Math.random() * pool.length)][1]);
    quizItem = { char: target[0], romaji: target[1], options: Array.from(options).sort(() => Math.random() - 0.5) };
    quizLocked = false;
  }

  function renderKana() {
    const list = DATA.kana[state.kanaTab][state.kanaSub];
    if (!quizItem) pickQuizItem();
    return `
      <div class="page-head">
        <div>
          <h1>Азбуки: Хирагана и Катакана</h1>
          <p>Нажимай на любой знак, чтобы услышать произношение</p>
        </div>
        <button class="btn-subtle" id="toggleRomaji">${state.showRomaji ? "Скрыть ромадзи" : "Показать ромадзи"}</button>
      </div>
      <div class="chips">
        <button class="chip ${state.kanaTab === "hiragana" ? "active" : ""}" data-ktab="hiragana">Хирагана (ひらがな)</button>
        <button class="chip ${state.kanaTab === "katakana" ? "active" : ""}" data-ktab="katakana">Катакана (カタカナ)</button>
      </div>
      <div class="chips">
        <button class="chip ${state.kanaSub === "basic" ? "active" : ""}" data-ksub="basic">Основная таблица</button>
        <button class="chip ${state.kanaSub === "dakuten" ? "active" : ""}" data-ksub="dakuten">Дакутэн / Хандакутэн</button>
        <button class="chip ${state.kanaSub === "yoon" ? "active" : ""}" data-ksub="yoon">${state.kanaTab === "katakana" ? "Ёон + иностранные звуки" : "Ёон (мягкие слоги)"}</button>
      </div>
      <div class="kana-grid">
        ${list.map(([ch, rom]) => ch
          ? `<button class="kana-cell" data-speak="${ch}">
               <div class="kana-char">${ch}</div>
               ${state.showRomaji ? `<div class="kana-romaji">${rom}</div>` : ""}
             </button>`
          : `<div class="kana-cell empty"></div>`
        ).join("")}
      </div>
      <div class="card quiz-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <strong>Мини-тренажёр (${state.kanaTab === "hiragana" ? "Хирагана" : "Катакана"})</strong>
          <span class="pill">Счёт: ${quizScore} / ${quizTotal}</span>
        </div>
        <div class="quiz-prompt">${quizItem.char}</div>
        <div class="quiz-options">
          ${quizItem.options.map((opt) => `<button class="quiz-opt" data-qopt="${opt}">${opt}</button>`).join("")}
        </div>
        <div style="margin-top:16px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
          <button class="btn-subtle" data-speak="${quizItem.char}">${ICO.sound} Озвучить</button>
          <button class="btn-primary" id="nextQuiz">Следующий знак →</button>
        </div>
      </div>
    `;
  }

  // Lessons list view
  function renderLessons() {
    const stageMeta = [
      { lvl: "0",  badge: "STAGE 0", kanji: "序", rank: "Старт и азбуки",  sub: "Первые слоги, звуки и ритм японского" },
      { lvl: "N5", badge: "JLPT N5", kanji: "芽", rank: "Росток",          sub: "База, первые диалоги и простая манга" },
      { lvl: "N4", badge: "JLPT N4", kanji: "歩", rank: "Уверенный шаг",   sub: "Разговорные формы, кейго и живой быт" },
      { lvl: "N3", badge: "JLPT N3", kanji: "響", rank: "Резонанс",        sub: "Аниме без субтитров, эмоции и сокращения" },
      { lvl: "N2", badge: "JLPT N2", kanji: "翼", rank: "Крылья",          sub: "Статьи, новости и свободная аргументация" },
      { lvl: "N1", badge: "JLPT N1", kanji: "極", rank: "Вершина",         sub: "Литература, пресса и тончайшие нюансы" }
    ];
    const collapsedMap = state.lessonsCollapsed || {};
    const anyOpen = stageMeta.some((m) => collapsedMap[m.lvl] === false);
    return `
      <div class="page-head">
        <div>
          <h1>План уроков</h1>
          <p>6 ступеней от первых слогов до N1. Нажми на уровень, чтобы открыть список уроков.</p>
        </div>
        <button class="btn-subtle" id="toggleAllLessons">${anyOpen ? "Свернуть все" : "Развернуть все"}</button>
      </div>
      ${stageMeta.map((m) => {
        const items = DATA.lessons.filter((l) => l.level === m.lvl);
        const done = items.filter((l) => state.lessonsDone[l.id]).length;
        const pct = items.length ? Math.round((done / items.length) * 100) : 0;
        const isCollapsed = collapsedMap[m.lvl] !== false;
        const completeCls = done === items.length && items.length > 0 ? "is-complete" : "";
        return `
          <div class="card lesson-group-card stage-lvl-${m.lvl.toLowerCase()} ${isCollapsed ? "is-collapsed" : ""} ${completeCls}" data-lgroup-card="${m.lvl}">
            <button type="button" class="lesson-group-head" data-toggle-lgroup="${m.lvl}" aria-expanded="${!isCollapsed}">
              <span class="lg-watermark" aria-hidden="true">${m.kanji}</span>
              <span class="lg-main">
                <span class="lg-badges">
                  <span class="lg-badge">${m.badge}</span>
                  <span class="lg-rank">${m.rank}</span>
                  ${done === items.length && items.length > 0 ? `<span class="lg-done-tag">${ICO.check} Пройдено</span>` : ""}
                </span>
                <span class="lg-sub">${m.sub}</span>
              </span>
              <span class="lesson-group-meta">
                <span class="lg-progress-wrap">
                  <span class="lg-count">${done} / ${items.length} <small>· ${pct}%</small></span>
                  <span class="lesson-group-bar"><span style="width:${pct}%"></span></span>
                </span>
                <span class="lg-mark-lvl ${done === items.length && items.length > 0 ? "is-done" : ""}" role="button" tabindex="0" data-mark-level="${m.lvl}" title="${done === items.length && items.length > 0 ? "Снять отметку со всего уровня" : "Отметить весь уровень пройденным"}">${done === items.length && items.length > 0 ? "Снять всё" : "Отметить уровень"}</span>
                <span class="lg-chev-wrap">${ICO.chevron}</span>
              </span>
            </button>
            <div class="lesson-group-body">
              <div class="lesson-group-inner">
                ${items.map((l) => {
                  const hasDetail = !!(window.NIHONGO_LESSONS_DETAIL && window.NIHONGO_LESSONS_DETAIL[l.id]);
                  const isRowDone = !!state.lessonsDone[l.id];
                  return `
                    <div class="lesson-row ${isRowDone ? "is-done" : ""}">
                      <input type="checkbox" class="lesson-check" data-lesson="${l.id}" ${isRowDone ? "checked" : ""} />
                      <div class="lesson-body" ${hasDetail ? `data-open-lesson="${l.id}" style="cursor:pointer;"` : ""}>
                        <div class="lesson-title">${l.title}</div>
                        <div class="lesson-desc">${l.desc}</div>
                      </div>
                      ${hasDetail ? `<button class="btn-subtle" data-open-lesson="${l.id}" style="flex-shrink:0;">Открыть →</button>` : ""}
                    </div>`;
                }).join("")}
              </div>
            </div>
          </div>
        `;
      }).join("")}
    `;
  }

  // Dedicated full-page Lesson view
  let builderPicked = [];
  let builderResult = "";

  function resetBuilder() {
    builderPicked = [];
    builderResult = "";
  }

  function renderLessonPage(id) {
    const detailedIds = DATA.lessons.filter((l) => window.NIHONGO_LESSONS_DETAIL && window.NIHONGO_LESSONS_DETAIL[l.id]).map((l) => l.id);
    const idx = detailedIds.indexOf(id);
    const l = DATA.lessons.find((x) => x.id === id);
    const d = window.NIHONGO_LESSONS_DETAIL && window.NIHONGO_LESSONS_DETAIL[id];
    if (!l || !d) return renderLessons();

    const prevId = idx > 0 ? detailedIds[idx - 1] : null;
    const nextId = idx >= 0 && idx < detailedIds.length - 1 ? detailedIds[idx + 1] : null;
    const isDone = !!state.lessonsDone[l.id];
    const builder = ANIME.builders && ANIME.builders[l.id];
    const shuffled = builder ? [...builder.words].sort((a, b) => a.localeCompare(b)) : [];

    return `
      <div class="lesson-page-nav">
        <button class="btn-subtle" data-goto="lessons">← Все уроки</button>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${prevId ? `<button class="btn-subtle" data-open-lesson="${prevId}">← Предыдущий</button>` : ""}
          ${nextId ? `<button class="btn-subtle" data-open-lesson="${nextId}">Следующий →</button>` : ""}
        </div>
      </div>

      <div class="lesson-hero" data-jp="${l.level === "0" ? "零" : l.level}">
        <span class="pill pill-${l.level === "0" ? "n5" : l.level.toLowerCase()}">${l.level === "0" ? "Этап 0 · Азбуки" : "JLPT " + l.level}</span>
        <h1>${l.title}</h1>
        <p style="margin:0;color:var(--text-muted);font-size:14.5px;max-width:680px;">${l.desc}</p>
      </div>

      <div class="sensei-banner">
        ${(() => {
          const mentors = ANIME.mentors || [];
          // Alternate mentors automatically from lesson to lesson!
          const m = mentors.length ? mentors[Math.abs(idx) % mentors.length] : null;
          const tip = m && m.id === "mai"
            ? "Сначала улови смысл всей фразы, затем разбери частицы. Пройди диалог, словарь и проверь себя ниже."
            : "Не зубри в тишине — читай примеры и диалог вслух. Потом собери фразу и закрой мини-тест.";
          return `
            <div class="sensei-avatar">${m ? `<img src="${m.img}" onerror="this.onerror=null;this.src='${m.fallback}';" alt="${m.name}" />` : "悠"}</div>
            <div class="speech-bubble">
              <div style="margin-bottom:6px;"><span class="vn-nameplate">Совет · ${m ? m.name : "Наставник"}</span></div>
              <div style="font-size:14.5px;color:#f0eef4;line-height:1.55;">${tip}</div>
            </div>
          `;
        })()}
      </div>

      ${d.dialogue && d.dialogue.length ? (() => {
        const stripRuby = (s) => String(s || "").replace(/<rt>.*?<\/rt>/g, "").replace(/<\/?(?:ruby|rp)[^>]*>/g, "");
        const RUBY_DICT = [
          ["日本語","にほんご"],["図書館","としょかん"],["新幹線","しんかんせん"],["大丈夫","だいじょうぶ"],
          ["一生懸命","いっしょうけんめい"],["ありがとう","ありがとう"],["最初","さいしょ"],["最後","さいご"],
          ["最近","さいきん"],["毎日","まいにち"],["毎朝","まいあさ"],["毎週","まいしゅう"],["来年","らいねん"],
          ["来月","らいげつ"],["来週","らいしゅう"],["今年","ことし"],["今月","こんげつ"],["今週","こんしゅう"],
          ["昨日","きのう"],["今日","きょう"],["明日","あした"],["名前","なまえ"],["先生","せんせい"],
          ["学生","がくせい"],["友達","ともだち"],["家族","かぞく"],["時間","じかん"],["電車","でんしゃ"],
          ["勉強","べんきょう"],["漢字","かんじ"],["本屋","ほんや"],["写真","しゃしん"],["旅行","りょこう"],
          ["仕事","しごと"],["会社","かいしゃ"],["学校","がっこう"],["部屋","へや"],["漫画","まんが"],
          ["映画","えいが"],["音楽","おんがく"],["料理","りょうり"],["野菜","やさい"],["電話","でんわ"],
          ["復習","ふくしゅう"],["練習","れんしゅう"],["試験","しけん"],["宿題","しゅくだい"],["問題","もんだい"],
          ["意味","いみ"],["理由","りゆう"],["経験","けいけん"],["努力","どりょく"],["計画","けいかく"],
          ["結果","けっか"],["確認","かくにん"],["準備","じゅんび"],["感謝","かんしゃ"],["心配","しんぱい"],
          ["約束","やくそく"],["信用","しんよう"],["信頼","しんらい"],["安心","あんしん"],["注意","ちゅうい"],
          ["必要","ひつよう"],["便利","べんり"],["簡単","かんたん"],["大切","たいせつ"],["大事","だいじ"],
          ["普通","ふつう"],["特別","とくべつ"],["一緒","いっしょ"],["一番","いちばん"],["本当","ほんとう"],
          ["自分","じぶん"],["相手","あいて"],["気持ち","きもち"],["気分","きぶん"],["天気","てんき"],
          ["季節","きせつ"],["世界","せかい"],["文化","ぶんか"],["自然","しぜん"],["言葉","ことば"],
          ["文章","ぶんしょう"],["小説","しょうせつ"],["辞書","じしょ"],["記事","きじ"],["単語","たんご"],
          ["例文","れいぶん"],["会話","かいわ"],["表現","ひょうげん"],["意味","いみ"],["目標","もくひょう"],
          ["興味","きょうみ"],["趣味","しゅみ"],["予定","よてい"],["約束","やくそく"],["相談","そうだん"],
          ["説明","せつめい"],["紹介","しょうかい"],["歓迎","かんげい"],["参加","さんか"],["成功","せいこう"],
          ["失敗","しっぱい"],["挑戦","ちょうせん"],["変化","へんか"],["影響","えいきょう"],["改善","かいぜん"],
          ["健康","けんこう"],["病院","びょういん"],["温泉","おんせん"],["京都","きょうと"],["新宿","しんじゅく"],
          ["東京","とうきょう"],["大阪","おおさか"],["日本","にほん"],["外国","がいこく"],["英語","えいご"],
          ["俺","おれ"],["僕","ぼく"],["私","わたし"],["君","きみ"],["彼","かれ"],["彼女","かのじょ"],
          ["誰","だれ"],["何時","なんじ"],["何","なに"],["今","いま"],["朝","あさ"],["昼","ひる"],
          ["夜","よる"],["春","はる"],["夏","なつ"],["秋","あき"],["冬","ふゆ"],["雨","あめ"],
          ["雪","ゆき"],["風","かぜ"],["空","そら"],["海","うみ"],["山","やま"],["川","かわ"],
          ["花","はな"],["木","き"],["猫","ねこ"],["犬","いぬ"],["魚","さかな"],["鳥","とり"],
          ["本","ほん"],["紙","かみ"],["鍵","かぎ"],["机","つくえ"],["箱","はこ"],["隣","となり"],
          ["窓","まど"],["駅","えき"],["店","みせ"],["家","いえ"],["道","みち"],["街","まち"],
          ["町","まち"],["国","くに"],["水","みず"],["茶","ちゃ"],["肉","にく"],["心","こころ"],
          ["声","こえ"],["音","おと"],["色","いろ"],["顔","かお"],["頭","あたま"],["目","め"],
          ["手","て"],["足","あし"],["口","くち"],["人","ひと"],["男","おとこ"],["女","おんな"],
          ["子","こ"],["親","おや"],["母","はは"],["父","ちち"],["兄","あに"],["姉","あね"],
          ["弟","おとうと"],["妹","いもうと"],["暇","ひま"],["忙しい","いそがしい"],["楽しい","たのしい"],
          ["面白い","おもしろい"],["難しい","むずかしい"],["美味しい","おいしい"],["眠い","ねむい"],
          ["暑い","あつい"],["寒い","さむい"],["冷たい","つめたい"],["新しい","あたらしい"],["古い","ふるい"],
          ["大きい","おおきい"],["小さい","ちいさい"],["高い","たかい"],["安い","やすい"],["早い","はやい"],
          ["遅い","おそい"],["強い","つよい"],["弱い","よわい"],["行く","いく"],["来る","くる"],
          ["帰る","かえる"],["買う","かう"],["食べる","たべる"],["飲む","のむ"],["寝る","ねる"],
          ["起きる","おきる"],["待つ","まつ"],["持つ","もつ"],["使う","つかう"],["作る","つくる"],
          ["読む","よむ"],["書く","かく"],["聞く","きく"],["聴く","きく"],["見る","みる"],
          ["話す","はなす"],["言う","いう"],["思う","おもう"],["知る","しる"],["分かる","わかる"],
          ["覚える","おぼえる"],["忘れる","わすれる"],["歩く","あるく"],["走る","はしる"],["笑う","わらう"],
          ["泣く","なく"],["開ける","あける"],["閉める","しめる"],["入る","はいる"],["出る","でる"],
          ["遊ぶ","あそぶ"],["休む","やすむ"],["働く","はたらく"],["終わる","おわる"],["始める","はじめる"],
          ["教える","おしえる"],["習う","ならう"],["探す","さがす"],["選ぶ","えらぶ"],["試す","ためす"],
          ["続ける","つづける"],["頑張る","がんばる"],["助かる","たすかる"],["返す","かえす"],["貸す","かす"],
          ["洗う","あらう"],["急ぐ","いそぐ"],["寄る","よる"],["願","ねが"]
        ];
        const autoRuby = (() => {
          const sorted = [...RUBY_DICT].sort((a, b) => b[0].length - a[0].length);
          const map = new Map();
          sorted.forEach(([k, r]) => { if (!map.has(k)) map.set(k, r); });
          const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const re = new RegExp([...map.keys()].map(esc).join("|"), "g");
          return (txt) => {
            const s = String(txt || "");
            if (s.includes("<ruby>")) return s;
            return s.replace(re, (m) => `<ruby>${m}<rt>${map.get(m)}</rt></ruby>`);
          };
        })();
        return `
        <div class="card lesson-section">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
            <h2 style="margin:0;">Диалог урока: Юу и Маи</h2>
            <button class="btn-subtle" data-speak-seq="${encodeURIComponent(JSON.stringify(d.dialogue.map((x) => [stripRuby(x[1]), x[0]])))}">${ICO.play} Прослушать диалог</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${d.dialogue.map(([who, jp, ru]) => {
              const isMai = who === "mai";
              const spoken = stripRuby(jp);
              const rendered = autoRuby(jp);
              return `
                <div style="display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:12px;background:var(--surface-alt);">
                  <img src="assets/${isMai ? "mai" : "yuu"}.jpg" onerror="this.onerror=null;this.src='assets/${isMai ? "mai" : "yuu"}.svg';" alt="${isMai ? "Маи" : "Юу"}" style="width:44px;height:44px;border-radius:10px;object-fit:cover;flex-shrink:0;" />
                  <div style="flex:1;min-width:0;">
                    <div style="font-size:11.5px;font-weight:700;color:var(--rose);">${isMai ? "Маи (マイ)" : "Юу (ユウ)"}</div>
                    <div class="jp dialogue-jp" style="font-size:16.5px;font-weight:600;line-height:1.95;">${rendered}</div>
                    <div style="font-size:12.5px;color:var(--text-muted);">${ru}</div>
                  </div>
                  <button class="audio-btn" data-speak="${spoken}" data-mentor-voice="${who}">${ICO.sound}</button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
        `;
      })() : ""}

      ${d.vocab && d.vocab.length ? `
        <div class="card lesson-section" style="padding:0;overflow:hidden;">
          <div style="padding:14px 18px 8px;"><h2 style="margin:0;">Словарь урока</h2></div>
          <table class="manga-table">
            <thead><tr><th>Слово</th><th>Чтение</th><th>Перевод</th><th></th></tr></thead>
            <tbody>
              ${d.vocab.map(([w, r, m]) => `
                <tr>
                  <td class="jp" style="font-weight:700;font-size:15px;">${w}</td>
                  <td class="jp" style="color:var(--text-muted);">${r}</td>
                  <td>${m}</td>
                  <td style="text-align:right;"><button class="audio-btn" data-speak="${w}">${ICO.sound}</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      ` : ""}

      ${d.scheme ? `
        <div class="card lesson-section lesson-scheme-card">
          <h2 style="margin-top:0;">${d.scheme.title}</h2>
          <div class="lesson-scheme-wrap">${d.scheme.svg}</div>
        </div>
      ` : ""}

      <div class="grid-2" style="margin-bottom:16px;">
        <div class="card lesson-section">
          <h2>Теория</h2>
          ${d.theory.map((p) => `<p style="margin:0 0 10px;font-size:14.5px;">${p}</p>`).join("")}
        </div>
        <div class="card lesson-section">
          <h2>Ключевые формулы</h2>
          ${d.formulas.map((f) => `<div class="grammar-formula" style="display:block;margin:8px 0;font-size:14px;">${f}</div>`).join("")}
        </div>
      </div>

      <div class="card lesson-section">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
          <h2 style="margin:0;">音 Примеры с озвучкой</h2>
          <button class="btn-subtle" id="playAllExamples" data-all="${encodeURIComponent(JSON.stringify(d.examples.map((e) => e[0])))}">${ICO.play} Прослушать все</button>
        </div>
        ${d.examples.map(([jp, ru]) => `
          <div class="example-line" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <div><strong class="jp" style="font-size:17px;">${jp}</strong><div style="font-size:13px;color:var(--text-muted);">${ru}</div></div>
            <button class="audio-btn" data-speak="${jp}">${ICO.sound}</button>
          </div>
        `).join("")}
      </div>

      ${builder ? `
        <div class="card lesson-section">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <h2 style="margin:0;">Интерактив: Собери фразу</h2>
            <span class="sfx-badge">+20 XP</span>
          </div>
          <p style="margin:6px 0 8px;font-size:14px;color:var(--text-muted);">${builder.prompt}</p>
          <div class="builder-zone" id="builderZone">
            ${builderPicked.length ? builderPicked.map((w, i) => `<button class="word-chip" data-unpick="${i}">${w}</button>`).join("") : `<span style="font-size:13px;color:var(--text-muted);">Нажимай на слова ниже…</span>`}
          </div>
          <div class="builder-pool">
            ${shuffled.map((w) => {
              const used = builderPicked.includes(w);
              return `<button class="word-chip ${used ? "used" : ""}" data-pick="${w}">${w}</button>`;
            }).join("")}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button class="btn-primary" id="checkBuilder" data-ans="${builder.answer}">Проверить</button>
            <button class="btn-subtle" id="clearBuilder">Сбросить</button>
            ${builderResult ? `<span class="pill ${builderResult.startsWith("✓") ? "pill-n5" : "pill-n1"}">${builderResult}</span>` : ""}
          </div>
        </div>
      ` : ""}

      ${d.miniStory ? `
        <div class="card lesson-section">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <h2 style="margin:0;">${d.miniStory.title}</h2>
            <span class="pill pill-n5">Мини-текст</span>
          </div>
          <div class="reading-text" style="margin:8px 0 10px;">${d.miniStory.jp}</div>
          <details class="reveal-box reveal-translation">
            <summary class="reveal-summary">
              <span class="reveal-label">${ICO.translate} Перевод и фокус</span>
              ${ICO.chevron}
            </summary>
            <div class="reveal-body">
              <div style="color:var(--text);font-weight:600;margin-bottom:4px;">${d.miniStory.ru}</div>
              <div style="font-size:12.5px;">${d.miniStory.focus}</div>
            </div>
          </details>
        </div>
      ` : ""}

      ${d.drills && d.drills.length ? `
        <div class="card lesson-section">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
            <h2 style="margin:0;">Практика: впиши ответ</h2>
            <span class="pill pill-n4">Закрепление</span>
          </div>
          ${d.drills.map((dr, di) => `
            <div class="drill-row" data-drill="${di}">
              <div class="drill-q">${di + 1}. ${dr.q}</div>
              <div class="drill-controls">
                <input type="text" class="drill-input jp" placeholder="Введи ответ…" data-drill-input="${di}" />
                <button type="button" class="btn-primary" style="padding:7px 14px;font-size:13px;" data-drill-check="${di}" data-drill-ans="${dr.ans}">Проверить</button>
                <span class="drill-hint" data-drill-hint="${di}">Подсказка: ${dr.hint}</span>
              </div>
              <div class="drill-feedback" data-drill-fb="${di}"></div>
            </div>
          `).join("")}
        </div>
      ` : ""}

      ${d.quiz && d.quiz.length ? `
        <div class="card lesson-section">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
            <h2 style="margin:0;">Мини-тест урока</h2>
            <span class="pill pill-n3">+15 XP за правильный ответ</span>
          </div>
          ${d.quiz.map((qq, qi) => `
            <div style="margin-top:12px;" data-lquiz="${qi}">
              <div style="font-size:14px;font-weight:600;margin-bottom:8px;">${qi + 1}. ${qq.q}</div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                ${qq.opts.map((opt, oi) => `<button class="quiz-opt" style="padding:8px 13px;font-size:13.5px;" data-lq-ans="${qi}:${oi}:${qq.ans}">${opt}</button>`).join("")}
              </div>
            </div>
          `).join("")}
        </div>
      ` : ""}

      ${(() => {
        const kChars = (window.NIHONGO_LESSON_KANJI && window.NIHONGO_LESSON_KANJI[l.id]) || [];
        const rIds = (window.NIHONGO_LESSON_READINGS && window.NIHONGO_LESSON_READINGS[l.id]) || [];
        const kObjs = kChars.map((ch) => DATA.kanji.find((x) => x.c === ch)).filter(Boolean);
        const rObjs = rIds.map((rid) => DATA.readings.find((x) => x.id === rid)).filter(Boolean);
        const kHtml = (kObjs.length || (l.level !== "0")) ? `
          <div class="card lesson-section">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
              <h2 style="margin:0;">Необходимые кандзи урока${kObjs.length ? ` (${kObjs.length} осн.)` : ""}</h2>
              <span class="pill pill-${l.level === "0" ? "n5" : l.level.toLowerCase()}">${l.level === "0" ? "Этап 0" : l.level}</span>
            </div>
            ${kObjs.length ? `
              <div class="kanji-grid" style="grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:8px;margin-bottom:10px;">
                ${kObjs.map((k) => `
                  <div class="kanji-tile ${state.kanjiLearned[k.c] ? "learned" : ""}" data-kanji="${k.c}" style="padding:10px 6px;">
                    <div class="kanji-glyph" style="font-size:28px;">${k.c}</div>
                    <div class="kanji-mean" style="font-size:10.5px;">${k.m}</div>
                  </div>
                `).join("")}
              </div>
            ` : ""}
            ${l.level !== "0" ? `
              <details class="reveal-box" data-lesson-joyo="${l.id}" data-lesson-lvl="${l.level}">
                <summary class="reveal-summary" style="padding:8px 12px;font-size:12.5px;">
                  <span class="reveal-label">Полный срез дзёё-кандзи урока (из 2 136)</span>
                  ${ICO.chevron}
                </summary>
                <div class="reveal-body" id="lessonJoyoBody">
                  <div class="km-loader"><span class="km-spinner"></span>Подождите, загружаю дзёё-кандзи для ${l.level}…</div>
                </div>
              </details>
            ` : ""}
          </div>
        ` : "";
        const rHtml = rObjs.length ? `
          <div class="card lesson-section">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
              <div>
                <h2 style="margin:0;">Тексты для закрепления (${rObjs.length})</h2>
                <div style="font-size:12.5px;color:var(--text-muted);margin-top:2px;">Полные тексты с разбором прямо здесь — не нужно прыгать между разделами</div>
              </div>
              <button class="btn-subtle" data-open-reading-lvl="${l.level}" style="padding:5px 10px;font-size:12px;">Все тексты ${l.level === "0" ? "Этапа 0" : l.level} →</button>
            </div>
            <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:14px;min-width:0;">
              ${rObjs.map((r) => renderReadingCard(r, { embedded: true })).join("")}
            </div>
          </div>
        ` : "";
        return kHtml + rHtml;
      })()}

      ${(() => {
        const links = (window.NIHONGO_LESSON_GRAMMAR && window.NIHONGO_LESSON_GRAMMAR[l.id]) || [];
        const gItems = links.map((gid) => GRAMMAR_DB.find((x) => x.id === gid)).filter(Boolean);
        if (!gItems.length) return "";
        return `
          <div class="card lesson-section">
            <h2>Грамматика этого урока (подробный разбор)</h2>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              ${gItems.map((g) => `
                <button type="button" class="btn-subtle" data-open-grammar="${g.id}" style="font-size:13px;">
                  <span class="jp" style="color:var(--rose);font-weight:700;">${g.pattern}</span>
                  <span>— ${g.title}</span>
                </button>
              `).join("")}
            </div>
          </div>
        `;
      })()}

      <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
        <button class="btn-primary" id="toggleLessonDonePage" data-lid="${l.id}">
          ${isDone ? `${ICO.check} Урок пройден (снять отметку)` : "Отметить урок пройденным (+30 XP)"}
        </button>
        ${nextId ? `<button class="btn-subtle" data-open-lesson="${nextId}">К следующему уроку →</button>` : `<button class="btn-subtle" data-goto="anime">Перейти в Аниме-додзё →</button>`}
      </div>
    `;
  }

  // Kanji with Pagination + Full 2,136 Joyo Kanji live loader (KANJIDIC2 via kanjiapi.dev)
  const kanjiApiCache = {};
  const kanjiGradeCache = {};
  let joyoList = null;
  let joyoLoading = false;
  let kanjiPage = 1;
  const KANJI_PER_PAGE = 60;

  const LEVEL_GRADES = {
    N5: [1],
    N4: [2],
    N3: [3, 4],
    N2: [5, 6],
    N1: [8]
  };

  async function fetchGradeKanji(lvl) {
    const grades = LEVEL_GRADES[lvl];
    if (!grades) return [];
    const results = [];
    for (const g of grades) {
      if (!kanjiGradeCache[g]) {
        try {
          const r = await fetch(`https://kanjiapi.dev/v1/kanji/grade-${g}`);
          if (r.ok) kanjiGradeCache[g] = await r.json();
          else kanjiGradeCache[g] = [];
        } catch { kanjiGradeCache[g] = []; }
      }
      results.push(...kanjiGradeCache[g]);
    }
    return results;
  }

  async function ensureJoyoList() {
    if (joyoList || joyoLoading) return;
    joyoLoading = true;
    try {
      const r = await fetch("https://kanjiapi.dev/v1/kanji/joyo");
      if (r.ok) {
        joyoList = await r.json();
        if (state.view === "kanji") render();
      }
    } catch {}
    joyoLoading = false;
  }

  async function fetchKanjiExtra(ch) {
    if (kanjiApiCache[ch]) return kanjiApiCache[ch];
    try {
      const r1 = await fetch(`https://kanjiapi.dev/v1/kanji/${encodeURIComponent(ch)}`);
      if (!r1.ok) return null;
      const d = await r1.json();
      kanjiApiCache[ch] = d;
      return d;
    } catch {
      return null;
    }
  }

  function renderKanji() {
    const levels = ["ALL", "JOYO", "N5", "N4", "N3", "N2", "N1"];
    let items = [];
    if (state.kanjiFilter === "JOYO") {
      if (!joyoList) {
        ensureJoyoList();
      } else {
        const localMap = new Map(DATA.kanji.map((k) => [k.c, k]));
        items = joyoList.map((ch) => localMap.get(ch) || { c: ch, l: "JOYO", m: "KANJIDIC2" });
      }
    } else {
      items = DATA.kanji.filter((k) => state.kanjiFilter === "ALL" || k.l === state.kanjiFilter);
    }

    const totalPages = Math.max(1, Math.ceil(items.length / KANJI_PER_PAGE));
    if (kanjiPage > totalPages) kanjiPage = totalPages;
    if (kanjiPage < 1) kanjiPage = 1;
    const slice = items.slice((kanjiPage - 1) * KANJI_PER_PAGE, kanjiPage * KANJI_PER_PAGE);

    return `
      <div class="page-head">
        <div>
          <h1>Иероглифы (漢字)</h1>
          <p>${DATA.kanji.length} офлайн-кандзи с русским переводом · вкладка «Все 2 136 дзёё» подгружает полную открытую базу KANJIDIC2</p>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <input id="kanjiLookupInput" placeholder="Любой кандзи (напр. 侍)" maxlength="1" style="width:165px;padding:7px 10px;border-radius:9px;border:1px solid var(--border-strong);background:var(--surface);color:var(--text);font:inherit;" />
          <button class="btn-subtle" id="kanjiLookupBtn">Найти</button>
        </div>
      </div>
      <div class="chips">
        ${levels.map((lv) => {
          const label = lv === "ALL" ? `Наши (${DATA.kanji.length})` : (lv === "JOYO" ? `Все дзёё (${joyoList ? joyoList.length : "2 136"})` : lv);
          return `<button class="chip ${state.kanjiFilter === lv ? "active" : ""}" data-klvl="${lv}">${label}</button>`;
        }).join("")}
      </div>
      ${state.kanjiFilter === "JOYO" && !joyoList ? `
        <div class="card" style="text-align:center;color:var(--text-muted);">Загружаю все 2 136 дзёё-кандзи из KANJIDIC2…</div>
      ` : `
        <div class="kanji-grid">
          ${slice.map((k) => `
            <div class="kanji-tile ${state.kanjiLearned[k.c] ? "learned" : ""}" data-kanji="${k.c}">
              <span class="kanji-lvl">${k.l === "JOYO" ? "常" : k.l}</span>
              <div class="kanji-glyph">${k.c}</div>
              <div class="kanji-mean">${k.m}</div>
            </div>
          `).join("")}
        </div>
        ${totalPages > 1 ? `
          <div style="display:flex;justify-content:center;align-items:center;gap:10px;margin-top:18px;flex-wrap:wrap;">
            <button class="btn-subtle" id="kanjiPrev" ${kanjiPage <= 1 ? "disabled" : ""}>← Назад</button>
            <span class="pill">Стр. ${kanjiPage} из ${totalPages} (${items.length} шт.)</span>
            <button class="btn-subtle" id="kanjiNext" ${kanjiPage >= totalPages ? "disabled" : ""}>Вперёд →</button>
          </div>
        ` : ""}
      `}
    `;
  }

  const kanjiWordsCache = {};
  const kanjiSvgCache = {};
  let strokeAnimTimer = null;

  async function fetchKanjiWords(ch) {
    if (kanjiWordsCache[ch]) return kanjiWordsCache[ch];
    try {
      const r = await fetch(`https://kanjiapi.dev/v1/words/${encodeURIComponent(ch)}`);
      if (!r.ok) return [];
      const arr = await r.json();
      kanjiWordsCache[ch] = Array.isArray(arr) ? arr.slice(0, 6) : [];
      return kanjiWordsCache[ch];
    } catch { return []; }
  }

  async function fetchKanjiSvg(ch) {
    if (kanjiSvgCache[ch]) return kanjiSvgCache[ch];
    const hex = ch.codePointAt(0).toString(16).padStart(5, "0");
    try {
      const r = await fetch(`https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@master/kanji/${hex}.svg`);
      if (!r.ok) return null;
      const raw = await r.text();
      const idx = raw.indexOf("<svg");
      const clean = idx >= 0 ? raw.slice(idx) : null;
      kanjiSvgCache[ch] = clean;
      return clean;
    } catch { return null; }
  }

  function animateStrokes() {
    clearInterval(strokeAnimTimer);
    const paths = $$("#kmStrokeBox svg path");
    if (!paths.length) return;
    paths.forEach((p) => { p.classList.remove("stroke-active"); p.classList.add("stroke-dim"); });
    let i = 0;
    const step = () => {
      if (i > 0) paths[i - 1].classList.remove("stroke-active");
      if (i >= paths.length) { clearInterval(strokeAnimTimer); return; }
      paths[i].classList.remove("stroke-dim");
      paths[i].classList.add("stroke-active");
      i += 1;
    };
    step();
    strokeAnimTimer = setInterval(step, 520);
  }

  function openKanjiModal(ch) {
    clearInterval(strokeAnimTimer);
    const k = DATA.kanji.find((x) => x.c === ch) || { c: ch, l: "DB", m: "Из открытой базы KANJIDIC2", on: "—", kun: "—", ex: [] };
    const isLearned = !!state.kanjiLearned[k.c];
    const sents = (window.NIHONGO_KANJI_SENTENCES && window.NIHONGO_KANJI_SENTENCES[ch]) || [];
    openModal(`
      <div style="text-align:center;">
        <span class="pill pill-${k.l.toLowerCase()}">${k.l === "DB" ? "KANJIDIC2" : k.l}</span>
        <div style="margin:10px 0 6px;">
          <div class="stroke-box" id="kmStrokeBox">
            <div class="modal-kanji-big" style="font-size:66px;">${k.c}</div>
          </div>
          <button class="btn-subtle" id="kmAnimateBtn" style="font-size:12px;padding:5px 10px;">${ICO.play} Анимация порядка черт</button>
        </div>
        <h2 style="margin:8px 0 12px;">${k.m}</h2>
      </div>
      <div class="grid-2" style="margin-bottom:14px;">
        <div class="card" style="padding:10px 12px;box-shadow:none;"><small style="color:var(--text-muted);">Онъёми</small><div class="jp" style="font-weight:700;margin-top:2px;" id="kmOn">${k.on}</div></div>
        <div class="card" style="padding:10px 12px;box-shadow:none;"><small style="color:var(--text-muted);">Кунъёми</small><div class="jp" style="font-weight:700;margin-top:2px;" id="kmKun">${k.kun}</div></div>
      </div>
      <div id="kmApiInfo" style="margin-bottom:14px;font-size:12.5px;color:var(--text-muted);padding:9px 12px;border-radius:10px;background:var(--surface-alt);">
        Подгружаю детали из KANJIDIC2…
      </div>
      ${k.ex && k.ex.length ? `
        <div style="margin-bottom:14px;">
          <strong style="font-size:13px;">Частые слова (RU):</strong>
          ${k.ex.map(([w, r, m]) => `
            <div class="example-line" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div><strong class="jp">${w}</strong> <span style="color:var(--text-muted);font-size:12px;">(${r})</span> — ${m}</div>
              <button class="audio-btn" data-speak="${w}">${ICO.sound}</button>
            </div>
          `).join("")}
        </div>
      ` : ""}
      <div id="kmExtraWords" style="margin-bottom:14px;">
        <div class="km-loader"><span class="km-spinner"></span>Подождите, загружаю слова из базы…</div>
      </div>
      ${sents.length ? `
        <div style="margin-bottom:16px;">
          <strong style="font-size:13px;">Предложения с этим кандзи:</strong>
          ${sents.map(([jp, read, ru]) => `
            <div class="example-line" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div>
                <div class="jp" style="font-weight:600;">${jp}</div>
                <div style="font-size:11.5px;color:var(--text-muted);">${read}</div>
                <div style="font-size:12.5px;">${ru}</div>
              </div>
              <button class="audio-btn" data-speak="${jp}">${ICO.sound}</button>
            </div>
          `).join("")}
        </div>
      ` : `<div id="kmAutoSent" style="margin-bottom:16px;"></div>`}
      <button class="btn-primary" id="toggleKanjiLearned" data-ch="${k.c}" style="width:100%;">
        ${isLearned ? `${ICO.check} Выучено (снять отметку)` : "Отметить как выученный (+10 XP)"}
      </button>
    `);

    fetchKanjiSvg(ch).then((svg) => {
      const box = $("#kmStrokeBox");
      if (!box || !svg) return;
      box.innerHTML = svg;
    });

    fetchKanjiExtra(ch).then((d) => {
      const box = $("#kmApiInfo");
      if (!box || !$("#modalBackdrop") || $("#modalBackdrop").classList.contains("hidden")) return;
      if (!d) { box.textContent = "Доп. данные KANJIDIC2 сейчас недоступны (офлайн)."; return; }
      const onEl = $("#kmOn");
      const kunEl = $("#kmKun");
      if (onEl && (!k.on || k.on === "—") && d.on_readings && d.on_readings.length) onEl.textContent = d.on_readings.join(", ");
      if (kunEl && (!k.kun || k.kun === "—") && d.kun_readings && d.kun_readings.length) kunEl.textContent = d.kun_readings.join(", ");
      const parts = [];
      if (d.stroke_count) parts.push(`<strong>Черт:</strong> ${d.stroke_count}`);
      if (d.grade) parts.push(`<strong>Класс (Япония):</strong> ${d.grade}`);
      if (d.jlpt) parts.push(`<strong>JLPT (старый):</strong> ${d.jlpt}`);
      if (d.heisig_en) parts.push(`<strong>Ключ Heisig:</strong> ${d.heisig_en}`);
      if (d.meanings && d.meanings.length) parts.push(`<br><strong>EN (KANJIDIC2):</strong> ${d.meanings.slice(0, 6).join(", ")}`);
      box.innerHTML = parts.join(" · ") || "Дополнительных полей нет.";
    });

    fetchKanjiWords(ch).then((words) => {
      const wBox = $("#kmExtraWords");
      if (!wBox) return;
      if (!words.length) {
        wBox.innerHTML = "";
        return;
      }
      const items = words.map((item) => {
        const v = (item.variants && item.variants[0]) || {};
        const written = v.written || ch;
        const pron = v.pronounced || "";
        const gloss = (item.meanings && item.meanings[0] && item.meanings[0].glosses) ? item.meanings[0].glosses.slice(0, 2).join(", ") : "";
        return { written, pron, gloss };
      });
      wBox.innerHTML = `
        <strong style="font-size:13px;">Ещё слова из KANJIDIC2 / JMdict:</strong>
        ${items.map((it) => `
          <div class="example-line" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div><strong class="jp">${it.written}</strong> <span style="color:var(--text-muted);font-size:12px;">(${it.pron})</span>${it.gloss ? " — " + it.gloss : ""}</div>
            <button class="audio-btn" data-speak="${it.written}">${ICO.sound}</button>
          </div>
        `).join("")}
      `;
      const autoBox = $("#kmAutoSent");
      if (autoBox && items[0]) {
        const w = items[0].written;
        const sent = `「${w}」という言葉をよく使います。`;
        autoBox.innerHTML = `
          <strong style="font-size:13px;">Пример в контексте:</strong>
          <div class="example-line" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div>
              <div class="jp" style="font-weight:600;">${sent}</div>
              <div style="font-size:12.5px;color:var(--text-muted);">Слово «${w}» (${items[0].pron}) часто используют в речи.</div>
            </div>
            <button class="audio-btn" data-speak="${sent}">${ICO.sound}</button>
          </div>
        `;
      }
    });
  }

  // Grammar Index & Dedicated Deep Grammar Page
  // Grammar Index & Dedicated Deep Grammar Page (compact cards + pagination)
  let grammarPage = 1;
  const GRAMMAR_PER_PAGE = 24;

  function renderGrammar() {
    const levels = ["ALL", "N5", "N4", "N3", "N2", "N1"];
    if (!levels.includes(state.grammarFilter)) state.grammarFilter = "ALL";
    const deep = GRAMMAR_DB.filter((g) => state.grammarFilter === "ALL" || g.level === state.grammarFilter);
    const doneCount = GRAMMAR_DB.filter((g) => state.grammarDone && state.grammarDone[g.id]).length;
    const totalPages = Math.max(1, Math.ceil(deep.length / GRAMMAR_PER_PAGE));
    if (grammarPage > totalPages) grammarPage = totalPages;
    if (grammarPage < 1) grammarPage = 1;
    const slice = deep.slice((grammarPage - 1) * GRAMMAR_PER_PAGE, grammarPage * GRAMMAR_PER_PAGE);

    return `
      <div class="page-head">
        <div>
          <h1>Справочник грамматики</h1>
          <p>${GRAMMAR_DB.length} подробных статей с нюансами, ошибками и примерами · изучено ${doneCount}/${GRAMMAR_DB.length}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn-subtle" data-goto-counters="1">Счётные суффиксы</button>
          <button class="btn-subtle" data-goto="theory">Теория и формы</button>
          <button class="btn-subtle" data-goto-gfc="1">Карточки грамматики →</button>
        </div>
      </div>
      <div class="chips">${levels.map((lv) => {
        const cnt = lv === "ALL" ? GRAMMAR_DB.length : GRAMMAR_DB.filter((g) => g.level === lv).length;
        return `<button class="chip ${state.grammarFilter === lv ? "active" : ""}" data-glvl="${lv}">${lv === "ALL" ? `Все (${cnt})` : `${lv} (${cnt})`}</button>`;
      }).join("")}</div>
      ${slice.length ? `
        <div class="grammar-grid-compact">
          ${slice.map((g) => {
            const done = state.grammarDone && state.grammarDone[g.id];
            return `
              <div class="grammar-tile ${done ? "done" : ""}" data-open-grammar="${g.id}" role="button" tabindex="0">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <span class="pill pill-${g.level.toLowerCase()}" style="font-size:10px;padding:2px 7px;">${g.level}</span>
                  ${done ? `<span style="font-size:11px;color:var(--ok);font-weight:700;">${ICO.check}</span>` : ""}
                </div>
                <div class="grammar-tile-pat">${g.pattern}</div>
                <div class="grammar-tile-title">${g.title}</div>
                <div class="grammar-tile-sum">${g.summary}</div>
              </div>
            `;
          }).join("")}
        </div>
        ${totalPages > 1 ? `
          <div style="display:flex;justify-content:center;align-items:center;gap:10px;margin-top:18px;flex-wrap:wrap;">
            <button class="btn-subtle" id="grammarPrev" ${grammarPage <= 1 ? "disabled" : ""}>← Назад</button>
            <span class="pill">Стр. ${grammarPage} из ${totalPages} (${deep.length} шт.)</span>
            <button class="btn-subtle" id="grammarNext" ${grammarPage >= totalPages ? "disabled" : ""}>Вперёд →</button>
          </div>
        ` : ""}
      ` : `<div class="card">Нет статей для выбранного уровня. Нажми «Все».</div>`}
    `;
  }

  function renderGrammarPage(id) {
    const idx = GRAMMAR_DB.findIndex((g) => g.id === id);
    const g = GRAMMAR_DB[idx];
    if (!g) return renderGrammar();
    const prev = idx > 0 ? GRAMMAR_DB[idx - 1] : null;
    const next = idx < GRAMMAR_DB.length - 1 ? GRAMMAR_DB[idx + 1] : null;
    const isDone = !!(state.grammarDone && state.grammarDone[g.id]);
    return `
      <div class="lesson-page-nav">
        <button class="btn-subtle" data-goto="grammar">← Вся грамматика</button>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${prev ? `<button class="btn-subtle" data-open-grammar="${prev.id}">← ${prev.pattern}</button>` : ""}
          ${next ? `<button class="btn-subtle" data-open-grammar="${next.id}">${next.pattern} →</button>` : ""}
        </div>
      </div>

      <div class="lesson-hero">
        <span class="pill pill-${g.level.toLowerCase()}">JLPT ${g.level} · Грамматика</span>
        <h1 style="color:var(--rose);margin-top:10px;">${g.pattern}</h1>
        <div style="font-size:17px;font-weight:600;margin-bottom:6px;">${g.title}</div>
        <p style="margin:0;color:var(--text-muted);font-size:14.5px;">${g.summary}</p>
      </div>

      <div class="card lesson-section">
        <h2>Формула образования</h2>
        <div class="grammar-formula" style="display:block;font-size:14.5px;padding:10px 14px;">${g.formula}</div>
      </div>

      <div class="card lesson-section">
        <h2>Подробное объяснение и нюансы</h2>
        ${g.details.map((p) => `<p style="margin:0 0 10px;font-size:14.5px;">${p}</p>`).join("")}
      </div>

      <div class="card lesson-section">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
          <h2 style="margin:0;">Примеры с озвучкой</h2>
          <button class="btn-subtle" id="playAllExamples" data-all="${encodeURIComponent(JSON.stringify(g.examples.map((e) => e[0])))}">${ICO.play} Прослушать все</button>
        </div>
        ${g.examples.map(([jp, read, ru]) => `
          <div class="example-line" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <div>
              <div class="jp" style="font-size:16.5px;font-weight:600;">${jp}</div>
              <div style="font-size:12px;color:var(--text-muted);">${read}</div>
              <div style="font-size:13.5px;margin-top:2px;">${ru}</div>
            </div>
            <button class="audio-btn" data-speak="${jp}">${ICO.sound}</button>
          </div>
        `).join("")}
      </div>

      <div class="grid-2" style="margin-bottom:16px;">
        <div class="card">
          <h2 style="margin:0 0 8px;font-size:16px;">В разговорной речи и аниме</h2>
          <p style="margin:0;font-size:14px;color:var(--text-muted);">${g.casual}</p>
        </div>
        <div class="card">
          <h2 style="margin:0 0 8px;font-size:16px;">Отличие от похожих конструкций</h2>
          <p style="margin:0;font-size:14px;color:var(--text-muted);">${g.compare}</p>
        </div>
      </div>

      ${g.mistakes && g.mistakes.length ? `
        <div class="card lesson-section">
          <h2>Частые ошибки и как исправлять</h2>
          ${g.mistakes.map((m) => `
            <div style="padding:10px 12px;background:var(--surface-alt);border-radius:10px;margin-bottom:8px;">
              <div style="color:var(--err);font-size:13.5px;"><strong>× Неверно:</strong> <span class="jp">${m.wrong}</span></div>
              <div style="color:var(--ok);font-size:13.5px;margin-top:3px;"><strong>${ICO.check} Верно:</strong> <span class="jp">${m.right}</span></div>
              <div style="font-size:12.5px;color:var(--text-muted);margin-top:4px;">${m.why}</div>
            </div>
          `).join("")}
        </div>
      ` : ""}

      ${g.tips && g.tips.length ? `
        <div class="card lesson-section">
          <h2>Советы и рекомендации</h2>
          <ul class="breakdown-list">${g.tips.map((t) => `<li>${t}</li>`).join("")}</ul>
        </div>
      ` : ""}

      ${(() => {
        const map = window.NIHONGO_LESSON_GRAMMAR || {};
        const lessonIds = Object.keys(map).filter((lid) => map[lid].includes(g.id));
        const lItems = lessonIds.map((lid) => DATA.lessons.find((x) => x.id === lid)).filter(Boolean);
        if (!lItems.length) return "";
        return `
          <div class="card lesson-section">
            <h2>Изучается в уроках</h2>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              ${lItems.map((ls) => `<button class="btn-subtle" data-open-lesson="${ls.id}">${ls.title} →</button>`).join("")}
            </div>
          </div>
        `;
      })()}

      <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
        <button class="btn-primary" id="toggleGrammarDone" data-gid="${g.id}">
          ${isDone ? `${ICO.check} Изучено (снять отметку)` : "Отметить грамматику изученной (+15 XP)"}
        </button>
        ${next ? `<button class="btn-subtle" data-open-grammar="${next.id}">Следующая: ${next.pattern} →</button>` : ""}
      </div>
    `;
  }

  // Reading (with pagination: 8 texts per page)
  let readingPage = 1;
  const READING_PAGE_SIZE = 8;

  function renderReadingCard(r, opts = {}) {
    const done = !!state.readingsDone[r.id];
    const embedded = !!opts.embedded;
    const cardStyle = embedded
      ? "padding:14px;border-radius:14px;border:1px solid var(--border);border-left:3px solid var(--rose);background:var(--surface-2);min-width:0;max-width:100%;box-sizing:border-box;"
      : "margin-bottom:16px;";
    const cardAttr = embedded ? `data-embedded-reading="${r.id}"` : `class="card" data-reading-card="${r.id}"`;
    return `
          <div ${cardAttr} style="${cardStyle}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
              <div style="min-width:0;flex:1 1 200px;">
                <span class="pill pill-${r.level === "0" ? "n5" : r.level.toLowerCase()}">${r.level === "0" ? "Этап 0" : r.level}</span>
                <strong style="margin-left:8px;font-size:${embedded ? "15.5px" : "17px"};">${r.title}</strong>
                <div style="font-size:12.5px;color:var(--text-muted);margin-top:2px;">${r.subtitle}</div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                <button type="button" class="audio-btn" data-speak="${r.plain}">${ICO.sound} Озвучить</button>
                <button type="button" class="btn-subtle" data-rdone="${r.id}">${done ? `${ICO.check} Прочитано` : "Прочитано (+15 XP)"}</button>
                ${embedded ? `<button type="button" class="btn-subtle" data-open-reading="${r.id}" style="font-size:11.5px;padding:6px 10px;" title="Показать, где этот текст находится в разделе Чтение">Где в Чтении →</button>` : ""}
              </div>
            </div>
            <div class="reading-text" style="max-width:100%;overflow-wrap:anywhere;">${r.html}</div>
            <div class="reveal-stack">
              <details class="reveal-box reveal-translation">
                <summary class="reveal-summary">
                  <span class="reveal-label">${ICO.translate} Перевод</span>
                  ${ICO.chevron}
                </summary>
                <div class="reveal-body" style="white-space:pre-line;">${r.translation}</div>
              </details>
              <details class="reveal-box reveal-notes">
                <summary class="reveal-summary">
                  <span class="reveal-label">${ICO.notes} Подробный разбор текста</span>
                  ${ICO.chevron}
                </summary>
                <div class="reveal-body">
                  ${(() => {
                    const bd = window.NIHONGO_READING_BREAKDOWNS && window.NIHONGO_READING_BREAKDOWNS[r.id];
                    if (!bd) return `<ul class="breakdown-list">${r.notes.map((n) => `<li>${n}</li>`).join("")}</ul>`;
                    const gHtml = bd.grammar && bd.grammar.length ? `
                      <div class="bd-section">
                        <div class="bd-title">Основная грамматика</div>
                        <div class="bd-grammar-list">
                          ${bd.grammar.map((g) => `
                            <div class="bd-grammar-item">
                              <div class="bd-grammar-top">
                                <span class="bd-pat jp">${g.pat}</span>
                                ${g.gid ? `<button type="button" class="bd-glink" data-open-grammar="${g.gid}">Открыть правило →</button>` : ""}
                              </div>
                              <div class="bd-exp">${g.exp}</div>
                            </div>
                          `).join("")}
                        </div>
                      </div>` : "";
                    const vHtml = bd.vocab && bd.vocab.length ? `
                      <div class="bd-section">
                        <div class="bd-title">Ключевая лексика</div>
                        <div class="bd-vocab-grid">
                          ${bd.vocab.map((w) => `
                            <div class="bd-vocab-chip">
                              <span class="bd-w-jp jp">${w.jp}</span>
                              <span class="bd-w-rd">${w.read}</span>
                              <span class="bd-w-ru">${w.ru}</span>
                            </div>
                          `).join("")}
                        </div>
                      </div>` : "";
                    const rHtml = (bd.rest && bd.rest.length) || (bd.phrases && bd.phrases.length) ? `
                      <div class="bd-section bd-section-minor">
                        <div class="bd-title bd-title-minor">Остальные слова и фразы (без белых пятен)</div>
                        ${bd.rest && bd.rest.length ? `
                          <div class="bd-rest-list">
                            ${bd.rest.map((w) => `
                              <span class="bd-rest-item"><strong class="jp">${w.jp}</strong> <small>${w.read}</small> — ${w.ru}</span>
                            `).join("")}
                          </div>` : ""}
                        ${bd.phrases && bd.phrases.length ? `
                          <div class="bd-phrases">
                            ${bd.phrases.map((ph) => `
                              <div class="bd-phrase-row"><span class="jp">${ph.jp}</span><span class="bd-phrase-sep">→</span><span>${ph.ru}</span></div>
                            `).join("")}
                          </div>` : ""}
                      </div>` : "";
                    return gHtml + vHtml + rHtml;
                  })()}
                </div>
              </details>
            </div>
          </div>
        `;
  }

  function renderReading() {
    const levels = ["ALL", "0", "N5", "N4", "N3", "N2", "N1"];
    const items = DATA.readings.filter((r) => state.readingFilter === "ALL" || r.level === state.readingFilter);
    const totalPages = Math.max(1, Math.ceil(items.length / READING_PAGE_SIZE));
    if (readingPage > totalPages) readingPage = totalPages;
    if (readingPage < 1) readingPage = 1;
    const slice = items.slice((readingPage - 1) * READING_PAGE_SIZE, readingPage * READING_PAGE_SIZE);
    return `
      <div class="page-head">
        <div><h1>Тексты и чтение</h1><p>${DATA.readings.length} градуированных текстов от каны до N1 · показано ${slice.length} из ${items.length}</p></div>
        <button class="btn-subtle" id="toggleFurigana">${state.showFurigana ? "Скрыть фуригану" : "Показать фуригану"}</button>
      </div>
      <div class="chips">${levels.map((lv) => `<button class="chip ${state.readingFilter === lv ? "active" : ""}" data-rlvl="${lv}">${lv === "ALL" ? "Все тексты" : (lv === "0" ? "Этап 0 (Кана)" : lv)}</button>`).join("")}</div>
      ${slice.map((r) => renderReadingCard(r)).join("")}
      ${totalPages > 1 ? `
        <div style="display:flex;justify-content:center;align-items:center;gap:10px;margin-top:18px;flex-wrap:wrap;">
          <button class="btn-subtle" id="readingPrev" ${readingPage <= 1 ? "disabled" : ""}>← Назад</button>
          <span class="pill">Стр. ${readingPage} / ${totalPages}</span>
          <button class="btn-subtle" id="readingNext" ${readingPage >= totalPages ? "disabled" : ""}>Вперёд →</button>
        </div>
      ` : ""}
    `;
  }

  // Anime Dojo view + Context Quiz
  let aqItem = null;
  let aqLocked = false;
  function pickAnimeQuiz() {
    const pool = ANIME.phrases;
    const target = pool[Math.floor(Math.random() * pool.length)];
    const opts = new Set([target.jp]);
    while (opts.size < 4) opts.add(pool[Math.floor(Math.random() * pool.length)].jp);
    aqItem = { scene: target.scene, meaning: target.meaning, ans: target.jp, options: Array.from(opts).sort(() => Math.random() - 0.5) };
    aqLocked = false;
  }

  function renderAnime() {
    if (!aqItem) pickAnimeQuiz();
    const cats = ["ALL", "Реакции", "Эмоции", "Поддержка", "Поворот", "Действие"];
    const items = ANIME.phrases.filter((p) => state.animeFilter === "ALL" || p.cat === state.animeFilter);
    return `
      <div class="page-head">
        <div>
          <h1>漫画・アニメ道場 — Обучение по манге и аниме</h1>
          <p>Главы в формате манга-панелей, сокращения живой речи, роли персонажей и квиз по сценам</p>
        </div>
        <button class="btn-subtle" id="toggleFuriganaAnime">${state.showFurigana ? "Скрыть фуригану" : "Показать фуригану"}</button>
      </div>

      <div class="page-head" style="margin-top:4px;">
        <div><h1 style="font-size:20px;">Манга-главы (N5 → N2)</h1><p>Читай панели по порядку, включай озвучку реплик и смотри разбор живой речи</p></div>
      </div>

      ${MANGA.episodes.map((ep) => {
        const done = !!state.readingsDone[ep.id];
        return `
          <div class="card" style="margin-bottom:18px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <div>
                <span class="sfx-badge">${ep.chapter}</span>
                <span class="pill pill-${ep.level.toLowerCase()}" style="margin-left:6px;">${ep.level} · ${ep.genre}</span>
                <div style="font-family:var(--font-serif);font-size:19px;font-weight:700;margin-top:6px;">${ep.title}</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn-subtle" data-rdone="${ep.id}">${done ? `${ICO.check} Глава пройдена` : "Пройдена (+25 XP)"}</button>
              </div>
            </div>
            <div class="manga-grid">
              ${ep.panels.map((p, i) => `
                <div class="manga-panel">
                  <span class="manga-panel-num">0${i + 1}</span>
                  <span class="manga-sfx">${p.sfx}</span>
                  <div class="manga-speaker">${p.speaker}</div>
                  <div class="manga-bubble">${p.line}</div>
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                    <button class="audio-btn" data-speak="${p.plain}">${ICO.sound} Реплика</button>
                  </div>
                  <details class="reveal-box reveal-manga">
                    <summary class="reveal-summary">
                      <span class="reveal-label">${ICO.translate} Перевод и разбор</span>
                      ${ICO.chevron}
                    </summary>
                    <div class="reveal-body">
                      <div style="font-size:13.5px;margin-bottom:6px;color:var(--text);"><strong>${p.ru}</strong></div>
                      <div class="manga-note">${p.note}</div>
                    </div>
                  </details>
                </div>
              `).join("")}
            </div>
          </div>
        `;
      }).join("")}

      <div class="page-head"><div><h1 style="font-size:20px;">Живой японский из аниме vs учебник</h1><p>Сокращения, без которых невозможно понять реальную речь и диалоги манги</p></div></div>
      <div class="card" style="padding:0;overflow-x:auto;margin-bottom:20px;">
        <table class="manga-table">
          <thead><tr><th>В аниме / манге</th><th>В учебнике</th><th>Смысл</th><th>Пример</th><th>Тон</th></tr></thead>
          <tbody>
            ${MANGA.contractions.map((c) => `
              <tr>
                <td class="jp" style="font-weight:700;color:var(--vermilion);">${c.anime}</td>
                <td class="jp">${c.textbook}</td>
                <td>${c.meaning}</td>
                <td><span class="jp">${c.ex}</span> <button class="audio-btn" data-speak="${c.ex.split(" ")[0]}">${ICO.sound}</button></td>
                <td><span class="pill">${c.tone}</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      <div class="page-head"><div><h1 style="font-size:20px;">Ролевая речь (役割語)</h1><p>Как по одному местоимению сразу узнать характер персонажа</p></div></div>
      <div class="grid-2" style="margin-bottom:22px;">
        ${MANGA.roles.map((r) => `
          <div class="card">
            <div class="jp" style="font-family:var(--font-serif);font-size:18px;font-weight:700;">${r.label}</div>
            <div style="font-size:13px;font-weight:600;color:var(--vermilion);margin-top:4px;">${r.archetype}</div>
            <div style="font-size:13px;color:var(--text-muted);margin-top:4px;">${r.note}</div>
          </div>
        `).join("")}
      </div>

      <div class="card quiz-box" style="margin-bottom:20px;">
        <span class="sfx-badge">クイズ · Угадай фразу по сцене (+15 XP)</span>
        <p style="font-size:16px;font-weight:600;margin:14px auto 16px;max-width:560px;">«${aqItem.scene}»</p>
        <div class="quiz-options">
          ${aqItem.options.map((opt) => `<button class="quiz-opt jp" data-aqopt="${opt}">${opt}</button>`).join("")}
        </div>
        <div style="margin-top:14px;">
          <button class="btn-primary" id="nextAnimeQuiz">Следующая сцена →</button>
        </div>
      </div>

      <div class="chips">
        ${cats.map((c) => `<button class="chip ${state.animeFilter === c ? "active" : ""}" data-acat="${c}">${c === "ALL" ? "Все фразы" : c}</button>`).join("")}
      </div>

      <div class="grid-3" style="margin-bottom:22px;">
        ${items.map((p) => {
          const done = !!state.animeLearned[p.id];
          return `
            <div class="card anime-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <span class="pill pill-${p.level.toLowerCase()}">${p.level} · ${p.cat}</span>
                <button class="audio-btn" data-speak="${p.jp}">${ICO.sound}</button>
              </div>
              <div class="anime-jp">${p.jp}</div>
              <div style="font-size:12.5px;color:var(--text-muted);">${p.reading}</div>
              <div style="font-size:15px;font-weight:700;">${p.meaning}</div>
              <div class="anime-scene">${p.scene}</div>
              <div style="font-size:12px;color:var(--text-muted);">${p.note}</div>
              <button class="btn-subtle" data-adone="${p.id}" style="margin-top:auto;">${done ? `${ICO.check} В копилке` : "Запомнил (+10 XP)"}</button>
            </div>
          `;
        }).join("")}
      </div>

      <div class="page-head"><div><h1>Звуки манги (オノマトペ)</h1><p>Слова-эффекты, которые постоянно встречаются в манге и аниме</p></div></div>
      <div class="grid-3">
        ${ANIME.sfx.map((s) => `
          <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <div>
              <span class="sfx-badge">${s.jp}</span>
              <div style="font-size:12px;color:var(--text-muted);margin-top:6px;">${s.romaji}</div>
              <div style="font-size:13.5px;margin-top:2px;">${s.ru}</div>
            </div>
            <button class="audio-btn" data-speak="${s.jp}">${ICO.sound}</button>
          </div>
        `).join("")}
      </div>
    `;
  }

  // Flashcards (Words + Grammar decks!)
  function renderFlashcards() {
    const isGram = state.fcDeck === "grammar";
    const levels = isGram ? ["ALL", "N5", "N4", "N3"] : ["ALL", "N5", "N4", "N3", "N2", "N1"];
    const source = isGram
      ? GRAMMAR_DB.map((g) => ({ id: g.id, level: g.level, word: g.pattern, reading: g.formula, meaning: `${g.title} — ${g.summary}`, ex: g.examples[0] ? g.examples[0][0] : "" }))
      : DATA.flashcards.map((v) => ({ ...v, ex: v.word }));
    const pool = source.filter((v) => state.fcFilter === "ALL" || v.level === state.fcFilter);
    const idx = pool.length ? state.fcIndex % pool.length : 0;
    const card = pool[idx];
    const knownMap = isGram ? (state.grammarDone || {}) : state.vocabKnown;
    return `
      <div class="page-head"><div><h1>Карточки (SRS)</h1><p>Переключайся между словами и грамматикой · нажми на карточку</p></div></div>
      <div class="chips">
        <button class="chip ${!isGram ? "active" : ""}" data-fcdeck="vocab">Слова (${DATA.flashcards.length})</button>
        <button class="chip ${isGram ? "active" : ""}" data-fcdeck="grammar">Грамматика (${GRAMMAR_DB.length})</button>
      </div>
      <div class="chips">${levels.map((lv) => `<button class="chip ${state.fcFilter === lv ? "active" : ""}" data-flvl="${lv}">${lv === "ALL" ? "Все уровни" : lv}</button>`).join("")}</div>
      ${card ? `
        <div class="flashcard-wrap">
          <div style="font-size:13px;color:var(--text-muted);margin-bottom:10px;">
            Карточка ${idx + 1} из ${pool.length} · <span class="pill pill-${card.level.toLowerCase()}">${card.level}</span>${knownMap[card.id] ? ` · ${ICO.check} Знаю` : ""}
          </div>
          <div class="flashcard" id="fcBox">
            <div class="fc-word" style="${isGram ? "font-size:32px;" : ""}">${card.word}</div>
            ${state.fcFlipped ? `<div class="fc-reading" style="font-size:14px;">${card.reading}</div><div class="fc-mean" style="font-size:17px;">${card.meaning}</div>` : `<div style="font-size:13px;color:var(--text-muted);margin-top:8px;">Нажми, чтобы увидеть разбор</div>`}
          </div>
          <div class="fc-actions">
            ${card.ex ? `<button class="btn-subtle" data-speak="${card.ex}">${ICO.sound} Озвучить</button>` : ""}
            ${isGram ? `<button class="btn-subtle" data-open-grammar="${card.id}">Полная статья</button>` : ""}
            <button class="btn-subtle" id="fcRepeat">Повторить</button>
            <button class="btn-primary" id="fcKnow" data-vid="${card.id}">${ICO.check} Знаю (+5 XP)</button>
          </div>
        </div>
      ` : `<div class="card">Нет карточек для этого фильтра.</div>`}
    `;
  }

  // Dedicated Pure Theory & Counters view
  let theoryTab = "forms";
  let counterLvl = "ALL";

  function renderTheoryLinks(ref) {
    if (!ref) return "";
    const parts = [];
    if (ref.gid && GRAMMAR_DB.some((x) => x.id === ref.gid)) {
      parts.push(`<button type="button" class="bd-glink" data-open-grammar="${ref.gid}">Правило →</button>`);
    }
    if (ref.lid && DATA.lessons.some((x) => x.id === ref.lid)) {
      parts.push(`<button type="button" class="bd-glink" data-open-lesson="${ref.lid}">Урок ${ref.lid.toUpperCase()} →</button>`);
    }
    return parts.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">${parts.join("")}</div>` : "";
  }

  function renderTheory() {
    const cItems = THEORY.counters.filter((c) => counterLvl === "ALL" || c.level === counterLvl);
    const tl = THEORY.links || {};
    return `
      <div class="page-head">
        <div>
          <h1>Теория японского языка</h1>
          <p>Системный справочник с перекрёстными ссылками на уроки и карточки грамматики</p>
        </div>
      </div>
      <div class="chips">
        <button class="chip ${theoryTab === "forms" ? "active" : ""}" data-ttab="forms">Формы глаголов (${THEORY.allVerbForms.length})</button>
        <button class="chip ${theoryTab === "adj" ? "active" : ""}" data-ttab="adj">Прилагательные (い / な)</button>
        <button class="chip ${theoryTab === "particles" ? "active" : ""}" data-ttab="particles">Частицы (${(THEORY.particles || []).length})</button>
        <button class="chip ${theoryTab === "counters" ? "active" : ""}" data-ttab="counters">Счётные суффиксы (${THEORY.counters.length})</button>
        ${THEORY.keigoVerbs ? `<button class="chip ${theoryTab === "keigo" ? "active" : ""}" data-ttab="keigo">Кэйго и стили (${THEORY.keigoVerbs.length})</button>` : ""}
        ${THEORY.pronouns ? `<button class="chip ${theoryTab === "pronouns" ? "active" : ""}" data-ttab="pronouns">Местоимения (${THEORY.pronouns.length})</button>` : ""}
      </div>

      ${theoryTab === "forms" ? `
        <div class="grid-3" style="margin-bottom:18px;">
          ${THEORY.verbGroups.map((g) => `
            <div class="card">
              <strong style="color:var(--rose);font-size:14.5px;">${g.name}</strong>
              <p style="font-size:13px;margin:8px 0 6px;">${g.rule}</p>
              <div class="jp" style="font-size:12.5px;color:var(--text-muted);margin-bottom:6px;">${g.examples}</div>
              <div style="font-size:12px;color:var(--gold);background:var(--gold-soft);padding:7px 9px;border-radius:8px;">${g.trap}</div>
            </div>
          `).join("")}
        </div>
        <div class="card" style="padding:0;overflow-x:auto;">
          <table class="manga-table">
            <thead><tr><th>Форма</th><th>Для чего нужна</th><th>Группа I</th><th>Группа II</th><th>Группа III</th></tr></thead>
            <tbody>
              ${THEORY.allVerbForms.map((f) => `
                <tr>
                  <td style="font-weight:700;color:var(--rose);white-space:nowrap;">${f.name}${renderTheoryLinks(tl.forms && tl.forms[f.name])}</td>
                  <td>${f.role}</td>
                  <td class="jp">${f.g1}</td>
                  <td class="jp">${f.g2}</td>
                  <td class="jp">${f.g3}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <p style="font-size:12px;color:var(--text-muted);margin-top:8px;">* Звёздочкой отмечены главные исключения: 行く→行って/行った, ある→ない.</p>
      ` : ""}

      ${theoryTab === "adj" ? `
        <div class="card" style="padding:0;overflow-x:auto;margin-bottom:14px;">
          <table class="manga-table">
            <thead><tr><th>Форма</th><th>い-прилагательные</th><th>な-прилагательные</th></tr></thead>
            <tbody>
              ${THEORY.adjectives.map((a) => `
                <tr>
                  <td style="font-weight:600;">${a.form}</td>
                  <td class="jp">${a.iAdj}</td>
                  <td class="jp">${a.naAdj}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <strong style="color:var(--rose);">Главные ловушки прилагательных:</strong>
            ${renderTheoryLinks(tl.adj)}
          </div>
          <ul class="breakdown-list">
            <li><strong>いい (хороший)</strong> — спрягается от основы <strong>よ-</strong>: よくない, よかった, よくなかった, よくて.</li>
            <li><strong>きれい (красивый/чистый), ゆうめい (знаменитый), きらい (нелюбимый)</strong> — оканчиваются на い, но относятся к <strong>な-прилагательным</strong>!</li>
            <li>Перед существительным у い-прилагательного ничего не добавляется (高い山), а у な-прилагательного ставится <strong>な</strong> (静かな街).</li>
          </ul>
        </div>
      ` : ""}

      ${theoryTab === "particles" ? `
        <div class="card" style="padding:0;overflow-x:auto;">
          <table class="manga-table">
            <thead><tr><th>Частица</th><th>Роль</th><th>Пример</th><th>Важная ловушка</th></tr></thead>
            <tbody>
              ${(THEORY.particles || []).map((pt) => `
                <tr>
                  <td class="jp" style="font-weight:700;color:var(--rose);white-space:nowrap;">${pt.p}${renderTheoryLinks(tl.particles && tl.particles[pt.p])}</td>
                  <td>${pt.role}</td>
                  <td class="jp">${pt.ex}</td>
                  <td style="font-size:12.5px;color:var(--text-muted);">${pt.trap || ""}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      ` : ""}

      ${theoryTab === "counters" ? `
        <div class="chips">
          ${["ALL", "N5", "N4", "N3", "N2"].map((lv) => `<button class="chip ${counterLvl === lv ? "active" : ""}" data-clvl="${lv}">${lv === "ALL" ? "Все уровни" : lv}</button>`).join("")}
        </div>
        <div class="grammar-grid-compact">
          ${cItems.map((c) => `
            <div class="grammar-tile" data-open-counter="${c.suffix}" role="button" tabindex="0">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <span class="pill pill-${c.level.toLowerCase()}" style="font-size:10px;padding:2px 7px;">${c.level}</span>
                <span style="font-size:10.5px;color:var(--text-muted);">${c.reading}</span>
              </div>
              <div class="grammar-tile-pat">${c.suffix}</div>
              <div class="grammar-tile-title">${c.forWhat}</div>
              <div class="grammar-tile-sum">${c.warn}</div>
            </div>
          `).join("")}
        </div>
      ` : ""}

      ${theoryTab === "keigo" && THEORY.keigoVerbs ? `
        <div class="grid-2" style="margin-bottom:16px;">
          ${(THEORY.keigoLevels || []).map((lv) => `
            <div class="card">
              <div style="font-weight:700;color:var(--rose);margin-bottom:4px;">${lv.title}</div>
              <div style="font-size:13px;color:var(--text-muted);margin-bottom:6px;">${lv.desc}</div>
              <div class="jp" style="font-size:13.5px;font-weight:600;">${lv.ex}</div>
            </div>
          `).join("")}
        </div>
        <div class="card" style="padding:0;overflow-x:auto;">
          <table class="manga-table">
            <thead><tr><th>Базовый глагол</th><th>尊敬語 (о собеседнике)</th><th>謙譲語 (о себе)</th></tr></thead>
            <tbody>
              ${THEORY.keigoVerbs.map((v) => `
                <tr>
                  <td style="font-weight:700;">${v.base}</td>
                  <td class="jp">${v.sonkei}</td>
                  <td class="jp">${v.kenjou}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      ` : ""}

      ${theoryTab === "pronouns" && THEORY.pronouns ? `
        <div class="grid-2">
          ${THEORY.pronouns.map((pr) => `
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                <span class="jp" style="font-size:16px;font-weight:700;color:var(--rose);">${pr.word}</span>
                <span class="pill pill-n5" style="font-size:10px;padding:2px 7px;">${pr.kind} · ${pr.tone}</span>
              </div>
              <div style="font-size:13px;color:var(--text-muted);line-height:1.45;">${pr.note}</div>
              ${renderTheoryLinks(tl.pronouns && tl.pronouns[pr.word])}
            </div>
          `).join("")}
        </div>
      ` : ""}
    `;
  }

  function openCounterModal(suffix) {
    const c = THEORY.counters.find((x) => x.suffix === suffix);
    const det = (window.NIHONGO_COUNTERS_DETAIL && window.NIHONGO_COUNTERS_DETAIL[suffix]) || { table: [], sentences: [] };
    if (!c) return;
    openModal(`
      <div style="padding-right:34px;">
        <span class="pill pill-${c.level.toLowerCase()}">${c.level} · Счётный суффикс</span>
        <h2 class="jp" style="margin:8px 0 4px;font-size:28px;color:var(--rose);">${c.suffix} <span style="font-size:15px;color:var(--text-muted);font-weight:400;">(${c.reading})</span></h2>
        <div style="font-weight:600;font-size:15px;margin-bottom:10px;">${c.forWhat}</div>
      </div>
      <div style="font-size:12.5px;color:var(--gold);background:var(--gold-soft);padding:8px 11px;border-radius:9px;margin-bottom:14px;">${c.warn}</div>
      ${det.table.length ? `
        <strong style="font-size:13px;">Произношение и написание (звёздочкой отмечены исключения):</strong>
        <div style="margin:8px 0 16px;overflow-x:auto;border:1px solid var(--border);border-radius:10px;">
          <table class="manga-table">
            <thead><tr><th>№</th><th>Кандзи</th><th>Чтение</th></tr></thead>
            <tbody>
              ${det.table.map(([num, kj, rd, exc]) => `
                <tr>
                  <td style="font-weight:600;">${num}</td>
                  <td class="jp" style="font-weight:700;">${kj}</td>
                  <td class="jp" style="${exc ? "color:var(--rose);font-weight:700;" : ""}">${rd}${exc ? " *" : ""}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      ` : ""}
      ${det.rule ? `<div style="font-size:12.5px;color:var(--text-muted);background:var(--surface-alt);padding:8px 11px;border-radius:9px;margin-bottom:12px;"><strong>Как работают большие числа (11+):</strong> ${det.rule}</div>` : ""}
      ${det.higher && det.higher.length ? `
        <strong style="font-size:13px;">Важные исключения свыше 10 (11–1000+):</strong>
        <div style="margin:8px 0 16px;overflow-x:auto;border:1px solid var(--border);border-radius:10px;">
          <table class="manga-table">
            <thead><tr><th>№</th><th>Кандзи</th><th>Чтение</th></tr></thead>
            <tbody>
              ${det.higher.map(([num, kj, rd, exc]) => `
                <tr>
                  <td style="font-weight:600;">${num}</td>
                  <td class="jp" style="font-weight:700;">${kj}</td>
                  <td class="jp" style="${exc ? "color:var(--rose);font-weight:700;" : ""}">${rd}${exc ? " *" : ""}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      ` : ""}
      ${det.sentences.length ? `
        <strong style="font-size:13px;">Примеры в предложениях:</strong>
        ${det.sentences.map(([jp, read, ru]) => `
          <div class="example-line" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div>
              <div class="jp" style="font-weight:600;">${jp}</div>
              <div style="font-size:11.5px;color:var(--text-muted);">${read}</div>
              <div style="font-size:12.5px;">${ru}</div>
            </div>
            <button class="audio-btn" data-speak="${jp}">${ICO.sound}</button>
          </div>
        `).join("")}
      ` : ""}
    `);
  }

  const KANJI_SKIP_SELECTOR = "button, a, input, textarea, select, script, style, rt, rp, svg, option, summary, .k-tap, [data-kanji], .modal-kanji-big, .flashcard, .lg-watermark, .hero-jp, .brand-mark";
  const KANJI_RE = /([\u4e00-\u9faf\u3400-\u4dbf])/g;
  function linkifyAllKanji(root) {
    if (!root || !document.createTreeWalker) return;
    const nodes = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !/[\u4e00-\u9faf\u3400-\u4dbf]/.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
        const p = node.parentElement;
        if (!p || p.closest(KANJI_SKIP_SELECTOR)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let cur;
    while ((cur = walker.nextNode())) nodes.push(cur);
    nodes.forEach((tn) => {
      const frag = document.createDocumentFragment();
      const parts = tn.nodeValue.split(KANJI_RE);
      parts.forEach((part) => {
        if (!part) return;
        if (part.length === 1 && /[\u4e00-\u9faf\u3400-\u4dbf]/.test(part)) {
          const sp = document.createElement("span");
          sp.className = "k-tap";
          sp.dataset.kch = part;
          sp.textContent = part;
          frag.appendChild(sp);
        } else {
          frag.appendChild(document.createTextNode(part));
        }
      });
      if (tn.parentNode) tn.parentNode.replaceChild(frag, tn);
    });
  }

  function render() {
    const content = $("#content");
    switch (state.view) {
      case "kana": content.innerHTML = renderKana(); break;
      case "lessons": content.innerHTML = renderLessons(); break;
      case "lesson": content.innerHTML = renderLessonPage(state.activeLessonId); break;
      case "kanji": content.innerHTML = renderKanji(); break;
      case "grammar": content.innerHTML = renderGrammar(); break;
      case "grammar-page": content.innerHTML = renderGrammarPage(state.activeGrammarId); break;
      case "theory": content.innerHTML = renderTheory(); break;
      case "reading": content.innerHTML = renderReading(); break;
      case "anime": content.innerHTML = renderAnime(); break;
      case "flashcards": content.innerHTML = renderFlashcards(); break;
      default: content.innerHTML = renderDashboard();
    }
    linkifyAllKanji(content);
    bindViewEvents();
  }

  function bindViewEvents() {
    $$("[data-goto]").forEach((el) => el.addEventListener("click", () => setView(el.dataset.goto)));
    $$("[data-mentor]").forEach((el) => el.addEventListener("click", () => {
      state.mentor = el.dataset.mentor;
      save();
      render();
    }));
    $$("[data-open-voice]").forEach((el) => el.addEventListener("click", () => openVoiceModal()));
    $$("[data-speak]").forEach((el) => el.addEventListener("click", (e) => {
      e.stopPropagation();
      speak(el.dataset.speak, el.dataset.mentorVoice || state.mentor || "yuu");
    }));
    $$("[data-speak-seq]").forEach((el) => el.addEventListener("click", () => {
      try {
        const pairs = JSON.parse(decodeURIComponent(el.dataset.speakSeq));
        if (!("speechSynthesis" in window) || !pairs.length) return;
        window.speechSynthesis.cancel();
        pairs.forEach(([txt, who]) => window.speechSynthesis.speak(createUtterance(txt, who)));
      } catch {}
    }));
    $("#playAllExamples")?.addEventListener("click", (e) => {
      try { speakSequence(JSON.parse(decodeURIComponent(e.currentTarget.dataset.all))); } catch {}
    });

    // Kana
    $$("[data-ktab]").forEach((b) => b.addEventListener("click", () => { state.kanaTab = b.dataset.ktab; quizItem = null; save(); render(); }));
    $$("[data-ksub]").forEach((b) => b.addEventListener("click", () => { state.kanaSub = b.dataset.ksub; save(); render(); }));
    $("#toggleRomaji")?.addEventListener("click", () => { state.showRomaji = !state.showRomaji; save(); render(); });
    $$("[data-qopt]").forEach((b) => b.addEventListener("click", () => {
      if (quizLocked) return;
      quizLocked = true; quizTotal += 1;
      if (b.dataset.qopt === quizItem.romaji) {
        b.classList.add("correct"); quizScore += 1; speak(quizItem.char); addXp(5, "Кана");
      } else {
        b.classList.add("wrong"); $(`[data-qopt="${quizItem.romaji}"]`)?.classList.add("correct");
      }
      const sp = $(".quiz-box .pill"); if (sp) sp.textContent = `Счёт: ${quizScore} / ${quizTotal}`;
    }));
    $("#nextQuiz")?.addEventListener("click", () => { pickQuizItem(); render(); });

    // Mark/unmark entire lesson level from the card header
    $$("[data-mark-level]").forEach((el) => el.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      const lvl = el.dataset.markLevel;
      const items = DATA.lessons.filter((l) => l.level === lvl);
      if (!items.length) return;
      const allDone = items.every((l) => !!state.lessonsDone[l.id]);
      let delta = 0;
      items.forEach((l) => {
        const was = !!state.lessonsDone[l.id];
        const next = !allDone;
        state.lessonsDone[l.id] = next;
        if (next && !was) delta += 30;
        if (!next && was) delta -= 30;
      });
      if (delta !== 0) addXp(delta, allDone ? `Уровень ${lvl} снят` : `Уровень ${lvl} пройден`);
      else save();
      render();
    }));
    // Lessons list (smooth CSS accordion toggle without full re-render flicker)
    const syncToggleAllBtn = () => {
      const tb = $("#toggleAllLessons");
      if (!tb) return;
      const anyOpen = ["0", "N5", "N4", "N3", "N2", "N1"].some((lv) => state.lessonsCollapsed && state.lessonsCollapsed[lv] === false);
      tb.textContent = anyOpen ? "Свернуть все" : "Развернуть все";
    };
    $$("[data-toggle-lgroup]").forEach((btn) => btn.addEventListener("click", (e) => {
      if (e.target.closest("[data-mark-level]")) return;
      const lvl = btn.dataset.toggleLgroup;
      if (!state.lessonsCollapsed) state.lessonsCollapsed = {};
      const nextCollapsed = !(state.lessonsCollapsed[lvl] !== false);
      state.lessonsCollapsed[lvl] = nextCollapsed;
      const card = btn.closest(".lesson-group-card");
      if (card) {
        card.classList.toggle("is-collapsed", nextCollapsed);
        btn.setAttribute("aria-expanded", nextCollapsed ? "false" : "true");
      }
      syncToggleAllBtn();
      save();
    }));
    $("#toggleAllLessons")?.addEventListener("click", () => {
      const lvls = ["0", "N5", "N4", "N3", "N2", "N1"];
      const anyOpen = lvls.some((lv) => state.lessonsCollapsed && state.lessonsCollapsed[lv] === false);
      const nextVal = anyOpen;
      state.lessonsCollapsed = { "0": nextVal, "N5": nextVal, "N4": nextVal, "N3": nextVal, "N2": nextVal, "N1": nextVal };
      $$(".lesson-group-card").forEach((card) => {
        card.classList.toggle("is-collapsed", nextVal);
        const b = card.querySelector("[data-toggle-lgroup]");
        if (b) b.setAttribute("aria-expanded", nextVal ? "false" : "true");
      });
      syncToggleAllBtn();
      save();
    });
    $$("[data-lesson]").forEach((cb) => cb.addEventListener("change", () => {
      const was = !!state.lessonsDone[cb.dataset.lesson];
      state.lessonsDone[cb.dataset.lesson] = cb.checked;
      if (cb.checked && !was) addXp(30, "Урок пройден");
      else if (!cb.checked && was) addXp(-30, "Урок снят");
      else save();
      render();
    }));

    // Lazy-load exact Jōyō kanji slice for this lesson when drawer opens
    const joyoDetails = $("[data-lesson-joyo]");
    if (joyoDetails) {
      joyoDetails.addEventListener("toggle", async () => {
        if (!joyoDetails.open || joyoDetails.dataset.loaded) return;
        joyoDetails.dataset.loaded = "1";
        const lid = joyoDetails.dataset.lessonJoyo;
        const lvl = joyoDetails.dataset.lessonLvl;
        const body = $("#lessonJoyoBody");
        if (!body) return;
        const allForLvl = await fetchGradeKanji(lvl);
        const ls = DATA.lessons.filter((x) => x.level === lvl);
        const idx = ls.findIndex((x) => x.id === lid);
        if (!allForLvl.length || idx < 0) {
          body.innerHTML = `<div style="font-size:12.5px;color:var(--text-muted);">Не удалось загрузить базу KANJIDIC2 (нужен интернет).</div>`;
          return;
        }
        const chunk = Math.ceil(allForLvl.length / ls.length);
        const slice = allForLvl.slice(idx * chunk, (idx + 1) * chunk);
        const localMap = new Map(DATA.kanji.map((k) => [k.c, k]));
        body.innerHTML = `
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">
            Урок ${idx + 1} из ${ls.length} · показано <strong>${slice.length}</strong> из <strong>${allForLvl.length}</strong> дзёё-кандзи уровня ${lvl} (нажми на любой для порядка черт и слов)
          </div>
          <div class="kanji-grid" style="grid-template-columns:repeat(auto-fill,minmax(56px,1fr));gap:6px;">
            ${slice.map((ch) => {
              const loc = localMap.get(ch);
              return `<div class="kanji-tile ${state.kanjiLearned[ch] ? "learned" : ""}" data-kanji="${ch}" style="padding:7px 4px;">
                <div class="kanji-glyph" style="font-size:24px;">${ch}</div>
                ${loc ? `<div class="kanji-mean" style="font-size:9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${loc.m}</div>` : ""}
              </div>`;
            }).join("")}
          </div>
        `;
      });
    }

    // Dedicated Lesson page
    $$("[data-pick]").forEach((b) => b.addEventListener("click", () => {
      builderPicked.push(b.dataset.pick); builderResult = ""; render();
    }));
    $$("[data-unpick]").forEach((b) => b.addEventListener("click", () => {
      builderPicked.splice(Number(b.dataset.unpick), 1); builderResult = ""; render();
    }));
    $("#clearBuilder")?.addEventListener("click", () => { resetBuilder(); render(); });
    $("#checkBuilder")?.addEventListener("click", (e) => {
      const ans = e.currentTarget.dataset.ans;
      const got = builderPicked.join(" ").trim();
      if (got === ans) {
        builderResult = "✓ Верно! Отличная работа!";
        speak(ans.replace(/\s+/g, ""));
        addXp(20, "Сборка фразы");
      } else {
        builderResult = `× Почти! Попробуй ещё раз.`;
      }
      render();
    });
    $$("[data-drill-check]").forEach((btn) => btn.addEventListener("click", () => {
      const di = btn.dataset.drillCheck;
      const ans = (btn.dataset.drillAns || "").trim();
      const inp = $(`[data-drill-input="${di}"]`);
      const fb = $(`[data-drill-fb="${di}"]`);
      if (!inp || !fb) return;
      const val = inp.value.trim();
      if (!val) { fb.textContent = "Сначала впиши ответ"; fb.className = "drill-feedback is-warn"; return; }
      if (val === ans) {
        fb.textContent = "Верно! Отличная работа";
        fb.className = "drill-feedback is-ok";
        btn.disabled = true;
        inp.disabled = true;
        showToast("Верно! Отлично закрепил");
      } else {
        fb.textContent = `Почти! Правильно: ${ans}`;
        fb.className = "drill-feedback is-wrong";
      }
    }));
    $$("[data-lq-ans]").forEach((btn) => btn.addEventListener("click", () => {
      const [, oi, ans] = btn.dataset.lqAns.split(":");
      const wrap = btn.closest("[data-lquiz]");
      if (!wrap) return;
      $$("[data-lq-ans]", wrap).forEach((b2) => {
        b2.disabled = true;
        const [, boi] = b2.dataset.lqAns.split(":");
        if (boi === ans) b2.classList.add("correct");
        else if (b2 === btn) b2.classList.add("wrong");
      });
      if (oi === ans) addXp(15, "Мини-тест");
    }));
    $("#toggleLessonDonePage")?.addEventListener("click", (e) => {
      const lid = e.currentTarget.dataset.lid;
      const was = !!state.lessonsDone[lid];
      const nextVal = !was;
      state.lessonsDone[lid] = nextVal;
      if (nextVal && !was) addXp(30, "Урок завершён!");
      else if (!nextVal && was) addXp(-30, "Урок снят");
      else save();
      render();
    });

    // Kanji
    $$("[data-klvl]").forEach((b) => b.addEventListener("click", () => { state.kanjiFilter = b.dataset.klvl; kanjiPage = 1; save(); render(); }));
    $("#kanjiPrev")?.addEventListener("click", () => { kanjiPage -= 1; render(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    $("#kanjiNext")?.addEventListener("click", () => { kanjiPage += 1; render(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    $$("[data-kanji]").forEach((t) => t.addEventListener("click", () => openKanjiModal(t.dataset.kanji)));
    $("#kanjiLookupBtn")?.addEventListener("click", () => {
      const val = ($("#kanjiLookupInput")?.value || "").trim();
      if (val) openKanjiModal(val[0]);
    });

    // Grammar
    $$("[data-glvl]").forEach((b) => b.addEventListener("click", () => { state.grammarFilter = b.dataset.glvl; grammarPage = 1; save(); render(); }));
    $("#grammarPrev")?.addEventListener("click", () => { grammarPage -= 1; render(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    $("#grammarNext")?.addEventListener("click", () => { grammarPage += 1; render(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    $("[data-goto-gfc]")?.addEventListener("click", () => { state.fcDeck = "grammar"; state.fcFilter = "ALL"; state.fcIndex = 0; state.fcFlipped = false; setView("flashcards"); });
    $("[data-goto-counters]")?.addEventListener("click", () => { theoryTab = "counters"; counterLvl = "ALL"; setView("theory"); });
    $$("[data-ttab]").forEach((b) => b.addEventListener("click", () => { theoryTab = b.dataset.ttab; render(); }));
    $$("[data-clvl]").forEach((b) => b.addEventListener("click", () => { counterLvl = b.dataset.clvl; render(); }));
    $("#toggleGrammarDone")?.addEventListener("click", (e) => {
      const gid = e.currentTarget.dataset.gid;
      if (!state.grammarDone) state.grammarDone = {};
      const was = !!state.grammarDone[gid];
      const nextVal = !was;
      state.grammarDone[gid] = nextVal;
      if (nextVal && !was) addXp(15, "Грамматика");
      else if (!nextVal && was) addXp(-15, "Грамматика снята");
      else save();
      render();
    });

    // Reading
    $$("[data-rlvl]").forEach((b) => b.addEventListener("click", () => { state.readingFilter = b.dataset.rlvl; readingPage = 1; save(); render(); }));
    $("#readingPrev")?.addEventListener("click", () => { readingPage -= 1; render(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    $("#readingNext")?.addEventListener("click", () => { readingPage += 1; render(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    $("#toggleFurigana")?.addEventListener("click", () => { state.showFurigana = !state.showFurigana; applyTheme(); save(); });
    $$("[data-rdone]").forEach((b) => b.addEventListener("click", () => {
      const id = b.dataset.rdone;
      const was = !!state.readingsDone[id];
      const nextVal = !was;
      state.readingsDone[id] = nextVal;
      if (nextVal && !was) addXp(15, "Чтение");
      else if (!nextVal && was) addXp(-15, "Чтение снято");
      else save();
      render();
    }));

    // Anime Dojo
    $("#toggleFuriganaAnime")?.addEventListener("click", () => { state.showFurigana = !state.showFurigana; applyTheme(); save(); });
    $$("[data-acat]").forEach((b) => b.addEventListener("click", () => { state.animeFilter = b.dataset.acat; save(); render(); }));
    $$("[data-adone]").forEach((b) => b.addEventListener("click", () => {
      const id = b.dataset.adone;
      const was = !!state.animeLearned[id];
      const nextVal = !was;
      state.animeLearned[id] = nextVal;
      if (nextVal && !was) addXp(10, "Аниме-фраза");
      else if (!nextVal && was) addXp(-10, "Аниме-фраза снята");
      else save();
      render();
    }));
    $$("[data-aqopt]").forEach((b) => b.addEventListener("click", () => {
      if (aqLocked) return;
      aqLocked = true;
      if (b.dataset.aqopt === aqItem.ans) {
        b.classList.add("correct"); speak(aqItem.ans); addXp(15, "Аниме-квиз");
      } else {
        b.classList.add("wrong");
        $$("[data-aqopt]").forEach((x) => { if (x.dataset.aqopt === aqItem.ans) x.classList.add("correct"); });
      }
    }));
    $("#nextAnimeQuiz")?.addEventListener("click", () => { pickAnimeQuiz(); render(); });

    // Flashcards
    $$("[data-fcdeck]").forEach((b) => b.addEventListener("click", () => { state.fcDeck = b.dataset.fcdeck; state.fcFilter = "ALL"; state.fcIndex = 0; state.fcFlipped = false; save(); render(); }));
    $$("[data-flvl]").forEach((b) => b.addEventListener("click", () => { state.fcFilter = b.dataset.flvl; state.fcIndex = 0; state.fcFlipped = false; save(); render(); }));
    $("#fcBox")?.addEventListener("click", () => { state.fcFlipped = !state.fcFlipped; render(); });
    $("#fcRepeat")?.addEventListener("click", () => { state.fcIndex += 1; state.fcFlipped = false; render(); });
    $("#fcKnow")?.addEventListener("click", (e) => {
      const vid = e.currentTarget.dataset.vid;
      if (state.fcDeck === "grammar") {
        if (!state.grammarDone) state.grammarDone = {};
        const was = !!state.grammarDone[vid];
        state.grammarDone[vid] = true;
        if (!was) addXp(5, "Грамматика"); else save();
      } else {
        const was = !!state.vocabKnown[vid];
        state.vocabKnown[vid] = true;
        if (!was) addXp(5, "Слово"); else save();
      }
      state.fcIndex += 1; state.fcFlipped = false;
      render();
    });
  }

  // Modal events
  $("#modalClose").addEventListener("click", closeModal);
  $("#modalBackdrop").addEventListener("click", (e) => { if (e.target.id === "modalBackdrop") closeModal(); });
  $("#modalBody").addEventListener("click", (e) => {
    if (e.target.closest("#checkUpdateBtn")) {
      const btn = e.target.closest("#checkUpdateBtn");
      const stEl = $("#updateCheckStatus");
      if (btn) { btn.disabled = true; btn.textContent = "Проверяю…"; }
      if (stEl) { stEl.style.display = "block"; stEl.textContent = "Запрашиваю version.json…"; }
      checkVersionJson().then((found) => {
        if (btn) { btn.disabled = false; btn.textContent = "Проверить"; }
        if (!stEl) return;
        if (found) {
          stEl.style.color = "var(--rose)";
          stEl.textContent = `Найдена новая версия v${found} — нажми «Обновить» внизу экрана.`;
        } else {
          stEl.style.color = "#2f8567";
          stEl.textContent = `У тебя установлена актуальная версия v${APP_VERSION}.`;
        }
      });
      return;
    }
    if (e.target.closest("#armResetAllBtn")) {
      resetConfirmArmed = true;
      clearTimeout(resetConfirmTimer);
      resetConfirmTimer = setTimeout(() => { resetConfirmArmed = false; }, 10000);
      if ($("#audioEnabledCheck")) openVoiceModal(); else openXpModal();
      return;
    }
    if (e.target.closest("#cancelResetBtn")) {
      resetConfirmArmed = false;
      clearTimeout(resetConfirmTimer);
      if ($("#audioEnabledCheck")) openVoiceModal(); else openXpModal();
      return;
    }
    if (e.target.closest("#confirmResetAllBtn")) {
      resetAllProgress();
      closeModal();
      return;
    }
    const xf = e.target.closest("[data-xp-filter]");
    if (xf) {
      xpFilter = xf.dataset.xpFilter;
      openXpModal();
      return;
    }
    const xd = e.target.closest("[data-xp-del-kind]");
    if (xd) {
      removeXpEntry(xd.dataset.xpDelKind, xd.dataset.xpDelId);
      return;
    }
    if (e.target.closest("#recalcXpBtn")) {
      const exact = getXpEntries().reduce((s, item) => s + item.xp, 0);
      state.xp = exact;
      save();
      showToast(`XP синхронизирован: ${exact} XP`);
      openXpModal();
      return;
    }
    const ac = e.target.closest("[data-set-accent]");
    if (ac) {
      state.accent = ac.dataset.setAccent;
      applyTheme();
      save();
      openVoiceModal();
      return;
    }
    const mo = e.target.closest("[data-set-motion]");
    if (mo) {
      state.motionLevel = mo.dataset.setMotion;
      applyTheme();
      save();
      openVoiceModal();
      return;
    }
    const sp = e.target.closest("[data-speak]");
    if (sp) { speak(sp.dataset.speak); return; }
    if (e.target.closest("#kmAnimateBtn")) { animateStrokes(); return; }
    if (e.target.closest("#testVoiceBtn")) {
      const sel = $("#voiceSelect");
      const curM = state.mentor || "yuu";
      if (!state.voices) state.voices = { yuu: "", mai: "" };
      if (sel) state.voices[curM] = sel.value;
      const sample = curM === "yuu" ? "俺はユウだ。今日も一緒に日本語を鍛えよう。" : "私はマイよ。今日も少しずつ、日本語を楽しみましょう。";
      speak(sample, curM);
      return;
    }
    if (e.target.closest("#saveVoiceBtn")) {
      const sel = $("#voiceSelect");
      const chk = $("#audioEnabledCheck");
      const curM = state.mentor || "yuu";
      if (!state.voices) state.voices = { yuu: "", mai: "" };
      if (sel) state.voices[curM] = sel.value;
      if (chk) state.audioEnabled = chk.checked;
      applyTheme();
      save();
      closeModal();
      showToast(state.audioEnabled ? "Озвучка включена" : "Озвучка выключена");
      return;
    }
    const tg = e.target.closest("#toggleKanjiLearned");
    if (tg) {
      const ch = tg.dataset.ch;
      const was = !!state.kanjiLearned[ch];
      const nextVal = !was;
      state.kanjiLearned[ch] = nextVal;
      if (nextVal && !was) addXp(10, "Кандзи");
      else if (!nextVal && was) addXp(-10, "Кандзи снят");
      else save();
      openKanjiModal(ch);
      if (state.view === "kanji") render();
    }
  });

  // Global search (including anime phrases!)
  const searchInput = $("#globalSearch");
  const searchResults = $("#searchResults");

  function runSearch(q) {
    const term = q.trim().toLowerCase();
    if (!term) { searchResults.classList.add("hidden"); return; }
    const hits = [];

    ANIME.phrases.forEach((p) => {
      if (p.jp.includes(q) || p.meaning.toLowerCase().includes(term) || p.reading.toLowerCase().includes(term) || p.scene.toLowerCase().includes(term)) {
        hits.push({ label: `${p.jp} — ${p.meaning}`, meta: `Аниме · ${p.level}`, action: () => { state.animeFilter = "ALL"; setView("anime"); } });
      }
    });
    DATA.kanji.forEach((k) => {
      if (k.c.includes(q) || k.m.toLowerCase().includes(term) || k.on.toLowerCase().includes(term) || k.kun.toLowerCase().includes(term)) {
        hits.push({ label: `${k.c} — ${k.m}`, meta: `Кандзи · ${k.l}`, action: () => openKanjiModal(k.c) });
      }
    });
    GRAMMAR_DB.forEach((g) => {
      if (g.pattern.toLowerCase().includes(term) || g.title.toLowerCase().includes(term) || g.summary.toLowerCase().includes(term)) {
        hits.push({ label: `${g.pattern} — ${g.title}`, meta: `Грамматика · ${g.level}`, action: () => setView("grammar-page", g.id) });
      }
    });
    DATA.lessons.forEach((l) => {
      if (l.title.toLowerCase().includes(term) || l.desc.toLowerCase().includes(term)) {
        const hasDetail = !!(window.NIHONGO_LESSONS_DETAIL && window.NIHONGO_LESSONS_DETAIL[l.id]);
        hits.push({ label: l.title, meta: `Урок · ${l.level}`, action: () => hasDetail ? setView("lesson", l.id) : setView("lessons") });
      }
    });
    DATA.readings.forEach((r) => {
      if (r.title.toLowerCase().includes(term) || r.plain.includes(q) || r.translation.toLowerCase().includes(term)) {
        hits.push({ label: r.title, meta: `Чтение · ${r.level}`, action: () => { state.readingFilter = "ALL"; setView("reading"); } });
      }
    });

    if (!hits.length) {
      searchResults.innerHTML = `<div style="padding:10px 12px;font-size:13px;color:var(--text-muted);">Ничего не найдено</div>`;
    } else {
      searchResults.innerHTML = hits.slice(0, 10).map((h, i) => `<button class="search-hit" data-hit="${i}"><span>${h.label}</span><small>${h.meta}</small></button>`).join("");
      $$("[data-hit]", searchResults).forEach((b) => b.addEventListener("click", () => {
        searchResults.classList.add("hidden");
        searchInput.value = "";
        hits[Number(b.dataset.hit)].action();
      }));
    }
    searchResults.classList.remove("hidden");
  }

  searchInput.addEventListener("input", () => runSearch(searchInput.value));
  document.addEventListener("click", (e) => { if (!e.target.closest(".search-box")) searchResults.classList.add("hidden"); });

  // Shell listeners
  $$(".nav-btn, .tab-btn").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
  $("#brandHome")?.addEventListener("click", () => setView("dashboard"));
  $("#rankBadge")?.addEventListener("click", () => { xpFilter = "ALL"; openXpModal(); });
  $("#themeToggle").addEventListener("click", () => { state.theme = state.theme === "dark" ? "light" : "dark"; applyTheme(); save(); });
  $("#furiganaToggleBtn")?.addEventListener("click", () => {
    state.showFurigana = !state.showFurigana;
    applyTheme();
    save();
    showToast(state.showFurigana ? "Фуригана включена" : "Фуригана скрыта (наведи, чтобы подглядеть)");
  });
  $("#audioToggleBtn")?.addEventListener("click", () => { openVoiceModal(); });
  $("#modalBody").addEventListener("change", (e) => {
    if (e.target && e.target.id === "furiganaModalCheck") {
      state.showFurigana = e.target.checked;
      applyTheme();
      save();
      return;
    }
    if (e.target && e.target.id === "audioEnabledCheck") {
      state.audioEnabled = e.target.checked;
      if (!state.audioEnabled) {
        if (activeAudio) { activeAudio.pause(); activeAudio = null; }
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      }
      applyTheme();
      save();
    }
  });
  window.addEventListener("hashchange", applyHash);

  // Global delegated handler so EVERY kanji anywhere opens its full card
  document.addEventListener("click", (e) => {
    const kt = e.target.closest(".k-tap");
    if (!kt) return;
    e.preventDefault();
    e.stopPropagation();
    openKanjiModal(kt.dataset.kch);
  });

  // Delegated click handler on #content so grammar & lesson cards ALWAYS open reliably
  $("#content").addEventListener("click", (e) => {
    const og = e.target.closest("[data-open-grammar]");
    if (og) {
      e.preventDefault();
      setView("grammar-page", og.dataset.openGrammar);
      return;
    }
    const oc = e.target.closest("[data-open-counter]");
    if (oc) {
      e.preventDefault();
      openCounterModal(oc.dataset.openCounter);
      return;
    }
    const orid = e.target.closest("[data-open-reading]");
    if (orid) {
      e.preventDefault();
      const rid = orid.dataset.openReading;
      const target = DATA.readings.find((x) => x.id === rid);
      if (target) {
        state.readingFilter = target.level;
        const lvlList = DATA.readings.filter((x) => x.level === target.level);
        const rIdx = lvlList.findIndex((x) => x.id === rid);
        readingPage = rIdx >= 0 ? Math.floor(rIdx / READING_PAGE_SIZE) + 1 : 1;
        save();
        setView("reading");
        setTimeout(() => {
          const el = $(`[data-reading-card="${rid}"]`);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
            el.classList.add("is-target-flash");
            setTimeout(() => el.classList.remove("is-target-flash"), 1900);
          }
        }, 80);
      }
      return;
    }
    const orl = e.target.closest("[data-open-reading-lvl]");
    if (orl) {
      e.preventDefault();
      state.readingFilter = orl.dataset.openReadingLvl || "ALL";
      readingPage = 1;
      save();
      setView("reading");
      return;
    }
    const okj = e.target.closest("[data-kanji]");
    if (okj && state.view === "lesson") {
      e.preventDefault();
      openKanjiModal(okj.dataset.kanji);
      return;
    }
    const ol = e.target.closest("[data-open-lesson]");
    if (ol) {
      e.preventDefault();
      resetBuilder();
      setView("lesson", ol.dataset.openLesson);
      return;
    }
  });

  // Boot
  applyTheme();
  syncExactXp();
  save();
  updateRankUI();
  if (!applyHash()) {
    if (state.view === "grammar-page") {
      setView(state.activeGrammarId && GRAMMAR_DB.some((g) => g.id === state.activeGrammarId) ? "grammar-page" : "grammar", state.activeGrammarId, false);
    } else if (state.view === "lesson") {
      setView(state.activeLessonId && DATA.lessons.some((l) => l.id === state.activeLessonId) ? "lesson" : "lessons", state.activeLessonId, false);
    } else {
      setView(state.view || "dashboard", null, false);
    }
  }

  // Auto-update system (Service Worker + version.json check, GeulSpace-style)
    const APP_VERSION = "0.26.1";
  let waitingWorker = null;
  let dismissedVersion = "";
  let reloadingForUpdate = false;

  function showUpdateBanner(newVer) {
    const banner = $("#updateBanner");
    const txt = $("#updateBannerText");
    if (!banner || (newVer && dismissedVersion === newVer)) return;
    if (txt) txt.textContent = newVer ? `Доступно обновление v${newVer}` : "Доступно обновление";
    banner.dataset.version = newVer || "new";
    banner.classList.remove("hidden");
  }

  async function applyUpdate() {
    if (waitingWorker) {
      waitingWorker.postMessage("SKIP_WAITING");
      setTimeout(() => { if (!reloadingForUpdate) window.location.reload(); }, 700);
      return;
    }
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {}
    const url = new URL(window.location.href);
    url.searchParams.set("v", String(Date.now()));
    window.location.replace(url.toString());
  }

  async function checkVersionJson() {
    try {
      const res = await fetch(`./version.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return null;
      const info = await res.json();
      if (info && info.version && String(info.version) !== APP_VERSION) {
        showUpdateBanner(String(info.version));
        return String(info.version);
      }
      return null;
    } catch { return null; }
  }

  $("#updateApplyBtn")?.addEventListener("click", applyUpdate);
  $("#updateDismissBtn")?.addEventListener("click", () => {
    const banner = $("#updateBanner");
    if (banner) {
      dismissedVersion = banner.dataset.version || "new";
      banner.classList.add("hidden");
    }
  });

  if (window.location.protocol === "http:" || window.location.protocol === "https:") {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").then((reg) => {
        if (reg.waiting) {
          waitingWorker = reg.waiting;
          showUpdateBanner("");
        }
        reg.addEventListener("updatefound", () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener("statechange", () => {
            if (nw.state === "installed" && navigator.serviceWorker.controller) {
              waitingWorker = nw;
              showUpdateBanner("");
            }
          });
        });
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") {
            reg.update().catch(() => {});
            checkVersionJson();
          }
        });
        setInterval(() => {
          reg.update().catch(() => {});
          checkVersionJson();
        }, 180000);
      }).catch(() => {});

      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (reloadingForUpdate) return;
        reloadingForUpdate = true;
        window.location.reload();
      });
    } else {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") checkVersionJson();
      });
      setInterval(checkVersionJson, 180000);
    }
    setTimeout(checkVersionJson, 3000);
  }
})();
