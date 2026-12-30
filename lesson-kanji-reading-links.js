(() => {
  const D = window.NIHONGO_DATA;
  if (!D) return;

  const kanjiMap = {};
  const readingMap = {};

  const levels = ["0", "N5", "N4", "N3", "N2", "N1"];
  levels.forEach((lvl) => {
    const ls = D.lessons.filter((l) => l.level === lvl);
    const ks = D.kanji.filter((k) => k.l === lvl).map((k) => k.c);
    const rs = D.readings.filter((r) => r.level === lvl).map((r) => r.id);

    if (ls.length && ks.length) {
      // Distribute kanji evenly across all lessons of this level (100% coverage, zero orphans!)
      const chunk = Math.ceil(ks.length / ls.length);
      ls.forEach((l, i) => {
        const slice = ks.slice(i * chunk, (i + 1) * chunk);
        if (slice.length) kanjiMap[l.id] = slice;
      });
    }

    if (ls.length && rs.length) {
      // Attach 1–2 matching reading texts per lesson in round-robin so every text is practiced
      ls.forEach((l, i) => {
        const picks = [rs[i % rs.length]];
        if (rs.length > 1) picks.push(rs[(i + 1) % rs.length]);
        readingMap[l.id] = [...new Set(picks)];
      });
    }
  });

  window.NIHONGO_LESSON_KANJI = kanjiMap;
  window.NIHONGO_LESSON_READINGS = readingMap;
})();
