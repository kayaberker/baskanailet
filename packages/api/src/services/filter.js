const HARD_BLOCK_WORDS = [
  'orospu', 'oç', 'piç', 'göt', 'sik', 'amk', 'amına', 'bok',
  'orospu çocuğu', 'ibne', 'kahpe', 'sürtük', 'kaltak',
];

const SOFT_WARN_PHRASES = [
  'bir halt olmaz', 'hiçbir işe yaramaz', 'zaten çalışmıyor',
  'boşuna uğraşıyoruz', 'kimse bakmaz', 'işe yaramaz',
  'bunlar çalışmaz', 'devlet umursamaz', 'belediye umursamaz',
];

const POLITICAL_PATTERNS = [
  /\b(akp|chp|mhp|hdp|deva|iyi parti)\b/i,
  /\b(erdoğan|kılıçdaroğlu|bahçeli)\b/i,
];

export function checkContent(text) {
  if (!text) return { blocked: false, warned: false, matchedWords: [] };

  const lower = text.toLowerCase();
  const matchedHard = HARD_BLOCK_WORDS.filter(w => lower.includes(w));
  if (matchedHard.length > 0) {
    return { blocked: true, warned: false, type: 'hard_block', matchedWords: matchedHard };
  }

  const matchedSoft = SOFT_WARN_PHRASES.filter(p => lower.includes(p));
  const matchedPolitical = POLITICAL_PATTERNS.filter(r => r.test(lower));

  if (matchedSoft.length > 0 || matchedPolitical.length > 0) {
    const matchedWords = [
      ...matchedSoft,
      ...matchedPolitical.map(r => r.source),
    ];
    return { blocked: false, warned: true, type: 'soft_warn', matchedWords };
  }

  return { blocked: false, warned: false, matchedWords: [] };
}
