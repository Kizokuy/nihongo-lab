(() => {
  const D = window.NIHONGO_DATA;
  if (!D) return;
  const moreVocab = [
    // N5 core
    { id: "vm1", level: "N5", word: "今日", reading: "きょう (kyou)", meaning: "Сегодня" },
    { id: "vm2", level: "N5", word: "明日", reading: "あした (ashita)", meaning: "Завтра" },
    { id: "vm3", level: "N5", word: "昨日", reading: "きのう (kinou)", meaning: "Вчера" },
    { id: "vm4", level: "N5", word: "時間", reading: "じかん (jikan)", meaning: "Время" },
    { id: "vm5", level: "N5", word: "駅", reading: "えき (eki)", meaning: "Станция" },
    { id: "vm6", level: "N5", word: "学校", reading: "がっこう (gakkou)", meaning: "Школа" },
    { id: "vm7", level: "N5", word: "会社", reading: "かいしゃ (kaisha)", meaning: "Компания" },
    { id: "vm8", level: "N5", word: "天気", reading: "てんき (tenki)", meaning: "Погода" },
    { id: "vm9", level: "N5", word: "高い", reading: "たかい (takai)", meaning: "Высокий / дорогой" },
    { id: "vm10", level: "N5", word: "安い", reading: "やすい (yasui)", meaning: "Дешёвый" },
    { id: "vm11", level: "N5", word: "新しい", reading: "あたらしい (atarashii)", meaning: "Новый" },
    { id: "vm12", level: "N5", word: "古い", reading: "ふるい (furui)", meaning: "Старый" },
    { id: "vm13", level: "N5", word: "見る", reading: "みる (miru)", meaning: "Смотреть" },
    { id: "vm14", level: "N5", word: "聞く", reading: "きく (kiku)", meaning: "Слушать / спрашивать" },
    { id: "vm15", level: "N5", word: "読む", reading: "よむ (yomu)", meaning: "Читать" },
    { id: "vm16", level: "N5", word: "書く", reading: "かく (kaku)", meaning: "Писать" },
    { id: "vm17", level: "N5", word: "話す", reading: "はなす (hanasu)", meaning: "Говорить" },
    { id: "vm18", level: "N5", word: "行く", reading: "いく (iku)", meaning: "Идти / ехать" },
    { id: "vm19", level: "N5", word: "来る", reading: "くる (kuru)", meaning: "Приходить" },
    { id: "vm20", level: "N5", word: "帰る", reading: "かえる (kaeru)", meaning: "Возвращаться домой" },
    // N4 core
    { id: "vm21", level: "N4", word: "準備", reading: "じゅんび (junbi)", meaning: "Подготовка" },
    { id: "vm22", level: "N4", word: "説明", reading: "せつめい (setsumei)", meaning: "Объяснение" },
    { id: "vm23", level: "N4", word: "連絡", reading: "れんらく (renraku)", meaning: "Контакт / связь" },
    { id: "vm24", level: "N4", word: "約束", reading: "やくそく (yakusoku)", meaning: "Обещание / встреча" },
    { id: "vm25", level: "N4", word: "予定", reading: "よてい (yotei)", meaning: "План / расписание" },
    { id: "vm26", level: "N4", word: "理由", reading: "りゆう (riyuu)", meaning: "Причина" },
    { id: "vm27", level: "N4", word: "意味", reading: "いみ (imi)", meaning: "Значение / смысл" },
    { id: "vm28", level: "N4", word: "心配", reading: "しんぱい (shinpai)", meaning: "Беспокойство" },
    { id: "vm29", level: "N4", word: "安全", reading: "あんぜん (anzen)", meaning: "Безопасность" },
    { id: "vm30", level: "N4", word: "危険", reading: "きけん (kiken)", meaning: "Опасность" },
    { id: "vm31", level: "N4", word: "急ぐ", reading: "いそぐ (isogu)", meaning: "Торопиться" },
    { id: "vm32", level: "N4", word: "選ぶ", reading: "えらぶ (erabu)", meaning: "Выбирать" },
    { id: "vm33", level: "N4", word: "変える", reading: "かえる (kaeru)", meaning: "Менять" },
    { id: "vm34", level: "N4", word: "忘れる", reading: "わすれる (wasureru)", meaning: "Забывать" },
    { id: "vm35", level: "N4", word: "覚える", reading: "おぼえる (oboeru)", meaning: "Запоминать" },
    // N3 core
    { id: "vm36", level: "N3", word: "結果", reading: "けっか (kekka)", meaning: "Результат" },
    { id: "vm37", level: "N3", word: "成功", reading: "せいこう (seikou)", meaning: "Успех" },
    { id: "vm38", level: "N3", word: "失敗", reading: "しっぱい (shippai)", meaning: "Неудача / провал" },
    { id: "vm39", level: "N3", word: "努力", reading: "どりょく (doryoku)", meaning: "Усилие" },
    { id: "vm40", level: "N3", word: "自信", reading: "じしん (jishin)", meaning: "Уверенность в себе" },
    { id: "vm41", level: "N3", word: "責任", reading: "せきにん (sekinin)", meaning: "Ответственность" },
    { id: "vm42", level: "N3", word: "影響", reading: "えいきょう (eikyou)", meaning: "Влияние" },
    { id: "vm43", level: "N3", word: "冷静", reading: "れいせい (reisei)", meaning: "Хладнокровный" },
    { id: "vm44", level: "N3", word: "情熱", reading: "じょうねつ (jounetsu)", meaning: "Страсть / энтузиазм" },
    { id: "vm45", level: "N3", word: "性格", reading: "せいかく (seikaku)", meaning: "Характер" },
    { id: "vm46", level: "N3", word: "存在", reading: "そんざい (sonzai)", meaning: "Существование" },
    { id: "vm47", level: "N3", word: "意識", reading: "いしき (ishiki)", meaning: "Сознание" },
    { id: "vm48", level: "N3", word: "確認", reading: "かくにん (kakunin)", meaning: "Подтверждение / проверка" },
    { id: "vm49", level: "N3", word: "作戦", reading: "さくせん (sakusen)", meaning: "План / тактика" },
    { id: "vm50", level: "N3", word: "決着", reading: "けっちゃく (ketchaku)", meaning: "Развязка / финал" }
  ];
  const seen = new Set(D.flashcards.map((v) => v.word));
  moreVocab.forEach((v) => { if (!seen.has(v.word)) { D.flashcards.push(v); seen.add(v.word); } });
})();
