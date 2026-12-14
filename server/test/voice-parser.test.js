const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const { CROP_CATALOG } = require('../src/db/referenceData');

async function loadParser() {
  const parserUrl = pathToFileURL(
    path.join(__dirname, '..', '..', 'client', 'src', 'utils', 'voiceCropParser.js')
  ).href;
  const mod = await import(parserUrl);
  return mod.parseVoiceCropInput;
}

test('parseVoiceCropInput parses pure English phrases accurately', async () => {
  const parseVoiceCropInput = await loadParser();

  const tomato = parseVoiceCropInput('Tomato 40 rupees 50 kg', CROP_CATALOG);
  assert.equal(tomato.crop?.key, 'tomato');
  assert.equal(tomato.price, 40);
  assert.equal(tomato.quantity, 50);
  assert.equal(tomato.unit, 'kg');
  assert.deepEqual(tomato.missingFields, []);

  const potatoReversed = parseVoiceCropInput('50 kg potato 30 rupees', CROP_CATALOG);
  assert.equal(potatoReversed.crop?.key, 'potato');
  assert.equal(potatoReversed.price, 30);
  assert.equal(potatoReversed.quantity, 50);
  assert.equal(potatoReversed.unit, 'kg');
  assert.deepEqual(potatoReversed.missingFields, []);

  const rupeeSymbol = parseVoiceCropInput('₹420 coffee beans 85 kg', CROP_CATALOG);
  assert.equal(rupeeSymbol.crop?.key, 'coffee');
  assert.equal(rupeeSymbol.price, 420);
  assert.equal(rupeeSymbol.quantity, 85);
  assert.equal(rupeeSymbol.unit, 'kg');

  const spokenWords = parseVoiceCropInput('Tomato forty five rupees fifty k.g.', CROP_CATALOG);
  assert.equal(spokenWords.crop?.key, 'tomato');
  assert.equal(spokenWords.price, 45);
  assert.equal(spokenWords.quantity, 50);
  assert.equal(spokenWords.unit, 'kg');

  const slashDash = parseVoiceCropInput('Onion 35/- per kg 100kg', CROP_CATALOG);
  assert.equal(slashDash.crop?.key, 'onion');
  assert.equal(slashDash.price, 35);
  assert.equal(slashDash.quantity, 100);
  assert.equal(slashDash.unit, 'kg');
});

test('parseVoiceCropInput parses pure Kannada phrases and STT variants', async () => {
  const parseVoiceCropInput = await loadParser();

  const knExact = parseVoiceCropInput('ಟೊಮೇಟೊ 40 ರೂಪಾಯಿ 50 ಕೆಜಿ', CROP_CATALOG);
  assert.equal(knExact.crop?.key, 'tomato');
  assert.equal(knExact.price, 40);
  assert.equal(knExact.quantity, 50);
  assert.equal(knExact.unit, 'kg');
  assert.deepEqual(knExact.missingFields, []);

  // Common Kannada STT spelling variant ("ಟೊಮ್ಯಾಟೊ" vs catalog "ಟೊಮೇಟೊ")
  const knVariant = parseVoiceCropInput('ಟೊಮ್ಯಾಟೊ 40 ರೂಪಾಯಿ 50 ಕೆಜಿ', CROP_CATALOG);
  assert.equal(knVariant.crop?.key, 'tomato');
  assert.equal(knVariant.price, 40);
  assert.equal(knVariant.quantity, 50);
  assert.equal(knVariant.unit, 'kg');

  // Kannada numerals & spaced compound crop name
  const knNumerals = parseVoiceCropInput('ಬಾಳೆ ಹಣ್ಣು ೫೫ ರೂಪಾಯಿ ೧೨ ಡಜನ್', CROP_CATALOG);
  assert.equal(knNumerals.crop?.key, 'banana');
  assert.equal(knNumerals.price, 55);
  assert.equal(knNumerals.quantity, 12);
  assert.equal(knNumerals.unit, 'dozen');
  assert.deepEqual(knNumerals.missingFields, []);

  // Spoken Kannada number words, ZWNJ, inflected suffixes, and "ಒಂದು ಕೆಜಿಗೆ" (per kg)
  const knSpokenWords = parseVoiceCropInput('ಟೊಮ್ಯಾಟೊ ನಲವತ್ತು ರೂಪಾಯಿ ಐವತ್ತು ಕೆಜಿ', CROP_CATALOG);
  assert.equal(knSpokenWords.crop?.key, 'tomato');
  assert.equal(knSpokenWords.price, 40);
  assert.equal(knSpokenWords.quantity, 50);
  assert.equal(knSpokenWords.unit, 'kg');

  const knPerOneKg = parseVoiceCropInput('ಟೊಮ್ಯಾಟೊಗೆ ಒಂದು ಕೆಜಿಗೆ ನಲವತ್ತೈದು ರೂಪಾಯಿ ಅರವತ್ತು ಕೆಜಿ', CROP_CATALOG);
  assert.equal(knPerOneKg.crop?.key, 'tomato');
  assert.equal(knPerOneKg.price, 45);
  assert.equal(knPerOneKg.quantity, 60);
  assert.equal(knPerOneKg.unit, 'kg');

  const knInflectedZwnj = parseVoiceCropInput('ಬಾಳೆಹಣ್ಣಿಗೆ ಡಜನ್\u200Cಗೆ ಐವತ್ತೈದು ರೂಪಾಯಿ ಎಪ್ಪತ್ತು ಡಜನ್', CROP_CATALOG);
  assert.equal(knInflectedZwnj.crop?.key, 'banana');
  assert.equal(knInflectedZwnj.price, 55);
  assert.equal(knInflectedZwnj.quantity, 70);
  assert.equal(knInflectedZwnj.unit, 'dozen');

  const knRegional = parseVoiceCropInput('ಉಳ್ಳಾಗಡ್ಡಿ ಇಪ್ಪತ್ತೈದು ರೂಪಾಯಿ ನೂರು ಕೆಜಿ', CROP_CATALOG);
  assert.equal(knRegional.crop?.key, 'onion');
  assert.equal(knRegional.price, 25);
  assert.equal(knRegional.quantity, 100);
  assert.equal(knRegional.unit, 'kg');

  const knBeetZwnj = parseVoiceCropInput('ಬೀಟ್\u200Cರೂಟ್ 35 ರೂಪಾಯಿ 40 ಕೆಜಿ', CROP_CATALOG);
  assert.equal(knBeetZwnj.crop?.key, 'beetroot');
  assert.equal(knBeetZwnj.price, 35);
  assert.equal(knBeetZwnj.quantity, 40);
  assert.equal(knBeetZwnj.unit, 'kg');
});

test('parseVoiceCropInput parses code-switched Kannada + English phrases', async () => {
  const parseVoiceCropInput = await loadParser();

  const mixed1 = parseVoiceCropInput('ಟೊಮ್ಯಾಟೊ 40 rupees 50 kg', CROP_CATALOG);
  assert.equal(mixed1.crop?.key, 'tomato');
  assert.equal(mixed1.price, 40);
  assert.equal(mixed1.quantity, 50);
  assert.equal(mixed1.unit, 'kg');
  assert.deepEqual(mixed1.missingFields, []);

  const mixed2 = parseVoiceCropInput('ಈರುಳ್ಳಿ 44 rs 200 kg', CROP_CATALOG);
  assert.equal(mixed2.crop?.key, 'onion');
  assert.equal(mixed2.price, 44);
  assert.equal(mixed2.quantity, 200);
  assert.equal(mixed2.unit, 'kg');
});

test('parseVoiceCropInput supports all 5 units (kg, quintal, dozen, bunch, litre)', async () => {
  const parseVoiceCropInput = await loadParser();

  const kgCase = parseVoiceCropInput('Rice 62 rs 350 kg', CROP_CATALOG);
  assert.equal(kgCase.unit, 'kg');
  assert.equal(kgCase.price, 62);
  assert.equal(kgCase.quantity, 350);

  const quintalCase = parseVoiceCropInput('Sugarcane 3100 rupees per quintal 10 quintals', CROP_CATALOG);
  assert.equal(quintalCase.crop?.key, 'sugarcane');
  assert.equal(quintalCase.unit, 'quintal');
  assert.equal(quintalCase.price, 3100);
  assert.equal(quintalCase.quantity, 10);

  const dozenCase = parseVoiceCropInput('Banana 55 per dozen 70 dozen', CROP_CATALOG);
  assert.equal(dozenCase.crop?.key, 'banana');
  assert.equal(dozenCase.unit, 'dozen');
  assert.equal(dozenCase.price, 55);
  assert.equal(dozenCase.quantity, 70);

  const bunchCase = parseVoiceCropInput('ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪು 20 ರೂಪಾಯಿ 45 ಕಟ್ಟು', CROP_CATALOG);
  assert.equal(bunchCase.crop?.key, 'coriander_leaves');
  assert.equal(bunchCase.unit, 'bunch');
  assert.equal(bunchCase.price, 20);
  assert.equal(bunchCase.quantity, 45);

  const litreCase = parseVoiceCropInput('Coconut 180 rupees 15 litres', CROP_CATALOG);
  assert.equal(litreCase.crop?.key, 'coconut');
  assert.equal(litreCase.unit, 'litre');
  assert.equal(litreCase.price, 180);
  assert.equal(litreCase.quantity, 15);
});

test('parseVoiceCropInput handles missing price, missing quantity, and unrecognized crops without inventing numbers', async () => {
  const parseVoiceCropInput = await loadParser();

  const missingQty = parseVoiceCropInput('Tomato 40 rupees per kg', CROP_CATALOG);
  assert.equal(missingQty.crop?.key, 'tomato');
  assert.equal(missingQty.price, 40);
  assert.equal(missingQty.quantity, null);
  assert.equal(missingQty.unit, 'kg');
  assert.deepEqual(missingQty.missingFields, ['quantity']);

  const missingPrice = parseVoiceCropInput('Potato 50 kg', CROP_CATALOG);
  assert.equal(missingPrice.crop?.key, 'potato');
  assert.equal(missingPrice.price, null);
  assert.equal(missingPrice.quantity, 50);
  assert.equal(missingPrice.unit, 'kg');
  assert.deepEqual(missingPrice.missingFields, ['price']);

  const unknownCrop = parseVoiceCropInput('Dragonfruit 150 rupees 10 kg', CROP_CATALOG);
  assert.equal(unknownCrop.crop, null);
  assert.equal(unknownCrop.price, 150);
  assert.equal(unknownCrop.quantity, 10);
  assert.equal(unknownCrop.unit, 'kg');
  assert.deepEqual(unknownCrop.missingFields, ['crop']);

  const emptyInput = parseVoiceCropInput('', CROP_CATALOG);
  assert.equal(emptyInput.crop, null);
  assert.equal(emptyInput.price, null);
  assert.equal(emptyInput.quantity, null);
  assert.equal(emptyInput.unit, null);
  assert.deepEqual(emptyInput.missingFields, ['crop', 'price', 'quantity', 'unit']);

  // "per kg" immediately before quantity must not misclassify quantity as price
  const perBeforeQty = parseVoiceCropInput('Tomato per kg 50 kg', CROP_CATALOG);
  assert.equal(perBeforeQty.crop?.key, 'tomato');
  assert.equal(perBeforeQty.price, null);
  assert.equal(perBeforeQty.quantity, 50);
  assert.equal(perBeforeQty.unit, 'kg');
  assert.deepEqual(perBeforeQty.missingFields, ['price']);

  const pricePerThenQty = parseVoiceCropInput('Tomato 40 per kg 50 kg', CROP_CATALOG);
  assert.equal(pricePerThenQty.crop?.key, 'tomato');
  assert.equal(pricePerThenQty.price, 40);
  assert.equal(pricePerThenQty.quantity, 50);
  assert.equal(pricePerThenQty.unit, 'kg');
  assert.deepEqual(pricePerThenQty.missingFields, []);
});
