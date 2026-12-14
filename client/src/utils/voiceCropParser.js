const UNIT_PATTERNS = [
  {
    unit: 'kg',
    words: [
      'kilograms',
      'kilogram',
      'kilos',
      'kilo',
      'kgs',
      'kg',
      'ಕೆಜಿ',
      'ಕೆಜಿಗೆ',
      'ಕೆಜಿಗಳು',
      'ಕೆ.ಜಿ',
      'ಕೆ.ಜಿಗೆ',
      'ಕಿಲೋಗ್ರಾಂ',
      'ಕಿಲೋಗ್ರಾಂಗೆ',
      'ಕಿಲೋ',
      'ಕಿಲೋಗೆ',
      'ಕಿ.ಗ್ರಾಂ',
    ],
  },
  {
    unit: 'quintal',
    words: [
      'quintals',
      'quintal',
      'qtl',
      'ಕ್ವಿಂಟಲ್',
      'ಕ್ವಿಂಟಲ್ಗೆ',
      'ಕ್ವಿಂಟಲ್ಗಳು',
      'ಕ್ವಿಂಟಾಲ್',
      'ಕ್ವಿಂಟಾಲ್ಗೆ',
      'ಕ್ವಿಂಟಲ್ಲಿಗೆ',
      'ಕ್ವಿಂಟಲಿಗೆ',
    ],
  },
  {
    unit: 'dozen',
    words: [
      'dozens',
      'dozen',
      'doz',
      'ಡಜನ್',
      'ಡಜನು',
      'ಡಜನ್ಗೆ',
      'ಡಜನಿಗೆ',
      'ಡಜನ್ನಿಗೆ',
      'ಡಜನ್ಗಳು',
      'ಡಝನ್',
      'ಡಝನ್ಗೆ',
    ],
  },
  {
    unit: 'bunch',
    words: ['bunches', 'bunch', 'bundles', 'bundle', 'ಕಟ್ಟುಗಳು', 'ಕಟ್ಟುಗಳಿಗೆ', 'ಕಟ್ಟಿಗೆ', 'ಕಟ್ಟು', 'ಬಂಚ್'],
  },
  {
    unit: 'litre',
    words: [
      'litres',
      'liters',
      'litre',
      'liter',
      'ltrs',
      'ltr',
      'ಲೀಟರು',
      'ಲೀಟರ್',
      'ಲೀಟರ್ಗೆ',
      'ಲೀಟರಿಗೆ',
      'ಲೀಟರುಗಳಿಗೆ',
      'ಲೀಟರ್ಗಳು',
    ],
  },
];

const DATIVE_PER_UNIT_WORDS = {
  ಕೆಜಿಗೆ: 'kg',
  'ಕೆ.ಜಿಗೆ': 'kg',
  ಕಿಲೋಗೆ: 'kg',
  ಕಿಲೋಗ್ರಾಂಗೆ: 'kg',
  ಕ್ವಿಂಟಲ್ಗೆ: 'quintal',
  ಕ್ವಿಂಟಾಲ್ಗೆ: 'quintal',
  ಕ್ವಿಂಟಲ್ಲಿಗೆ: 'quintal',
  ಕ್ವಿಂಟಲಿಗೆ: 'quintal',
  ಡಜನ್ಗೆ: 'dozen',
  ಡಜನಿಗೆ: 'dozen',
  ಡಜನ್ನಿಗೆ: 'dozen',
  ಡಝನ್ಗೆ: 'dozen',
  ಕಟ್ಟಿಗೆ: 'bunch',
  ಲೀಟರ್ಗೆ: 'litre',
  ಲೀಟರಿಗೆ: 'litre',
};

const CURRENCY_BEFORE_WORDS = [
  '₹',
  'rs.',
  'rs',
  'inr',
  'rupees',
  'rupee',
  'price',
  'rate',
  'ರೂಪಾಯಿ',
  'ರೂಪಾಯಿಗೆ',
  'ರುಪಾಯಿ',
  'ರುಪಾಯಿಗೆ',
  'ರೂ.',
  'ರೂ',
  'ರು',
  'ದರ',
  'ಬೆಲೆ',
  'ಬೆಲೆಗೆ',
  'ರೇಟ್',
];
const CURRENCY_AFTER_WORDS = [
  'rs.',
  'rs',
  'inr',
  'rupees',
  'rupee',
  '₹',
  'ರೂಪಾಯಿಗಳು',
  'ರೂಪಾಯಿಗಳಿಗೆ',
  'ರೂಪಾಯಿಗೆ',
  'ರೂಪಾಯಿಯ',
  'ರೂಪಾಯಿ',
  'ರುಪಾಯಿ',
  'ರುಪಾಯಿಗೆ',
  'ರೂ.',
  'ರೂ',
  'ರು',
];
const PER_WORDS = ['per', 'a', 'each', '/', 'ಪ್ರತಿ', 'ಒಂದಕ್ಕೆ'];

const EXTRA_CROP_TERMS_BY_KEY = {
  tomato: ['ಟೊಮ್ಯಾಟೊ', 'ಟೊಮೊಟೊ', 'ಟಮೋಟೊ', 'ಟೊಮೆಟೊ'],
  onion: ['ಉಳ್ಳಾಗಡ್ಡಿ', 'ಇರುಳ್ಳಿ'],
  potato: ['ಆಲೂಗೆಡ್ಡೆ', 'ಬಟಾಟೆ', 'ಅಲುಗಡ್ಡೆ'],
  banana: ['ಬಾಳೆ ಹಣ್ಣು', 'ಬಾಳೆಕಾಯಿ', 'ಏಲಕ್ಕಿ ಬಾಳೆ'],
  okra: ['ಬೆಂಡೇಕಾಯಿ'],
  coriander_leaves: ['ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪ'],
  chilli: ['ಮೆಣಸು'],
  coffee: ['ಕಾಫಿ'],
  rice: ['ಭತ್ತ'],
};

const KANNADA_DIGIT_MAP = {
  '೦': '0',
  '೧': '1',
  '೨': '2',
  '೩': '3',
  '೪': '4',
  '೫': '5',
  '೬': '6',
  '೭': '7',
  '೮': '8',
  '೯': '9',
};

const EN_SMALL_NUMBERS = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
};

const EN_TENS_NUMBERS = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

const KN_EXACT_NUMBERS = {
  ಸೊನ್ನೆ: 0,
  ಒಂದು: 1,
  ಒಂದ: 1,
  ಎರಡು: 2,
  ಎರಡ: 2,
  ಮೂರು: 3,
  ನಾಲ್ಕು: 4,
  ಐದು: 5,
  ಆರು: 6,
  ಏಳು: 7,
  ಎಂಟು: 8,
  ಒಂಬತ್ತು: 9,
  ಹತ್ತು: 10,
  ಹನ್ನೊಂದು: 11,
  ಹನ್ನೆರಡು: 12,
  ಹದಿಮೂರು: 13,
  ಹದಿನಾಲ್ಕು: 14,
  ಹದಿನೈದು: 15,
  ಹದಿನಾರು: 16,
  ಹದಿನೇಳು: 17,
  ಹದಿನೆಂಟು: 18,
  ಹತ್ತೊಂಬತ್ತು: 19,
  ಇಪ್ಪತ್ತು: 20,
  ಮೂವತ್ತು: 30,
  ನಲವತ್ತು: 40,
  ನಾಲ್ವತ್ತು: 40,
  ಐವತ್ತು: 50,
  ಅರವತ್ತು: 60,
  ಎಪ್ಪತ್ತು: 70,
  ಎಂಬತ್ತು: 80,
  ತೊಂಬತ್ತು: 90,
};

const KN_TENS_STEMS = [
  ['ಇಪ್ಪತ್ತ', 20],
  ['ಇಪ್ಪತ್', 20],
  ['ಮೂವತ್ತ', 30],
  ['ಮೂವತ್', 30],
  ['ನಲವತ್ತ', 40],
  ['ನಲವತ್', 40],
  ['ನಾಲ್ವತ್ತ', 40],
  ['ನಾಲ್ವತ್', 40],
  ['ಐವತ್ತ', 50],
  ['ಐವತ್', 50],
  ['ಅರವತ್ತ', 60],
  ['ಅರವತ್', 60],
  ['ಎಪ್ಪತ್ತ', 70],
  ['ಎಪ್ಪತ್', 70],
  ['ಎಂಬತ್ತ', 80],
  ['ಎಂಬತ್', 80],
  ['ತೊಂಬತ್ತ', 90],
  ['ತೊಂಬತ್', 90],
];

const KN_COMPOUND_UNIT_SUFFIXES = [
  ['\u0CCAಂದು', 1],
  ['ಒಂದು', 1],
  ['\u0CC6ರಡು', 2],
  ['ಎರಡು', 2],
  ['ಮೂರು', 3],
  ['ನಾಲ್ಕು', 4],
  ['\u0CC8ದು', 5],
  ['ಐದು', 5],
  ['\u0CBEರು', 6],
  ['ಆರು', 6],
  ['\u0CC7ಳು', 7],
  ['ಏಳು', 7],
  ['\u0CC6ಂಟು', 8],
  ['ಎಂಟು', 8],
  ['\u0CCAಂಬತ್ತು', 9],
  ['ಒಂಬತ್ತು', 9],
];

const KN_HUNDRED_WORDS = {
  ನೂರು: 100,
  ನೂರಾ: 100,
  ಇನ್ನೂರು: 200,
  ಇನ್ನೂರ: 200,
  ಮುನ್ನೂರು: 300,
  ಮುನ್ನೂರ: 300,
  ನಾನ್ನೂರು: 400,
  ನಾನ್ನೂರ: 400,
  ಐನೂರು: 500,
  ಐನೂರ: 500,
  ಆರುನೂರು: 600,
  ಆರುನೂರ: 600,
  ಆರ್ನೂರು: 600,
  ಆರ್ನೂರ: 600,
  ಏಳುನೂರು: 700,
  ಏಳುನೂರ: 700,
  ಏಳ್ನೂರು: 700,
  ಏಳ್ನೂರ: 700,
  ಎಂಟುನೂರು: 800,
  ಎಂಟುನೂರ: 800,
  ಒಂಬೈನೂರು: 900,
  ಒಂಬೈನೂರ: 900,
  ಎಂಬೈನೂರು: 900,
};

function parseSingleKannadaNumberWord(word) {
  if (!word) return null;
  if (Object.hasOwn(KN_EXACT_NUMBERS, word)) {
    return { type: 'small', value: KN_EXACT_NUMBERS[word] };
  }
  if (Object.hasOwn(KN_HUNDRED_WORDS, word)) {
    return { type: 'hundred', value: KN_HUNDRED_WORDS[word] };
  }
  if (word === 'ಸಾವಿರ' || word === 'ಸಾವಿರದ') {
    return { type: 'thousand', value: 1000 };
  }
  for (const [stem, tensVal] of KN_TENS_STEMS) {
    if (word.startsWith(stem)) {
      const rest = word.slice(stem.length);
      for (const [suffix, unitVal] of KN_COMPOUND_UNIT_SUFFIXES) {
        if (rest === suffix) {
          return { type: 'small', value: tensVal + unitVal };
        }
      }
    }
  }
  return null;
}

function replaceSpokenKannadaNumbers(text) {
  const tokens = text.split(' ');
  const out = [];
  let i = 0;

  while (i < tokens.length) {
    let total = 0;
    let current = 0;
    let consumed = 0;

    while (i + consumed < tokens.length) {
      const clean = tokens[i + consumed].replace(/^[,.;:!?-]+|[,.;:!?-]+$/g, '');
      const parsed = parseSingleKannadaNumberWord(clean);
      if (!parsed) break;

      if (parsed.type === 'hundred') {
        if (current > 0 && current < 10 && parsed.value === 100) {
          current *= 100;
        } else {
          current += parsed.value;
        }
        consumed += 1;
      } else if (parsed.type === 'thousand') {
        total += (current || 1) * 1000;
        current = 0;
        consumed += 1;
      } else {
        current += parsed.value;
        consumed += 1;
      }
    }

    if (consumed > 0) {
      out.push(String(total + current));
      i += consumed;
    } else {
      out.push(tokens[i]);
      i += 1;
    }
  }

  return out.join(' ');
}

function replaceSpokenEnglishNumbers(text) {
  const tokens = text.split(' ');
  const out = [];
  let i = 0;

  while (i < tokens.length) {
    let total = 0;
    let current = 0;
    let consumed = 0;

    while (i + consumed < tokens.length) {
      const clean = tokens[i + consumed].toLowerCase().replace(/^[,.;:!?-]+|[,.;:!?-]+$/g, '');
      if (clean === 'and' && consumed > 0) {
        consumed += 1;
        continue;
      }
      if (Object.hasOwn(EN_SMALL_NUMBERS, clean)) {
        current += EN_SMALL_NUMBERS[clean];
        consumed += 1;
      } else if (Object.hasOwn(EN_TENS_NUMBERS, clean)) {
        current += EN_TENS_NUMBERS[clean];
        consumed += 1;
      } else if (clean === 'hundred') {
        current = (current || 1) * 100;
        consumed += 1;
      } else if (clean === 'thousand') {
        total += (current || 1) * 1000;
        current = 0;
        consumed += 1;
      } else {
        break;
      }
    }

    if (consumed > 0) {
      out.push(String(total + current));
      i += consumed;
    } else {
      out.push(tokens[i]);
      i += 1;
    }
  }

  return out.join(' ');
}

function normalizeTranscript(raw) {
  let str = String(raw || '').trim();
  // Remove invisible ZWNJ/ZWJ chars emitted by Kannada STT (e.g. ಡಜನ್‌ಗೆ -> ಡಜನ್ಗೆ, ಬೀಟ್‌ರೂಟ್ -> ಬೀಟ್‌ರೂಟ್ without ZWNJ)
  str = str.replace(/[\u200B-\u200D\uFEFF]/g, '');
  // Convert Kannada numerals to ASCII
  str = str.replace(/[೦-೯]/g, (ch) => KANNADA_DIGIT_MAP[ch] || ch);
  // Strip Indian price suffix like "40/-" and normalize "k.g." / "ಕೆ.ಜಿ."
  str = str.replace(/\/-/g, '');
  str = str.replace(/\bk\.?\s*g\.?\b/gi, 'kg');
  str = str.replace(/ಕೆ\.\s*ಜಿ\.?/g, 'ಕೆಜಿ');
  // Remove commas inside numbers like 1,200 -> 1200
  str = str.replace(/(?<=\d),(?=\d)/g, '');
  // Ensure space between ₹ and numbers, and between numbers and attached units (e.g. 50kg -> 50 kg, ₹40 -> ₹ 40)
  str = str.replace(/₹/g, ' ₹ ');
  str = str.replace(/(\d+(?:\.\d+)?)([a-zA-Z\u0C80-\u0CFF]+)/g, '$1 $2');
  str = str.replace(/([a-zA-Z\u0C80-\u0CFF]+)(\d+(?:\.\d+)?)/g, '$1 $2');
  str = str.replace(/\s+/g, ' ').trim();
  str = replaceSpokenKannadaNumbers(str);
  str = replaceSpokenEnglishNumbers(str);
  return str.replace(/\s+/g, ' ').trim();
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchUnitWord(token) {
  const clean = String(token || '')
    .toLowerCase()
    .replace(/^[,.;:!?]+|[,.;:!?]+$/g, '');
  if (!clean) return null;
  for (const entry of UNIT_PATTERNS) {
    if (entry.words.includes(clean)) {
      return entry.unit;
    }
  }
  return null;
}

function matchDativePerUnitWord(token) {
  const clean = String(token || '')
    .toLowerCase()
    .replace(/^[,.;:!?]+|[,.;:!?]+$/g, '');
  return DATIVE_PER_UNIT_WORDS[clean] || null;
}

function isCurrencyToken(token, list) {
  const clean = String(token || '')
    .toLowerCase()
    .replace(/^[,.;:!?]+|[,.;:!?]+$/g, '');
  return list.includes(clean);
}

function isPerToken(token) {
  const clean = String(token || '')
    .toLowerCase()
    .replace(/^[,.;:!?]+|[,.;:!?]+$/g, '');
  return PER_WORDS.includes(clean);
}

function extractNumbersAndUnit(normalized) {
  if (!normalized) {
    return { price: null, quantity: null, unit: null, consumedTokenIndexes: new Set() };
  }

  const tokens = normalized.split(' ');
  const consumedTokenIndexes = new Set();
  const numericItems = [];
  let detectedUnit = null;
  let priceUnit = null;
  let quantityUnit = null;

  for (let i = 0; i < tokens.length; i += 1) {
    const rawTok = tokens[i].replace(/^[,.;:!?]+|[,.;:!?]+$/g, '');
    if (!/^\d+(?:\.\d+)?$/.test(rawTok)) {
      const standaloneUnit = matchUnitWord(rawTok);
      if (standaloneUnit) {
        if (!detectedUnit) detectedUnit = standaloneUnit;
        consumedTokenIndexes.add(i);
        if (i > 0 && isPerToken(tokens[i - 1])) {
          consumedTokenIndexes.add(i - 1);
        }
      }
      continue;
    }

    const value = Number(rawTok);
    if (!Number.isFinite(value)) continue;

    const prev1 = i > 0 ? tokens[i - 1] : '';
    const prev2 = i > 1 ? tokens[i - 2] : '';
    const next1 = i + 1 < tokens.length ? tokens[i + 1] : '';
    const next2 = i + 2 < tokens.length ? tokens[i + 2] : '';
    const next3 = i + 3 < tokens.length ? tokens[i + 3] : '';

    // Handle "1 ಕೆಜಿಗೆ 40 ರೂಪಾಯಿ 50 ಕೆಜಿ" -> "1 ಕೆಜಿಗೆ" means "per kg", not quantity=1
    if (
      value === 1 &&
      matchDativePerUnitWord(next1) &&
      tokens.some((tok, idx) => idx > i + 1 && /^\d+(?:\.\d+)?$/.test(tok.replace(/^[,.;:!?]+|[,.;:!?]+$/g, '')))
    ) {
      const perUnit = matchDativePerUnitWord(next1);
      if (!detectedUnit) detectedUnit = perUnit;
      consumedTokenIndexes.add(i);
      consumedTokenIndexes.add(i + 1);
      continue;
    }

    let role = null;
    let itemUnit = null;

    const hasCurrencyBefore = isCurrencyToken(prev1, CURRENCY_BEFORE_WORDS);
    const hasCurrencyAfter = isCurrencyToken(next1, CURRENCY_AFTER_WORDS);
    const prev1DativeUnit = matchDativePerUnitWord(prev1);
    const hasPerBefore = isPerToken(prev1) || Boolean(prev1DativeUnit);
    const next1Unit = matchUnitWord(next1);
    const next2Unit = matchUnitWord(next2);
    const next3Unit = matchUnitWord(next3);

    // Check patterns like "55 per dozen", "55 / kg", "40 rupees per kg", "40 ರೂಪಾಯಿ ಪ್ರತಿ ಕೆಜಿ"
    if (isPerToken(next1) && next2Unit) {
      role = 'price';
      itemUnit = next2Unit;
      consumedTokenIndexes.add(i);
      consumedTokenIndexes.add(i + 1);
      consumedTokenIndexes.add(i + 2);
    } else if (hasCurrencyAfter && isPerToken(next2) && next3Unit) {
      role = 'price';
      itemUnit = next3Unit;
      consumedTokenIndexes.add(i);
      consumedTokenIndexes.add(i + 1);
      consumedTokenIndexes.add(i + 2);
      consumedTokenIndexes.add(i + 3);
    } else if (hasCurrencyBefore || hasCurrencyAfter) {
      role = 'price';
      consumedTokenIndexes.add(i);
      if (hasCurrencyBefore) consumedTokenIndexes.add(i - 1);
      if (hasCurrencyAfter) {
        consumedTokenIndexes.add(i + 1);
        if (next2Unit && !isPerToken(next2)) {
          // e.g. "40 rupees 50 kg" -> next2 is NOT a unit, next2Unit only triggers if unit immediately follows currency
          itemUnit = next2Unit;
          consumedTokenIndexes.add(i + 2);
        }
      }
      if (!itemUnit && prev1DativeUnit) {
        itemUnit = prev1DativeUnit;
      }
    } else if (prev1DativeUnit && !next1Unit) {
      // e.g. "ಕೆಜಿಗೆ 40" or "ಡಜನ್ಗೆ 55"
      role = 'price';
      itemUnit = prev1DativeUnit;
      consumedTokenIndexes.add(i);
      consumedTokenIndexes.add(i - 1);
    } else if (next1Unit && hasPerBefore) {
      role = 'price';
      itemUnit = next1Unit;
      consumedTokenIndexes.add(i);
      consumedTokenIndexes.add(i + 1);
    } else if (next1Unit) {
      role = 'quantity';
      itemUnit = next1Unit;
      consumedTokenIndexes.add(i);
      consumedTokenIndexes.add(i + 1);
    } else if (next1.toLowerCase() === 'ಗೆ' && matchUnitWord(prev1)) {
      // e.g. "ಕೆಜಿ ಗೆ 40"
      role = 'price';
      itemUnit = matchUnitWord(prev1);
      consumedTokenIndexes.add(i);
    } else {
      consumedTokenIndexes.add(i);
    }

    if (itemUnit) {
      if (role === 'price' && !priceUnit) priceUnit = itemUnit;
      if (role === 'quantity' && !quantityUnit) quantityUnit = itemUnit;
      if (!detectedUnit) detectedUnit = itemUnit;
    }

    numericItems.push({ index: i, value, role });
  }

  let price = null;
  let quantity = null;

  const explicitPrice = numericItems.find((n) => n.role === 'price' && n.value > 0);
  const explicitQty = numericItems.find((n) => n.role === 'quantity' && n.value >= 0);

  if (explicitPrice) price = explicitPrice.value;
  if (explicitQty) quantity = explicitQty.value;

  const remaining = numericItems.filter(
    (n) => n !== explicitPrice && n !== explicitQty
  );

  for (const item of remaining) {
    if (price === null && item.value > 0) {
      price = item.value;
    } else if (quantity === null && item.value >= 0) {
      quantity = item.value;
    }
  }

  return {
    price,
    quantity,
    unit: quantityUnit || priceUnit || detectedUnit,
    consumedTokenIndexes,
  };
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

function normalizeKannadaPhonetic(str) {
  // Collapse common Kannada STT vowel-sign and glide variations (e.g. ಟೊಮ್ಯಾಟೊ vs ಟೊಮೇಟೊ)
  return String(str || '')
    .replace(/\s+/g, '')
    .replace(/್ಯಾ/g, 'ೇ')
    .replace(/[ಾಿೀುೂೃೆೇೈೊೋೌಂಃ್]/g, (ch) => {
      if (ch === 'ೀ') return 'ಿ';
      if (ch === 'ೂ') return 'ು';
      if (ch === 'ೇ') return 'ೆ';
      if (ch === 'ೋ') return 'ೊ';
      return ch;
    });
}

function extractKannadaConsonants(str) {
  return String(str || '')
    .replace(/\s+/g, '')
    .replace(/್ಯ/g, '')
    .replace(/[\u0CBE-\u0CCD\u0C82\u0C83]/g, '');
}

function stripKannadaCaseSuffix(word) {
  const stripped = String(word || '').replace(/(?:ಗಳಿಗೆ|ಗಳ|ಕ್ಕೆ|ಗೆ|ನ್ನು|ಅನ್ನು)$/, '');
  return stripped.length >= 2 ? stripped : word;
}

function buildCropTerms(crop) {
  const rawTerms = [
    crop.name_en,
    crop.name_kn,
    ...(String(crop.aliases || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)),
    ...(EXTRA_CROP_TERMS_BY_KEY[crop.key] || []),
  ];

  const terms = new Set();
  for (const term of rawTerms) {
    const clean = String(term || '')
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .trim();
    if (!clean) continue;
    terms.add(clean);
    // Strip parenthetical alternatives like "Ragi (Finger Millet)" -> "Ragi"
    const withoutParen = clean.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
    if (withoutParen && withoutParen !== clean) {
      terms.add(withoutParen);
    }
  }
  return [...terms];
}

function matchCropFromText(text, cropCatalog) {
  if (!text || !Array.isArray(cropCatalog) || cropCatalog.length === 0) {
    return null;
  }

  const lowerText = text.toLowerCase();
  const compactText = lowerText.replace(/\s+/g, '');
  const words = lowerText.split(' ').filter(Boolean);
  const candidateSet = new Set();

  const pushCandidate = (val) => {
    if (!val) return;
    candidateSet.add(val);
    if (/[\u0C80-\u0CFF]/.test(val)) {
      const base = stripKannadaCaseSuffix(val);
      if (base !== val) candidateSet.add(base);
    }
  };

  for (let i = 0; i < words.length; i += 1) {
    pushCandidate(words[i]);
    if (i + 1 < words.length) {
      pushCandidate(`${words[i]} ${words[i + 1]}`);
      pushCandidate(`${words[i]}${words[i + 1]}`);
    }
    if (i + 2 < words.length) {
      pushCandidate(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
    }
  }
  const candidates = [...candidateSet];

  let bestCrop = null;
  let bestScore = 0;

  for (const crop of cropCatalog) {
    const terms = buildCropTerms(crop);
    for (const rawTerm of terms) {
      const term = rawTerm.toLowerCase();
      const compactTerm = term.replace(/\s+/g, '');
      const hasKannada = /[\u0C80-\u0CFF]/.test(term);

      let score = 0;

      // 1. Exact phrase / word-boundary match
      if (hasKannada) {
        if (lowerText.includes(term) || compactText.includes(compactTerm)) {
          score = 100 + compactTerm.length;
        }
      } else {
        const boundaryRegex = new RegExp(`(?:^|\\s)${escapeRegex(term)}(?:$|\\s|[.,!?])`, 'i');
        if (boundaryRegex.test(lowerText)) {
          score = 100 + term.length;
        }
      }

      // 2. Kannada phonetic / consonant-skeleton match (handles e.g. ಟೊಮ್ಯಾಟೊ -> ಟೊಮೇಟೊ)
      if (score === 0 && hasKannada && compactTerm.length >= 2) {
        const termSkeleton = extractKannadaConsonants(compactTerm);
        const termPhonetic = normalizeKannadaPhonetic(compactTerm);

        for (const cand of candidates) {
          if (!/[\u0C80-\u0CFF]/.test(cand)) continue;
          const candCompact = cand.replace(/\s+/g, '');
          if (candCompact.length < 2) continue;

          if (normalizeKannadaPhonetic(candCompact) === termPhonetic) {
            score = Math.max(score, 95 + compactTerm.length);
          } else if (
            termSkeleton.length >= 2 &&
            extractKannadaConsonants(candCompact) === termSkeleton
          ) {
            score = Math.max(score, 90 + termSkeleton.length);
          } else {
            const dist = levenshtein(termPhonetic, normalizeKannadaPhonetic(candCompact));
            const maxLen = Math.max(termPhonetic.length, candCompact.length);
            if (maxLen >= 4 && dist <= 2 && dist / maxLen <= 0.35) {
              score = Math.max(score, 75 - dist * 5 + compactTerm.length);
            }
          }
        }
      }

      // 3. Lightweight English fuzzy match (handles minor STT typos like "tamato" -> "tomato")
      if (score === 0 && !hasKannada && term.length >= 4) {
        for (const cand of candidates) {
          if (/[\u0C80-\u0CFF]/.test(cand) || cand.length < 4) continue;
          if (Math.abs(cand.length - term.length) > 2) continue;
          const dist = levenshtein(term, cand);
          const maxLen = Math.max(term.length, cand.length);
          if (dist <= 2 && dist / maxLen <= 0.28) {
            score = Math.max(score, 70 - dist * 10 + term.length);
          }
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestCrop = crop;
      }
    }
  }

  return bestCrop;
}

/**
 * Parse a spoken English, Kannada, or code-switched crop listing transcript into
 * structured listing fields without inventing missing numeric values.
 */
export function parseVoiceCropInput(transcript, cropCatalog = []) {
  const rawTranscript = String(transcript || '').trim();
  const normalized = normalizeTranscript(rawTranscript);

  const { price, quantity, unit: parsedUnit, consumedTokenIndexes } =
    extractNumbersAndUnit(normalized);

  const tokens = normalized ? normalized.split(' ') : [];
  const residualText = tokens
    .filter((_, idx) => !consumedTokenIndexes.has(idx))
    .join(' ')
    .trim();

  const crop =
    matchCropFromText(residualText, cropCatalog) ||
    matchCropFromText(normalized, cropCatalog) ||
    null;

  const unit = parsedUnit || (crop ? crop.default_unit || 'kg' : null);

  const missingFields = [];
  if (!crop) missingFields.push('crop');
  if (price === null) missingFields.push('price');
  if (quantity === null) missingFields.push('quantity');
  if (!unit) missingFields.push('unit');

  return {
    crop,
    price,
    quantity,
    unit,
    missingFields,
    rawTranscript,
  };
}
