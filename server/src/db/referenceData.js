const CROP_CATALOG = [
  // Existing 12 demo crops
  {
    key: 'coffee',
    name_en: 'Coffee Beans',
    name_kn: 'ಕಾಫಿ ಬೀಜ',
    category: 'Coffee & Plantation',
    default_unit: 'kg',
    aliases: 'coffee, coffee beans, arabica coffee, robusta coffee, ಕಾಫಿ, ಕಾಫಿ ಬೀಜ',
  },
  {
    key: 'tomato',
    name_en: 'Tomato',
    name_kn: 'ಟೊಮೇಟೊ',
    category: 'Vegetables',
    default_unit: 'kg',
    aliases: 'tomato, tomatoes, nati tomato, ಟೊಮೇಟೊ',
  },
  {
    key: 'onion',
    name_en: 'Onion',
    name_kn: 'ಈರುಳ್ಳಿ',
    category: 'Vegetables',
    default_unit: 'kg',
    aliases: 'onion, onions, red onion, eerulli, ಈರುಳ್ಳಿ',
  },
  {
    key: 'potato',
    name_en: 'Potato',
    name_kn: 'ಆಲೂಗಡ್ಡೆ',
    category: 'Vegetables',
    default_unit: 'kg',
    aliases: 'potato, potatoes, alugadde, ಆಲೂಗಡ್ಡೆ',
  },
  {
    key: 'rice',
    name_en: 'Rice',
    name_kn: 'ಅಕ್ಕಿ',
    category: 'Grains & Pulses',
    default_unit: 'kg',
    aliases: 'rice, paddy, sona masoori, akki, ಅಕ್ಕಿ',
  },
  {
    key: 'toor_dal',
    name_en: 'Toor Dal',
    name_kn: 'ತೊಗರಿ ಬೇಳೆ',
    category: 'Grains & Pulses',
    default_unit: 'kg',
    aliases: 'toor dal, tur dal, pigeon pea, togari bele, ತೊಗರಿ ಬೇಳೆ',
  },
  {
    key: 'black_pepper',
    name_en: 'Black Pepper',
    name_kn: 'ಕಾಳುಮೆಣಸು',
    category: 'Spices & Herbs',
    default_unit: 'kg',
    aliases: 'black pepper, pepper, kalu menasu, ಕಾಳುಮೆಣಸು',
  },
  {
    key: 'cardamom',
    name_en: 'Cardamom',
    name_kn: 'ಏಲಕ್ಕಿ',
    category: 'Spices & Herbs',
    default_unit: 'kg',
    aliases: 'cardamom, green cardamom, elaichi, elakki, ಏಲಕ್ಕಿ',
  },
  {
    key: 'banana',
    name_en: 'Banana',
    name_kn: 'ಬಾಳೆಹಣ್ಣು',
    category: 'Fruits',
    default_unit: 'dozen',
    aliases: 'banana, bananas, yelakki banana, balehannu, ಬಾಳೆಹಣ್ಣು',
  },
  {
    key: 'mango',
    name_en: 'Mango',
    name_kn: 'ಮಾವಿನಹಣ್ಣು',
    category: 'Fruits',
    default_unit: 'kg',
    aliases: 'mango, mangoes, badami mango, mavinahannu, ಮಾವಿನಹಣ್ಣು',
  },
  {
    key: 'spinach',
    name_en: 'Spinach',
    name_kn: 'ಪಾಲಕ್ ಸೊಪ್ಪು',
    category: 'Leafy Greens',
    default_unit: 'bunch',
    aliases: 'spinach, fresh spinach, palak, ಪಾಲಕ್, ಪಾಲಕ್ ಸೊಪ್ಪು',
  },
  {
    key: 'coriander_leaves',
    name_en: 'Coriander Leaves',
    name_kn: 'ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪು',
    category: 'Leafy Greens',
    default_unit: 'bunch',
    aliases: 'coriander leaves, coriander, dhania, kothambari, ಕೊತ್ತಂಬರಿ, ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪು',
  },

  // Common Karnataka Vegetables
  {
    key: 'brinjal',
    name_en: 'Brinjal',
    name_kn: 'ಬದನೆಕಾಯಿ',
    category: 'Vegetables',
    default_unit: 'kg',
    aliases: 'brinjal, brinjals, eggplant, badanekayi, ಬದನೆಕಾಯಿ',
  },
  {
    key: 'cabbage',
    name_en: 'Cabbage',
    name_kn: 'ಎಲೆಕೋಸು',
    category: 'Vegetables',
    default_unit: 'kg',
    aliases: 'cabbage, cabbages, elekosu, ಎಲೆಕೋಸು',
  },
  {
    key: 'carrot',
    name_en: 'Carrot',
    name_kn: 'ಕ್ಯಾರೆಟ್',
    category: 'Vegetables',
    default_unit: 'kg',
    aliases: 'carrot, carrots, gajar, ಕ್ಯಾರೆಟ್',
  },
  {
    key: 'beans',
    name_en: 'French Beans',
    name_kn: 'ಹುರಳಿಕಾಯಿ',
    category: 'Vegetables',
    default_unit: 'kg',
    aliases: 'beans, french beans, green beans, huralikayi, ಹುರಳಿಕಾಯಿ',
  },
  {
    key: 'cauliflower',
    name_en: 'Cauliflower',
    name_kn: 'ಹೂಕೋಸು',
    category: 'Vegetables',
    default_unit: 'kg',
    aliases: 'cauliflower, gobi, hookosu, ಹೂಕೋಸು',
  },
  {
    key: 'okra',
    name_en: 'Ladies Finger (Okra)',
    name_kn: 'ಬೆಂಡೆಕಾಯಿ',
    category: 'Vegetables',
    default_unit: 'kg',
    aliases: 'okra, ladies finger, bhindi, bendekayi, ಬೆಂಡೆಕಾಯಿ',
  },
  {
    key: 'cucumber',
    name_en: 'Cucumber',
    name_kn: 'ಸೌತೆಕಾಯಿ',
    category: 'Vegetables',
    default_unit: 'kg',
    aliases: 'cucumber, cucumbers, soutekayi, ಸೌತೆಕಾಯಿ',
  },
  {
    key: 'ridge_gourd',
    name_en: 'Ridge Gourd',
    name_kn: 'ಹೀರೆಕಾಯಿ',
    category: 'Vegetables',
    default_unit: 'kg',
    aliases: 'ridge gourd, heerekayi, ಹೀರೆಕಾಯಿ',
  },
  {
    key: 'bottle_gourd',
    name_en: 'Bottle Gourd',
    name_kn: 'ಸೋರೆಕಾಯಿ',
    category: 'Vegetables',
    default_unit: 'kg',
    aliases: 'bottle gourd, lauki, sorekayi, ಸೋರೆಕಾಯಿ',
  },
  {
    key: 'drumstick',
    name_en: 'Drumstick',
    name_kn: 'ನುಗ್ಗೆಕಾಯಿ',
    category: 'Vegetables',
    default_unit: 'kg',
    aliases: 'drumstick, drumsticks, moringa, nuggekayi, ನುಗ್ಗೆಕಾಯಿ',
  },
  {
    key: 'beetroot',
    name_en: 'Beetroot',
    name_kn: 'ಬೀಟ್‌ರೂಟ್',
    category: 'Vegetables',
    default_unit: 'kg',
    aliases: 'beetroot, beet, ಬೀಟ್‌ರೂಟ್',
  },
  {
    key: 'radish',
    name_en: 'Radish',
    name_kn: 'ಮೂಲಂಗಿ',
    category: 'Vegetables',
    default_unit: 'kg',
    aliases: 'radish, mooli, mulangi, ಮೂಲಂಗಿ',
  },

  // Grains & Pulses
  {
    key: 'ragi',
    name_en: 'Ragi (Finger Millet)',
    name_kn: 'ರಾಗಿ',
    category: 'Grains & Pulses',
    default_unit: 'kg',
    aliases: 'ragi, finger millet, ರಾಗಿ',
  },
  {
    key: 'jowar',
    name_en: 'Jowar (Sorghum)',
    name_kn: 'ಜೋಳ',
    category: 'Grains & Pulses',
    default_unit: 'kg',
    aliases: 'jowar, sorghum, jola, ಜೋಳ',
  },
  {
    key: 'maize',
    name_en: 'Maize (Corn)',
    name_kn: 'ಮೆಕ್ಕೆಜೋಳ',
    category: 'Grains & Pulses',
    default_unit: 'kg',
    aliases: 'maize, corn, sweet corn, mekkejola, ಮೆಕ್ಕೆಜೋಳ',
  },
  {
    key: 'groundnut',
    name_en: 'Groundnut',
    name_kn: 'ಕಡಲೆಕಾಯಿ',
    category: 'Grains & Pulses',
    default_unit: 'kg',
    aliases: 'groundnut, groundnuts, peanut, peanuts, kadalekayi, ಕಡಲೆಕಾಯಿ',
  },
  {
    key: 'moong_dal',
    name_en: 'Moong Dal',
    name_kn: 'ಹೆಸರು ಬೇಳೆ',
    category: 'Grains & Pulses',
    default_unit: 'kg',
    aliases: 'moong dal, green gram, hesaru bele, ಹೆಸರು ಬೇಳೆ',
  },
  {
    key: 'bengal_gram',
    name_en: 'Bengal Gram (Chana)',
    name_kn: 'ಕಡಲೆ ಬೇಳೆ',
    category: 'Grains & Pulses',
    default_unit: 'kg',
    aliases: 'chana, bengal gram, kadale bele, ಕಡಲೆ ಬೇಳೆ',
  },

  // Coffee & Plantation
  {
    key: 'arecanut',
    name_en: 'Arecanut',
    name_kn: 'ಅಡಿಕೆ',
    category: 'Coffee & Plantation',
    default_unit: 'kg',
    aliases: 'arecanut, areca nut, betel nut, supari, adike, ಅಡಿಕೆ',
  },
  {
    key: 'coconut',
    name_en: 'Coconut',
    name_kn: 'ತೆಂಗಿನಕಾಯಿ',
    category: 'Coffee & Plantation',
    default_unit: 'dozen',
    aliases: 'coconut, coconuts, tenginakayi, ತೆಂಗಿನಕಾಯಿ',
  },
  {
    key: 'sugarcane',
    name_en: 'Sugarcane',
    name_kn: 'ಕಬ್ಬು',
    category: 'Coffee & Plantation',
    default_unit: 'quintal',
    aliases: 'sugarcane, sugar cane, kabbu, ಕಬ್ಬು',
  },

  // Spices & Herbs
  {
    key: 'ginger',
    name_en: 'Ginger',
    name_kn: 'ಶುಂಠಿ',
    category: 'Spices & Herbs',
    default_unit: 'kg',
    aliases: 'ginger, fresh ginger, shunti, ಶುಂಠಿ',
  },
  {
    key: 'turmeric',
    name_en: 'Turmeric',
    name_kn: 'ಅರಿಶಿನ',
    category: 'Spices & Herbs',
    default_unit: 'kg',
    aliases: 'turmeric, haldi, arishina, ಅರಿಶಿನ',
  },
  {
    key: 'chilli',
    name_en: 'Green Chilli',
    name_kn: 'ಹಸಿ ಮೆಣಸಿನಕಾಯಿ',
    category: 'Spices & Herbs',
    default_unit: 'kg',
    aliases: 'chilli, green chilli, chillies, menasinakayi, ಹಸಿ ಮೆಣಸಿನಕಾಯಿ, ಮೆಣಸಿನಕಾಯಿ',
  },
  {
    key: 'garlic',
    name_en: 'Garlic',
    name_kn: 'ಬೆಳ್ಳುಳ್ಳಿ',
    category: 'Spices & Herbs',
    default_unit: 'kg',
    aliases: 'garlic, bellulli, ಬೆಳ್ಳುಳ್ಳಿ',
  },
  {
    key: 'dry_red_chilli',
    name_en: 'Dry Red Chilli',
    name_kn: 'ಒಣ ಮೆಣಸಿನಕಾಯಿ',
    category: 'Spices & Herbs',
    default_unit: 'kg',
    aliases: 'red chilli, dry red chilli, byadagi chilli, ona menasinakayi, ಒಣ ಮೆಣಸಿನಕಾಯಿ',
  },

  // Fruits
  {
    key: 'grapes',
    name_en: 'Grapes',
    name_kn: 'ದ್ರಾಕ್ಷಿ',
    category: 'Fruits',
    default_unit: 'kg',
    aliases: 'grapes, grape, drakshi, ದ್ರಾಕ್ಷಿ',
  },
  {
    key: 'papaya',
    name_en: 'Papaya',
    name_kn: 'ಪಪ್ಪಾಯಿ',
    category: 'Fruits',
    default_unit: 'kg',
    aliases: 'papaya, papayas, pappayi, ಪಪ್ಪಾಯಿ',
  },
  {
    key: 'pomegranate',
    name_en: 'Pomegranate',
    name_kn: 'ದಾಳಿಂಬೆ',
    category: 'Fruits',
    default_unit: 'kg',
    aliases: 'pomegranate, dalimbe, ದಾಳಿಂಬೆ',
  },
  {
    key: 'guava',
    name_en: 'Guava',
    name_kn: 'ಸೀಬೆಹಣ್ಣು',
    category: 'Fruits',
    default_unit: 'kg',
    aliases: 'guava, seebehannu, ಸೀಬೆಹಣ್ಣು',
  },
  {
    key: 'watermelon',
    name_en: 'Watermelon',
    name_kn: 'ಕಲ್ಲಂಗಡಿ',
    category: 'Fruits',
    default_unit: 'kg',
    aliases: 'watermelon, kallangadi, ಕಲ್ಲಂಗಡಿ',
  },

  // Leafy Greens
  {
    key: 'methi',
    name_en: 'Methi (Fenugreek Leaves)',
    name_kn: 'ಮೆಂತ್ಯ ಸೊಪ್ಪು',
    category: 'Leafy Greens',
    default_unit: 'bunch',
    aliases: 'methi, fenugreek leaves, menthya soppu, ಮೆಂತ್ಯ, ಮೆಂತ್ಯ ಸೊಪ್ಪು',
  },
  {
    key: 'curry_leaves',
    name_en: 'Curry Leaves',
    name_kn: 'ಕರಿಬೇವು',
    category: 'Leafy Greens',
    default_unit: 'bunch',
    aliases: 'curry leaves, karibevu, ಕರಿಬೇವು',
  },
  {
    key: 'mint_leaves',
    name_en: 'Mint Leaves',
    name_kn: 'ಪುದೀನಾ',
    category: 'Leafy Greens',
    default_unit: 'bunch',
    aliases: 'mint, mint leaves, pudina, ಪುದೀನಾ',
  },
  {
    key: 'amaranthus',
    name_en: 'Dantu Soppu (Amaranthus)',
    name_kn: 'ದಂಟು ಸೊಪ್ಪು',
    category: 'Leafy Greens',
    default_unit: 'bunch',
    aliases: 'amaranthus, dantu soppu, dantina soppu, ದಂಟು ಸೊಪ್ಪು',
  },
];

const MARKETS = [
  // 5 existing market names (spelled identically to seed.js)
  {
    name_en: 'Chikmagalur Main Market',
    name_kn: 'ಚಿಕ್ಕಮಗಳೂರು ಮುಖ್ಯ ಮಾರುಕಟ್ಟೆ',
    district: 'Chikkamagaluru',
  },
  {
    name_en: 'Hassan Farmers Mandi',
    name_kn: 'ಹಾಸನ ರೈತ ಮಂಡಿ',
    district: 'Hassan',
  },
  {
    name_en: 'Mysuru Devaraja Market',
    name_kn: 'ಮೈಸೂರು ದೇವರಾಜ ಮಾರುಕಟ್ಟೆ',
    district: 'Mysuru',
  },
  {
    name_en: 'Kodagu Madikeri Market',
    name_kn: 'ಕೊಡಗು ಮಡಿಕೇರಿ ಮಾರುಕಟ್ಟೆ',
    district: 'Kodagu',
  },
  {
    name_en: 'Mandya Rythu Bazaar',
    name_kn: 'ಮಂಡ್ಯ ರೈತ ಬಜಾರ್',
    district: 'Mandya',
  },

  // Additional Karnataka markets
  {
    name_en: 'Bengaluru KR Market',
    name_kn: 'ಬೆಂಗಳೂರು ಕೆ.ಆರ್. ಮಾರುಕಟ್ಟೆ',
    district: 'Bengaluru Urban',
  },
  {
    name_en: 'Bengaluru Yeshwanthpur APMC',
    name_kn: 'ಬೆಂಗಳೂರು ಯಶವಂತಪುರ ಎಪಿಎಂಸಿ',
    district: 'Bengaluru Urban',
  },
  {
    name_en: 'Kolar Tomato Market',
    name_kn: 'ಕೋಲಾರ ಟೊಮೇಟೊ ಮಾರುಕಟ್ಟೆ',
    district: 'Kolar',
  },
  {
    name_en: 'Chikkaballapur Farmers Market',
    name_kn: 'ಚಿಕ್ಕಬಳ್ಳಾಪುರ ರೈತ ಮಾರುಕಟ್ಟೆ',
    district: 'Chikkaballapur',
  },
  {
    name_en: 'Tumakuru APMC Market',
    name_kn: 'ತುಮಕೂರು ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ',
    district: 'Tumakuru',
  },
  {
    name_en: 'Shivamogga APMC Market',
    name_kn: 'ಶಿವಮೊಗ್ಗ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ',
    district: 'Shivamogga',
  },
  {
    name_en: 'Davanagere APMC Market',
    name_kn: 'ದಾವಣಗೆರೆ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ',
    district: 'Davanagere',
  },
  {
    name_en: 'Hubballi APMC Market',
    name_kn: 'ಹುಬ್ಬಳ್ಳಿ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ',
    district: 'Dharwad',
  },
  {
    name_en: 'Belagavi APMC Market',
    name_kn: 'ಬೆಳಗಾವಿ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ',
    district: 'Belagavi',
  },
  {
    name_en: 'Mangaluru Central Market',
    name_kn: 'ಮಂಗಳೂರು ಕೇಂದ್ರ ಮಾರುಕಟ್ಟೆ',
    district: 'Dakshina Kannada',
  },
  {
    name_en: 'Udupi Farmers Market',
    name_kn: 'ಉಡುಪಿ ರೈತ ಮಾರುಕಟ್ಟೆ',
    district: 'Udupi',
  },
  {
    name_en: 'Ballari APMC Market',
    name_kn: 'ಬಳ್ಳಾರಿ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ',
    district: 'Ballari',
  },
  {
    name_en: 'Kalaburagi APMC Market',
    name_kn: 'ಕಲಬುರಗಿ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ',
    district: 'Kalaburagi',
  },
];

function normaliseLookupText(value) {
  return String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function seedReferenceData(db) {
  const upsertCrop = db.prepare(`
    INSERT INTO crop_catalog (key, name_en, name_kn, category, default_unit, aliases)
    VALUES (@key, @name_en, @name_kn, @category, @default_unit, @aliases)
    ON CONFLICT(key) DO UPDATE SET
      name_en = excluded.name_en,
      name_kn = excluded.name_kn,
      category = excluded.category,
      default_unit = excluded.default_unit,
      aliases = excluded.aliases
  `);

  const upsertMarket = db.prepare(`
    INSERT INTO markets (name_en, name_kn, district)
    VALUES (@name_en, @name_kn, @district)
    ON CONFLICT(name_en) DO UPDATE SET
      name_kn = excluded.name_kn,
      district = excluded.district
  `);

  const tx = db.transaction(() => {
    for (const crop of CROP_CATALOG) {
      upsertCrop.run(crop);
    }
    for (const market of MARKETS) {
      upsertMarket.run(market);
    }
  });

  tx();
}

function buildCatalogAliasLookup(db) {
  const rows = db
    .prepare('SELECT key, name_en, name_kn, category, default_unit, aliases FROM crop_catalog')
    .all();

  const aliasToCrop = new Map();
  for (const row of rows) {
    const terms = [
      row.key,
      row.key.replace(/_/g, ' '),
      row.name_en,
      row.name_kn,
      ...String(row.aliases || '').split(','),
    ];

    for (const term of terms) {
      const normalized = normaliseLookupText(term);
      if (normalized && !aliasToCrop.has(normalized)) {
        aliasToCrop.set(normalized, row);
      }
    }
  }
  return aliasToCrop;
}

function matchCatalogCropByText(db, text) {
  const normalized = normaliseLookupText(text);
  if (!normalized) return null;
  const lookup = buildCatalogAliasLookup(db);
  return lookup.get(normalized) || null;
}

module.exports = {
  CROP_CATALOG,
  MARKETS,
  seedReferenceData,
  buildCatalogAliasLookup,
  matchCatalogCropByText,
};
