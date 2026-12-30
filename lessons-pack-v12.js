(() => {
  const L = window.NIHONGO_LESSONS_DETAIL;
  if (!L) return;

  const extra = {
    "l0-1": {
      scheme: {
        title: "Схема гласных и первого ряда хираганы (あ・い・う・え・お)",
        svg: `<svg viewBox="0 0 560 120" class="lesson-svg" aria-label="Схема гласных">
          <rect x="8" y="14" width="96" height="92" rx="12" fill="var(--surface-alt)" stroke="var(--rose)" stroke-width="1.5"/>
          <text x="56" y="56" text-anchor="middle" font-size="34" font-weight="700" fill="var(--text)">あ</text>
          <text x="56" y="80" text-anchor="middle" font-size="13" fill="var(--rose)" font-weight="700">a</text>
          <text x="56" y="96" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">открытый рот</text>

          <rect x="120" y="14" width="96" height="92" rx="12" fill="var(--surface-alt)" stroke="var(--border-strong)"/>
          <text x="168" y="56" text-anchor="middle" font-size="34" font-weight="700" fill="var(--text)">い</text>
          <text x="168" y="80" text-anchor="middle" font-size="13" fill="var(--accent)" font-weight="700">i</text>
          <text x="168" y="96" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">лёгкая улыбка</text>

          <rect x="232" y="14" width="96" height="92" rx="12" fill="var(--surface-alt)" stroke="var(--border-strong)"/>
          <text x="280" y="56" text-anchor="middle" font-size="34" font-weight="700" fill="var(--text)">う</text>
          <text x="280" y="80" text-anchor="middle" font-size="13" fill="var(--accent)" font-weight="700">u</text>
          <text x="280" y="96" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">губы без трубки</text>

          <rect x="344" y="14" width="96" height="92" rx="12" fill="var(--surface-alt)" stroke="var(--border-strong)"/>
          <text x="392" y="56" text-anchor="middle" font-size="34" font-weight="700" fill="var(--text)">え</text>
          <text x="392" y="80" text-anchor="middle" font-size="13" fill="var(--accent)" font-weight="700">e</text>
          <text x="392" y="96" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">чёткий «э»</text>

          <rect x="456" y="14" width="96" height="92" rx="12" fill="var(--surface-alt)" stroke="var(--border-strong)"/>
          <text x="504" y="56" text-anchor="middle" font-size="34" font-weight="700" fill="var(--text)">お</text>
          <text x="504" y="80" text-anchor="middle" font-size="13" fill="var(--accent)" font-weight="700">o</text>
          <text x="504" y="96" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">мягкий «о»</text>
        </svg>`
      },
      miniStory: {
        title: "Мини-текст: Первые слова из рядов あ/か/さ/た/な",
        jp: "あさ、いえで おちゃを のむ。おかあさんは あたたかい。すしは おいしい。",
        ru: "Утром дома пью чай. У мамы тепло. Суши вкусные.",
        focus: "Попробуй прочитать вслух без пауз по морам: а-са, и-э-дэ, о-тя-о но-му."
      },
      extraVocab: [
        ["あさ", "あさ", "утро"], ["あい", "あい", "любовь"], ["えき", "えき", "станция"],
        ["かさ", "かさ", "зонт"], ["すし", "すし", "суши"], ["つき", "つき", "луна"],
        ["なつ", "なつ", "лето"], ["ねこ", "ねこ", "кошка"]
      ],
      drills: [
        { q: "Напиши хираганой слово «кошка» (neko):", ans: "ねこ", hint: "ね + こ" },
        { q: "Напиши хираганой слово «станция» (eki):", ans: "えき", hint: "え + き" }
      ]
    },
    "l0-4": {
      scheme: {
        title: "Схема ритма и мор (как читаются длинные звуки и っ)",
        svg: `<svg viewBox="0 0 560 116" class="lesson-svg" aria-label="Схема мор">
          <text x="20" y="28" font-size="13" font-weight="700" fill="var(--text)">Слово «きて» (приди) = 2 моры</text>
          <rect x="20" y="38" width="84" height="30" rx="7" fill="var(--accent-soft)" stroke="var(--accent)"/>
          <text x="62" y="58" text-anchor="middle" font-size="15" font-weight="700" fill="var(--text)">き</text>
          <rect x="112" y="38" width="84" height="30" rx="7" fill="var(--accent-soft)" stroke="var(--accent)"/>
          <text x="154" y="58" text-anchor="middle" font-size="15" font-weight="700" fill="var(--text)">て</text>

          <text x="290" y="28" font-size="13" font-weight="700" fill="var(--rose)">Слово «きって» (марка) = 3 моры!</text>
          <rect x="290" y="38" width="80" height="30" rx="7" fill="var(--rose-soft)" stroke="var(--rose)"/>
          <text x="330" y="58" text-anchor="middle" font-size="15" font-weight="700" fill="var(--text)">き</text>
          <rect x="378" y="38" width="80" height="30" rx="7" fill="var(--rose)" fill-opacity="0.22" stroke="var(--rose)" stroke-dasharray="4 2"/>
          <text x="418" y="58" text-anchor="middle" font-size="13" font-weight="700" fill="var(--rose)">っ (пауза)</text>
          <rect x="466" y="38" width="80" height="30" rx="7" fill="var(--rose-soft)" stroke="var(--rose)"/>
          <text x="506" y="58" text-anchor="middle" font-size="15" font-weight="700" fill="var(--text)">て</text>

          <text x="280" y="96" text-anchor="middle" font-size="12" fill="var(--text-muted)">Каждая клеточка = 1 ровный хлопок по времени (включая っ, ん и долгую гласную ー)</text>
        </svg>`
      },
      extraVocab: [
        ["おばさん", "おばさん", "тётя (короткий звук)"], ["おばあさん", "おばあさん", "бабушка (долгий звук)"],
        ["ビル", "びる", "здание"], ["ビール", "びーる", "пиво"],
        ["がっこう", "がっこう", "школа (с っ и долгим う)"], ["ざっし", "ざっし", "журнал"]
      ],
      drills: [
        { q: "Сколько мор в слове «がっこう» (школа)? Напиши цифру:", ans: "4", hint: "が · っ · こ · う" },
        { q: "Напиши «бабушка» (obaasan) хираганой:", ans: "おばあさん", hint: "Не забудь долгий あ!" }
      ]
    },
    "n5-1": {
      scheme: {
        title: "Схема базового японского предложения: A は B です",
        svg: `<svg viewBox="0 0 560 112" class="lesson-svg" aria-label="Схема A は B です">
          <rect x="16" y="24" width="130" height="58" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
          <text x="81" y="50" text-anchor="middle" font-size="16" font-weight="700" fill="var(--text)">わたし</text>
          <text x="81" y="69" text-anchor="middle" font-size="11" fill="var(--text-muted)">Тема (A)</text>

          <rect x="164" y="32" width="66" height="42" rx="999" fill="var(--rose)" fill-opacity="0.18" stroke="var(--rose)" stroke-width="1.5"/>
          <text x="197" y="58" text-anchor="middle" font-size="18" font-weight="700" fill="var(--rose)">は</text>

          <rect x="248" y="24" width="146" height="58" rx="12" fill="var(--surface-alt)" stroke="var(--border-strong)" stroke-width="1.5"/>
          <text x="321" y="50" text-anchor="middle" font-size="16" font-weight="700" fill="var(--text)">がくせい</text>
          <text x="321" y="69" text-anchor="middle" font-size="11" fill="var(--text-muted)">Описание (B)</text>

          <rect x="412" y="24" width="130" height="58" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
          <text x="477" y="50" text-anchor="middle" font-size="16" font-weight="700" fill="var(--text)">です</text>
          <text x="477" y="69" text-anchor="middle" font-size="11" fill="var(--text-muted)">Связка (вежл.)</text>

          <text x="197" y="96" text-anchor="middle" font-size="11" fill="var(--rose)">читается «wa»</text>
        </svg>`
      },
      miniStory: {
        title: "Мини-текст: Знакомство в классе",
        jp: `<ruby>初<rt>はじ</rt></ruby>めまして。わたしは アレックスです。<ruby>学生<rt>がくせい</rt></ruby>では ありません。<ruby>会社員<rt>かいしゃいん</rt></ruby>です。どうぞ よろしく おねがいします。`,
        ru: "Приятно познакомиться. Я Алекс. Я не студент. Я сотрудник компании. Буду рад знакомству.",
        focus: "Обрати внимание на контраст: です (являюсь) ↔ ではありません (не являюсь)."
      },
      extraVocab: [
        ["学生", "がくせい", "студент"], ["会社員", "かいしゃいん", "сотрудник компании"],
        ["先生", "せんせい", "учитель / сэнсэй"], ["医者", "いしゃ", "врач"],
        ["友達", "ともだち", "друг"], ["日本人", "にほんじん", "японец"],
        ["ロシア人", "ろしあじん", "россиянин"], ["名前", "なまえ", "имя"]
      ],
      drills: [
        { q: "Вставь частицу темы: わたし ( ) がくせいです。", ans: "は", hint: "Читается как wa" },
        { q: "Напиши вежливое отрицание вместо です (разг. じゃないです или полн.):", ans: "ではありません", hint: "では + ありません" }
      ]
    },
    "n5-3": {
      scheme: {
        title: "Компас частиц места и движения: に / へ / で / を",
        svg: `<svg viewBox="0 0 560 132" class="lesson-svg" aria-label="Компас частиц">
          <rect x="14" y="16" width="122" height="98" rx="12" fill="var(--surface-alt)" stroke="var(--rose)"/>
          <text x="75" y="48" text-anchor="middle" font-size="24" font-weight="700" fill="var(--rose)">に</text>
          <text x="75" y="70" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--text)">цель / время</text>
          <text x="75" y="88" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">7時に / 家にいる</text>

          <rect x="150" y="16" width="122" height="98" rx="12" fill="var(--surface-alt)" stroke="var(--accent)"/>
          <text x="211" y="48" text-anchor="middle" font-size="24" font-weight="700" fill="var(--accent)">へ</text>
          <text x="211" y="70" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--text)">направление</text>
          <text x="211" y="88" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">東京へ行く</text>

          <rect x="286" y="16" width="122" height="98" rx="12" fill="var(--surface-alt)" stroke="var(--rose)"/>
          <text x="347" y="48" text-anchor="middle" font-size="24" font-weight="700" fill="var(--rose)">で</text>
          <text x="347" y="70" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--text)">где действие</text>
          <text x="347" y="88" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">カフェで飲む</text>

          <rect x="422" y="16" width="122" height="98" rx="12" fill="var(--surface-alt)" stroke="var(--accent)"/>
          <text x="483" y="48" text-anchor="middle" font-size="24" font-weight="700" fill="var(--accent)">を</text>
          <text x="483" y="70" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--text)">прямой объект</text>
          <text x="483" y="88" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">本を読む</text>
        </svg>`
      },
      extraVocab: [
        ["学校", "がっこう", "школа"], ["図書館", "としょかん", "библиотека"],
        ["公園", "こうえん", "парк"], ["映画館", "えいがかん", "кинотеатр"],
        ["電車", "でんしゃ", "электричка"], ["自転車", "じてんしゃ", "велосипед"]
      ],
      drills: [
        { q: "Вставь частицу (место действия): カフェ ( ) コーヒーを のみます。", ans: "で", hint: "Действие происходит В кафе" },
        { q: "Вставь частицу (направление): あした きょうと ( ) いきます。", ans: "へ", hint: "Или に — попробуй へ!" }
      ]
    },
    "n4-2": {
      scheme: {
        title: "Шпаргалка 4 условий: と / ば / たら / なら",
        svg: `<svg viewBox="0 0 560 128" class="lesson-svg" aria-label="Схема условий">
          <rect x="12" y="14" width="126" height="96" rx="12" fill="var(--surface-alt)" stroke="var(--border-strong)"/>
          <text x="75" y="44" text-anchor="middle" font-size="22" font-weight="700" fill="var(--rose)">と</text>
          <text x="75" y="66" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--text)">автомат / закон</text>
          <text x="75" y="84" text-anchor="middle" font-size="10" fill="var(--text-muted)">без просьб после!</text>

          <rect x="148" y="14" width="126" height="96" rx="12" fill="var(--surface-alt)" stroke="var(--border-strong)"/>
          <text x="211" y="44" text-anchor="middle" font-size="22" font-weight="700" fill="var(--accent)">ば</text>
          <text x="211" y="66" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--text)">логич. условие</text>
          <text x="211" y="84" text-anchor="middle" font-size="10" fill="var(--text-muted)">安ければ買う</text>

          <rect x="284" y="14" width="126" height="96" rx="12" fill="var(--surface-alt)" stroke="var(--rose)" stroke-width="1.5"/>
          <text x="347" y="44" text-anchor="middle" font-size="22" font-weight="700" fill="var(--rose)">たら</text>
          <text x="347" y="66" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--text)">универсальное</text>
          <text x="347" y="84" text-anchor="middle" font-size="10" fill="var(--text-muted)">можно просьбы!</text>

          <rect x="420" y="14" width="126" height="96" rx="12" fill="var(--surface-alt)" stroke="var(--border-strong)"/>
          <text x="483" y="44" text-anchor="middle" font-size="22" font-weight="700" fill="var(--accent)">なら</text>
          <text x="483" y="66" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--text)">совет по теме</text>
          <text x="483" y="84" text-anchor="middle" font-size="10" fill="var(--text-muted)">日本へ行くなら</text>
        </svg>`
      },
      miniStory: {
        title: "Мини-текст: Совет перед поездкой",
        jp: `<ruby>日本<rt>にほん</rt></ruby>へ <ruby>行<rt>い</rt></ruby>くなら、<ruby>秋<rt>あき</rt></ruby>が おすすめです。<ruby>朝<rt>あさ</rt></ruby> <ruby>早<rt>はや</rt></ruby>く <ruby>起<rt>お</rt></ruby>きると、<ruby>静<rt>しず</rt></ruby>かな お<ruby>寺<rt>てら</rt></ruby>が <ruby>見<rt>み</rt></ruby>られます。<ruby>駅<rt>えき</rt></ruby>に <ruby>着<rt>つ</rt></ruby>いたら、<ruby>写真<rt>しゃしん</rt></ruby>を <ruby>送<rt>おく</rt></ruby>ってね。`,
        ru: "Раз уж едешь в Японию, рекомендую осень. Если встать рано утром, увидишь тихие храмы. Как прибудешь на станцию, пришли фото!",
        focus: "В одном коротком абзаце работают сразу なら (совет), と (закономерность) и たら (просьба)!"
      },
      drills: [
        { q: "Вставь условие перед просьбой: いえに つい( ) でんわしてね。", ans: "たら", hint: "После と нельзя просить!" },
        { q: "Вставь условие-совет: きょうとに いく( ) おてらを みてね。", ans: "なら", hint: "Совет по теме собеседника" }
      ]
    },
    "n4-5": {
      scheme: {
        title: "Стрелки направления: あげる / くれる / もらう",
        svg: `<svg viewBox="0 0 560 120" class="lesson-svg" aria-label="Схема あげる くれる もらう">
          <rect x="20" y="34" width="120" height="52" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
          <text x="80" y="65" text-anchor="middle" font-size="16" font-weight="700" fill="var(--text)">わたし (Я)</text>

          <rect x="420" y="34" width="120" height="52" rx="12" fill="var(--surface-alt)" stroke="var(--border-strong)" stroke-width="1.5"/>
          <text x="480" y="65" text-anchor="middle" font-size="16" font-weight="700" fill="var(--text)">ともだち</text>

          <line x1="146" y1="45" x2="410" y2="45" stroke="var(--rose)" stroke-width="2.5"/>
          <polygon points="414,45 402,39 402,51" fill="var(--rose)"/>
          <text x="280" y="36" text-anchor="middle" font-size="13" font-weight="700" fill="var(--rose)">あげる (я → ему)</text>

          <line x1="414" y1="75" x2="150" y2="75" stroke="var(--accent)" stroke-width="2.5"/>
          <polygon points="146,75 158,69 158,81" fill="var(--accent)"/>
          <text x="280" y="96" text-anchor="middle" font-size="13" font-weight="700" fill="var(--accent)">くれる (он → мне) / もらう (я ← от него)</text>
        </svg>`
      },
      drills: [
        { q: "«Друг подарил МНЕ» — напиши нужный глагол (прошедш.): ともだちが 本を ( )。", ans: "くれた", hint: "Стрелка направлена ко МНЕ" },
        { q: "«Я подарил другу» — напиши нужный глагол (прошедш.): ともだちに 本を ( )。", ans: "あげた", hint: "Стрелка от МЕНЯ к нему" }
      ]
    },
    "n4-16": {
      scheme: {
        title: "Лестница вежливости 敬語 (3 уровня)",
        svg: `<svg viewBox="0 0 560 124" class="lesson-svg" aria-label="Лестница кейго">
          <rect x="20" y="72" width="160" height="40" rx="10" fill="var(--accent-soft)" stroke="var(--accent)"/>
          <text x="100" y="97" text-anchor="middle" font-size="13.5" font-weight="700" fill="var(--text)">謙譲語 (скромно о себе)</text>

          <rect x="200" y="44" width="160" height="40" rx="10" fill="var(--surface-alt)" stroke="var(--border-strong)"/>
          <text x="280" y="69" text-anchor="middle" font-size="13.5" font-weight="700" fill="var(--text)">丁寧語 (です / ます)</text>

          <rect x="380" y="16" width="160" height="40" rx="10" fill="var(--rose-soft)" stroke="var(--rose)"/>
          <text x="460" y="41" text-anchor="middle" font-size="13.5" font-weight="700" fill="var(--rose)">尊敬語 (уваж. к другому)</text>

          <text x="100" y="60" text-anchor="middle" font-size="11" fill="var(--text-muted)">まいる / もうす</text>
          <text x="460" y="74" text-anchor="middle" font-size="11" fill="var(--rose)">いらっしゃる / おっしゃる</text>
        </svg>`
      },
      drills: [
        { q: "Скромная вежливая форма от 言う («меня зовут»):", ans: "もうす", hint: "〜と もうします" },
        { q: "Уважительная форма от 行く / 来る («вы приходите»):", ans: "いらっしゃる", hint: "〜いらっしゃいます" }
      ]
    }
  };

  Object.keys(extra).forEach((id) => {
    if (!L[id]) return;
    const item = extra[id];
    if (item.scheme) L[id].scheme = item.scheme;
    if (item.miniStory) L[id].miniStory = item.miniStory;
    if (item.drills) L[id].drills = item.drills;
    if (item.extraVocab) {
      const existing = L[id].vocab || [];
      const seen = new Set(existing.map((w) => w[0]));
      L[id].vocab = existing.concat(item.extraVocab.filter((w) => !seen.has(w[0])));
    }
  });
})();
