(() => {
  const DATA = window.NIHONGO_DATA;
  const STORE_KEY = "nihongo_lab_state_v1";

  const defaultState = {
    theme: "light",
    view: "dashboard",
    lessonsDone: {},
    kanjiLearned: {},
    readingsDone: {},
    vocabKnown: {},
    kanaTab: "hiragana",
    kanaSub: "basic",
    showRomaji: true,
    kanjiFilter: "ALL",
    grammarFilter: "ALL",
    readingFilter: "ALL",
    showFurigana: true,
    fcFilter: "ALL",
    fcIndex: 0,
    fcFlipped: false
  };

  let state = { ...defaultState };
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    state = { ...defaultState, ...saved };
  } catch {}

  const save = () => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {}
    updateProgressUI();
  };

  // DOM helpers
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // Web Speech TTS
  function speak(text) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "ja-JP";
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  }

  // Theme
  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    const btn = $("#themeToggle");
    if (btn) btn.textContent = state.theme === "dark" ? "☀️ Светлая тема" : "🌙 Тёмная тема";
  }

  // Progress calculation
  function getProgressStats() {
    const total = DATA.lessons.length + DATA.kanji.length + DATA.readings.length + DATA.flashcards.length;
    const done =
      Object.values(state.lessonsDone).filter(Boolean).length +
      Object.values(state.kanjiLearned).filter(Boolean).length +
      Object.values(state.readingsDone).filter(Boolean).length +
      Object.values(state.vocabKnown).filter(Boolean).length;
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function updateProgressUI() {
    const { done, pct } = getProgressStats();
    const pctEl = $("#sidebarProgressPct");
    const barEl = $("#sidebarProgressBar");
    const badge = $("#streakBadge");
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (barEl) barEl.style.width = `${pct}%`;
    if (badge) badge.textContent = `🔥 ${done} изучено`;
  }

  // Navigation
  function setView(view) {
    state.view = view;
    save();
    $$(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
    $("#sidebar")?.classList.remove("open");
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Modal
  function openModal(html) {
    $("#modalBody").innerHTML = html;
    $("#modalBackdrop").classList.remove("hidden");
  }
  function closeModal() {
    $("#modalBackdrop").classList.add("hidden");
  }

  // Views
  function renderDashboard() {
    const lessonsDone = Object.values(state.lessonsDone).filter(Boolean).length;
    const kanjiDone = Object.values(state.kanjiLearned).filter(Boolean).length;
    const readDone = Object.values(state.readingsDone).filter(Boolean).length;
    const vocabDone = Object.values(state.vocabKnown).filter(Boolean).length;

    return `
      <div class="hero">
        <div>
          <h2>Японский с 0 до N1 — всё в одном месте</h2>
          <p>Пошаговая дорожная карта, интерактивные азбуки, иероглифы, справочник грамматики, тексты с фуриганой и озвучкой. Прогресс сохраняется автоматически прямо в браузере.</p>
          <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn-subtle" style="background:#fff;color:#9f2d27;border:0;font-weight:700;" data-goto="kana">Начать с азбук (Этап 0)</button>
            <button class="btn-subtle" style="background:rgba(255,255,255,0.18);color:#fff;border-color:rgba(255,255,255,0.35);" data-goto="reading">Перейти к текстам</button>
          </div>
        </div>
        <div class="hero-jp">日本語</div>
      </div>

      <div class="grid-4" style="margin-bottom:20px;">
        <div class="card"><strong>${lessonsDone} / ${DATA.lessons.length}</strong><div style="font-size:12px;color:var(--muted);">Уроков пройдено</div></div>
        <div class="card"><strong>${kanjiDone} / ${DATA.kanji.length}</strong><div style="font-size:12px;color:var(--muted);">Кандзи выучено</div></div>
        <div class="card"><strong>${readDone} / ${DATA.readings.length}</strong><div style="font-size:12px;color:var(--muted);">Текстов прочитано</div></div>
        <div class="card"><strong>${vocabDone} / ${DATA.flashcards.length}</strong><div style="font-size:12px;color:var(--muted);">Слов закреплено</div></div>
      </div>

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
              <span style="font-size:12px;color:var(--muted);">⏱ ${s.duration}</span>
            </div>
            <h3>${s.title}</h3>
            <p style="margin:0;font-size:13px;color:var(--muted);">${s.summary}</p>
            <div class="stage-meta">
              <span>漢 Кандзи: <strong>${s.kanjiTarget}</strong></span>
              <span>📚 Лексика: <strong>${s.vocabTarget}</strong></span>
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
    while (options.size < 4) {
      const r = pool[Math.floor(Math.random() * pool.length)][1];
      options.add(r);
    }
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
        <button class="btn-subtle" id="toggleRomaji">${state.showRomaji ? "🙈 Скрыть ромадзи" : "👁 Показать ромадзи"}</button>
      </div>

      <div class="chips">
        <button class="chip ${state.kanaTab === "hiragana" ? "active" : ""}" data-ktab="hiragana">Хирагана (ひらがな)</button>
        <button class="chip ${state.kanaTab === "katakana" ? "active" : ""}" data-ktab="katakana">Катакана (カタカナ)</button>
      </div>

      <div class="chips">
        <button class="chip ${state.kanaSub === "basic" ? "active" : ""}" data-ksub="basic">Основная таблица</button>
        <button class="chip ${state.kanaSub === "dakuten" ? "active" : ""}" data-ksub="dakuten">Дакутэн / Хандакутэн (゛/゜)</button>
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
        <div style="margin-top:16px;">
          <button class="btn-subtle" id="nextQuiz">Следующий знак →</button>
          <button class="btn-subtle" data-speak="${quizItem.char}">🔊 Озвучить</button>
        </div>
      </div>
    `;
  }

  function renderLessons() {
    const groups = ["0", "N5", "N4", "N3", "N2", "N1"];
    return `
      <div class="page-head">
        <div>
          <h1>План уроков</h1>
          <p>Отмечай пройденные темы — прогресс обновится на всей карте</p>
        </div>
      </div>
      ${groups.map((lvl) => {
        const items = DATA.lessons.filter((l) => l.level === lvl);
        const done = items.filter((l) => state.lessonsDone[l.id]).length;
        return `
          <div class="card" style="padding:0;margin-bottom:16px;overflow:hidden;">
            <div style="padding:14px 18px;background:var(--surface-2);display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border);">
              <strong>${lvl === "0" ? "Этап 0 — Старт и азбуки" : "JLPT " + lvl}</strong>
              <span class="pill">${done} / ${items.length}</span>
            </div>
            ${items.map((l) => {
              const hasDetail = !!(window.NIHONGO_LESSONS_DETAIL && window.NIHONGO_LESSONS_DETAIL[l.id]);
              return `
              <div class="lesson-row">
                <input type="checkbox" class="lesson-check" data-lesson="${l.id}" ${state.lessonsDone[l.id] ? "checked" : ""} />
                <div class="lesson-body">
                  <div class="lesson-title">${l.title}</div>
                  <div class="lesson-desc">${l.desc}</div>
                </div>
                ${hasDetail ? `<button class="btn-subtle" data-open-lesson="${l.id}" style="flex-shrink:0;">Открыть урок →</button>` : ""}
              </div>`;
            }).join("")}
          </div>
        `;
      }).join("")}
    `;
  }

  function openLessonModal(id) {
    const l = DATA.lessons.find((x) => x.id === id);
    const d = window.NIHONGO_LESSONS_DETAIL && window.NIHONGO_LESSONS_DETAIL[id];
    if (!l || !d) return;
    const isDone = !!state.lessonsDone[l.id];
    openModal(`
      <div style="padding-right:34px;">
        <span class="pill pill-${l.level === "0" ? "n5" : l.level.toLowerCase()}">${l.level === "0" ? "Этап 0" : l.level}</span>
        <h2 style="margin:8px 0 12px;font-size:20px;">${l.title}</h2>
      </div>
      ${d.theory.map((p) => `<p style="margin:0 0 10px;font-size:14px;">${p}</p>`).join("")}
      <div style="margin:12px 0;">
        ${d.formulas.map((f) => `<div class="grammar-formula" style="display:block;margin:6px 0;">${f}</div>`).join("")}
      </div>
      <div style="margin:14px 0;">
        <strong style="font-size:13px;">Примеры:</strong>
        ${d.examples.map(([jp, ru]) => `
          <div class="example-line" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div><strong class="jp">${jp}</strong><div style="font-size:12px;color:var(--muted);">${ru}</div></div>
            <button class="audio-btn" data-speak="${jp}">🔊</button>
          </div>
        `).join("")}
      </div>
      ${d.quiz && d.quiz.length ? `
        <div style="margin:16px 0;padding-top:12px;border-top:1px solid var(--border);">
          <strong style="font-size:14px;">Мини-тест</strong>
          ${d.quiz.map((qq, qi) => `
            <div style="margin-top:10px;" data-lquiz="${qi}">
              <div style="font-size:13px;font-weight:600;margin-bottom:6px;">${qi + 1}. ${qq.q}</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${qq.opts.map((opt, oi) => `<button class="quiz-opt" style="padding:7px 11px;font-size:13px;" data-lq-ans="${qi}:${oi}:${qq.ans}">${opt}</button>`).join("")}
              </div>
            </div>
          `).join("")}
        </div>
      ` : ""}
      <button class="btn-primary" id="toggleLessonDoneModal" data-lid="${l.id}" style="width:100%;margin-top:10px;">
        ${isDone ? "✅ Урок пройден (снять отметку)" : "Отметить урок пройденным"}
      </button>
    `);
  }

  function renderKanji() {
    const levels = ["ALL", "N5", "N4", "N3", "N2", "N1"];
    const items = DATA.kanji.filter((k) => state.kanjiFilter === "ALL" || k.l === state.kanjiFilter);
    return `
      <div class="page-head">
        <div>
          <h1>Иероглифы (Кандзи)</h1>
          <p>Полный базовый набор N5 (${DATA.kanji.filter((k) => k.l === "N5").length} шт.) + стартовые подборки N4–N1</p>
        </div>
      </div>
      <div class="chips">
        ${levels.map((lv) => `<button class="chip ${state.kanjiFilter === lv ? "active" : ""}" data-klvl="${lv}">${lv === "ALL" ? "Все (" + DATA.kanji.length + ")" : lv}</button>`).join("")}
      </div>
      <div class="kanji-grid">
        ${items.map((k) => `
          <div class="kanji-tile ${state.kanjiLearned[k.c] ? "learned" : ""}" data-kanji="${k.c}">
            <span class="kanji-lvl">${k.l}</span>
            <div class="kanji-glyph">${k.c}</div>
            <div class="kanji-mean">${k.m}</div>
          </div>
        `).join("")}
      </div>
    `;
  }

  function openKanjiModal(ch) {
    const k = DATA.kanji.find((x) => x.c === ch);
    if (!k) return;
    const isLearned = !!state.kanjiLearned[k.c];
    openModal(`
      <div style="text-align:center;">
        <span class="pill pill-${k.l.toLowerCase()}">${k.l}</span>
        <div class="modal-kanji-big">${k.c}</div>
        <h2 style="margin:6px 0 12px;">${k.m}</h2>
      </div>
      <div class="grid-2" style="margin-bottom:14px;">
        <div class="card" style="padding:10px 12px;box-shadow:none;">
          <small style="color:var(--muted);">Онъёми (кит.)</small>
          <div class="jp" style="font-weight:700;margin-top:2px;">${k.on}</div>
        </div>
        <div class="card" style="padding:10px 12px;box-shadow:none;">
          <small style="color:var(--muted);">Кунъёми (яп.)</small>
          <div class="jp" style="font-weight:700;margin-top:2px;">${k.kun}</div>
        </div>
      </div>
      <div style="margin-bottom:16px;">
        <strong style="font-size:13px;">Частые слова:</strong>
        ${k.ex.map(([w, r, m]) => `
          <div class="example-line" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div><strong class="jp">${w}</strong> <span style="color:var(--muted);font-size:12px;">(${r})</span> — ${m}</div>
            <button class="audio-btn" data-speak="${w}">🔊</button>
          </div>
        `).join("")}
      </div>
      <button class="btn-primary" id="toggleKanjiLearned" data-ch="${k.c}" style="width:100%;">
        ${isLearned ? "✅ Выучено (нажми, чтобы снять отметку)" : "Отметить как выученный"}
      </button>
    `);
  }

  function renderGrammar() {
    const levels = ["ALL", "N5", "N4", "N3", "N2", "N1"];
    const items = DATA.grammar.filter((g) => state.grammarFilter === "ALL" || g.level === state.grammarFilter);
    return `
      <div class="page-head">
        <div>
          <h1>Справочник грамматики</h1>
          <p>От базовой связки です до книжных оборотов N1</p>
        </div>
      </div>
      <div class="chips">
        ${levels.map((lv) => `<button class="chip ${state.grammarFilter === lv ? "active" : ""}" data-glvl="${lv}">${lv === "ALL" ? "Все уровни" : lv}</button>`).join("")}
      </div>
      ${items.map((g) => `
        <div class="card grammar-card">
          <div class="grammar-head">
            <span class="grammar-pattern">${g.pattern}</span>
            <span class="pill pill-${g.level.toLowerCase()}">${g.level}</span>
          </div>
          <div style="font-weight:600;margin-top:2px;">${g.title}</div>
          <div class="grammar-formula">${g.formula}</div>
          <p style="margin:6px 0 8px;font-size:14px;color:var(--muted);">${g.note}</p>
          ${g.examples.map(([jp, ru]) => `
            <div class="example-line" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
              <div><div class="jp" style="font-weight:600;">${jp}</div><div style="font-size:13px;color:var(--muted);">${ru}</div></div>
              <button class="audio-btn" data-speak="${jp}">🔊</button>
            </div>
          `).join("")}
        </div>
      `).join("")}
    `;
  }

  function renderReading() {
    const levels = ["ALL", "0", "N5", "N4", "N3", "N2", "N1"];
    const items = DATA.readings.filter((r) => state.readingFilter === "ALL" || r.level === state.readingFilter);
    return `
      <div class="page-head">
        <div>
          <h1>Тексты и чтение</h1>
          <p>От первых слогов на кане до эссе без упрощений</p>
        </div>
        <button class="btn-subtle" id="toggleFurigana">${state.showFurigana ? "🙈 Скрыть фуригану" : "👁 Показать фуригану"}</button>
      </div>
      <div class="chips">
        ${levels.map((lv) => `<button class="chip ${state.readingFilter === lv ? "active" : ""}" data-rlvl="${lv}">${lv === "ALL" ? "Все тексты" : (lv === "0" ? "Этап 0 (Кана)" : lv)}</button>`).join("")}
      </div>
      ${items.map((r) => {
        const done = !!state.readingsDone[r.id];
        return `
          <div class="card" style="margin-bottom:16px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <div>
                <span class="pill pill-${r.level === "0" ? "n5" : r.level.toLowerCase()}">${r.level === "0" ? "Этап 0" : r.level}</span>
                <strong style="margin-left:8px;font-size:17px;">${r.title}</strong>
                <div style="font-size:13px;color:var(--muted);margin-top:2px;">${r.subtitle}</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="audio-btn" data-speak="${r.plain}">🔊 Озвучить</button>
                <button class="btn-subtle" data-rdone="${r.id}">${done ? "✅ Прочитано" : "Отметить прочитанным"}</button>
              </div>
            </div>
            <div class="reading-text ${state.showFurigana ? "" : "no-furigana"}">${r.html}</div>
            <details style="margin-bottom:8px;">
              <summary style="cursor:pointer;font-weight:600;font-size:14px;">Показать перевод</summary>
              <p style="margin:8px 0 0;font-size:14px;color:var(--muted);">${r.translation}</p>
            </details>
            <details>
              <summary style="cursor:pointer;font-weight:600;font-size:14px;">Показать разбор</summary>
              <ul class="breakdown-list">
                ${r.notes.map((n) => `<li>${n}</li>`).join("")}
              </ul>
            </details>
          </div>
        `;
      }).join("")}
    `;
  }

  function renderFlashcards() {
    const levels = ["ALL", "N5", "N4", "N3", "N2", "N1"];
    const pool = DATA.flashcards.filter((v) => state.fcFilter === "ALL" || v.level === state.fcFilter);
    const idx = pool.length ? state.fcIndex % pool.length : 0;
    const card = pool[idx];
    return `
      <div class="page-head">
        <div>
          <h1>Карточки слов (SRS)</h1>
          <p>Нажми на карточку, чтобы перевернуть</p>
        </div>
      </div>
      <div class="chips">
        ${levels.map((lv) => `<button class="chip ${state.fcFilter === lv ? "active" : ""}" data-flvl="${lv}">${lv === "ALL" ? "Все слова" : lv}</button>`).join("")}
      </div>
      ${card ? `
        <div class="flashcard-wrap">
          <div style="font-size:13px;color:var(--muted);margin-bottom:10px;">
            Карточка ${idx + 1} из ${pool.length} · <span class="pill pill-${card.level.toLowerCase()}">${card.level}</span>
            ${state.vocabKnown[card.id] ? " · ✅ Знаю" : ""}
          </div>
          <div class="flashcard" id="fcBox">
            <div class="fc-word">${card.word}</div>
            ${state.fcFlipped ? `
              <div class="fc-reading">${card.reading}</div>
              <div class="fc-mean">${card.meaning}</div>
            ` : `<div style="font-size:13px;color:var(--muted);margin-top:8px;">Нажми, чтобы увидеть чтение и перевод</div>`}
          </div>
          <div class="fc-actions">
            <button class="btn-subtle" data-speak="${card.word}">🔊 Озвучить</button>
            <button class="btn-subtle" id="fcRepeat">↻ Повторить</button>
            <button class="btn-primary" id="fcKnow" data-vid="${card.id}">✅ Знаю</button>
          </div>
        </div>
      ` : `<div class="card">Нет слов для этого фильтра.</div>`}
    `;
  }

  function render() {
    const content = $("#content");
    switch (state.view) {
      case "kana": content.innerHTML = renderKana(); break;
      case "lessons": content.innerHTML = renderLessons(); break;
      case "kanji": content.innerHTML = renderKanji(); break;
      case "grammar": content.innerHTML = renderGrammar(); break;
      case "reading": content.innerHTML = renderReading(); break;
      case "flashcards": content.innerHTML = renderFlashcards(); break;
      default: content.innerHTML = renderDashboard();
    }
    bindViewEvents();
  }

  function bindViewEvents() {
    $$("[data-goto]").forEach((el) => el.addEventListener("click", () => setView(el.dataset.goto)));
    $$("[data-speak]").forEach((el) => el.addEventListener("click", (e) => {
      e.stopPropagation();
      speak(el.dataset.speak);
    }));

    // Kana
    $$("[data-ktab]").forEach((b) => b.addEventListener("click", () => {
      state.kanaTab = b.dataset.ktab;
      quizItem = null;
      save(); render();
    }));
    $$("[data-ksub]").forEach((b) => b.addEventListener("click", () => {
      state.kanaSub = b.dataset.ksub;
      save(); render();
    }));
    $("#toggleRomaji")?.addEventListener("click", () => {
      state.showRomaji = !state.showRomaji;
      save(); render();
    });
    $$("[data-qopt]").forEach((b) => b.addEventListener("click", () => {
      if (quizLocked) return;
      quizLocked = true;
      quizTotal += 1;
      const chosen = b.dataset.qopt;
      if (chosen === quizItem.romaji) {
        b.classList.add("correct");
        quizScore += 1;
        speak(quizItem.char);
      } else {
        b.classList.add("wrong");
        const right = $(`[data-qopt="${quizItem.romaji}"]`);
        if (right) right.classList.add("correct");
      }
      const scorePill = $(".quiz-box .pill");
      if (scorePill) scorePill.textContent = `Счёт: ${quizScore} / ${quizTotal}`;
    }));
    $("#nextQuiz")?.addEventListener("click", () => {
      pickQuizItem();
      render();
    });

    // Lessons
    $$("[data-lesson]").forEach((cb) => cb.addEventListener("change", () => {
      state.lessonsDone[cb.dataset.lesson] = cb.checked;
      save();
      render();
    }));
    $$("[data-open-lesson]").forEach((b) => b.addEventListener("click", () => {
      openLessonModal(b.dataset.openLesson);
    }));

    // Kanji
    $$("[data-klvl]").forEach((b) => b.addEventListener("click", () => {
      state.kanjiFilter = b.dataset.klvl;
      save(); render();
    }));
    $$("[data-kanji]").forEach((t) => t.addEventListener("click", () => openKanjiModal(t.dataset.kanji)));

    // Grammar
    $$("[data-glvl]").forEach((b) => b.addEventListener("click", () => {
      state.grammarFilter = b.dataset.glvl;
      save(); render();
    }));

    // Reading
    $$("[data-rlvl]").forEach((b) => b.addEventListener("click", () => {
      state.readingFilter = b.dataset.rlvl;
      save(); render();
    }));
    $("#toggleFurigana")?.addEventListener("click", () => {
      state.showFurigana = !state.showFurigana;
      save(); render();
    });
    $$("[data-rdone]").forEach((b) => b.addEventListener("click", () => {
      const id = b.dataset.rdone;
      state.readingsDone[id] = !state.readingsDone[id];
      save(); render();
    }));

    // Flashcards
    $$("[data-flvl]").forEach((b) => b.addEventListener("click", () => {
      state.fcFilter = b.dataset.flvl;
      state.fcIndex = 0;
      state.fcFlipped = false;
      save(); render();
    }));
    $("#fcBox")?.addEventListener("click", () => {
      state.fcFlipped = !state.fcFlipped;
      render();
    });
    $("#fcRepeat")?.addEventListener("click", () => {
      state.fcIndex += 1;
      state.fcFlipped = false;
      render();
    });
    $("#fcKnow")?.addEventListener("click", (e) => {
      state.vocabKnown[e.currentTarget.dataset.vid] = true;
      state.fcIndex += 1;
      state.fcFlipped = false;
      save(); render();
    });
  }

  // Modal events
  $("#modalClose").addEventListener("click", closeModal);
  $("#modalBackdrop").addEventListener("click", (e) => {
    if (e.target.id === "modalBackdrop") closeModal();
  });
  $("#modalBody").addEventListener("click", (e) => {
    const sp = e.target.closest("[data-speak]");
    if (sp) { speak(sp.dataset.speak); return; }
    const tg = e.target.closest("#toggleKanjiLearned");
    if (tg) {
      const ch = tg.dataset.ch;
      state.kanjiLearned[ch] = !state.kanjiLearned[ch];
      save();
      openKanjiModal(ch);
      if (state.view === "kanji") render();
      return;
    }
    const lq = e.target.closest("[data-lq-ans]");
    if (lq) {
      const [qi, oi, ans] = lq.dataset.lqAns.split(":");
      const wrap = lq.closest("[data-lquiz]");
      if (wrap) {
        $$("[data-lq-ans]", wrap).forEach((btn) => {
          btn.disabled = true;
          const [, boi] = btn.dataset.lqAns.split(":");
          if (boi === ans) btn.classList.add("correct");
          else if (btn === lq) btn.classList.add("wrong");
        });
      }
      return;
    }
    const tl = e.target.closest("#toggleLessonDoneModal");
    if (tl) {
      const lid = tl.dataset.lid;
      state.lessonsDone[lid] = !state.lessonsDone[lid];
      save();
      openLessonModal(lid);
      if (state.view === "lessons") render();
    }
  });

  // Global search
  const searchInput = $("#globalSearch");
  const searchResults = $("#searchResults");

  function runSearch(q) {
    const term = q.trim().toLowerCase();
    if (!term) { searchResults.classList.add("hidden"); return; }
    const hits = [];

    DATA.kanji.forEach((k) => {
      if (k.c.includes(q) || k.m.toLowerCase().includes(term) || k.on.toLowerCase().includes(term) || k.kun.toLowerCase().includes(term)) {
        hits.push({ label: `${k.c} — ${k.m}`, meta: `Кандзи · ${k.l}`, action: () => openKanjiModal(k.c) });
      }
    });
    DATA.grammar.forEach((g) => {
      if (g.pattern.toLowerCase().includes(term) || g.title.toLowerCase().includes(term) || g.note.toLowerCase().includes(term)) {
        hits.push({ label: `${g.pattern} — ${g.title}`, meta: `Грамматика · ${g.level}`, action: () => { state.grammarFilter = "ALL"; setView("grammar"); } });
      }
    });
    DATA.lessons.forEach((l) => {
      if (l.title.toLowerCase().includes(term) || l.desc.toLowerCase().includes(term)) {
        hits.push({ label: l.title, meta: `Урок · ${l.level}`, action: () => setView("lessons") });
      }
    });
    DATA.readings.forEach((r) => {
      if (r.title.toLowerCase().includes(term) || r.plain.includes(q) || r.translation.toLowerCase().includes(term)) {
        hits.push({ label: r.title, meta: `Чтение · ${r.level}`, action: () => { state.readingFilter = "ALL"; setView("reading"); } });
      }
    });
    DATA.flashcards.forEach((v) => {
      if (v.word.includes(q) || v.reading.toLowerCase().includes(term) || v.meaning.toLowerCase().includes(term)) {
        hits.push({ label: `${v.word} — ${v.meaning}`, meta: `Слово · ${v.level}`, action: () => { state.fcFilter = "ALL"; setView("flashcards"); } });
      }
    });

    if (!hits.length) {
      searchResults.innerHTML = `<div style="padding:10px 12px;font-size:13px;color:var(--muted);">Ничего не найдено</div>`;
    } else {
      searchResults.innerHTML = hits.slice(0, 10).map((h, i) => `
        <button class="search-hit" data-hit="${i}">
          <span>${h.label}</span><small>${h.meta}</small>
        </button>
      `).join("");
      $$("[data-hit]", searchResults).forEach((b) => {
        b.addEventListener("click", () => {
          searchResults.classList.add("hidden");
          searchInput.value = "";
          hits[Number(b.dataset.hit)].action();
        });
      });
    }
    searchResults.classList.remove("hidden");
  }

  searchInput.addEventListener("input", () => runSearch(searchInput.value));
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-box")) searchResults.classList.add("hidden");
  });

  // Static shell listeners
  $$(".nav-item").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
  $("#themeToggle").addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    applyTheme();
    save();
  });
  $("#openSidebar").addEventListener("click", () => $("#sidebar").classList.add("open"));
  $("#closeSidebar").addEventListener("click", () => $("#sidebar").classList.remove("open"));

  // Boot
  applyTheme();
  updateProgressUI();
  setView(state.view);
})();
