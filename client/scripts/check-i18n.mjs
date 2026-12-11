import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientRoot = path.resolve(__dirname, '..');
const languageContextPath = path.join(clientRoot, 'src', 'context', 'LanguageContext.jsx');
const esbuildUrl = pathToFileURL(
  path.join(clientRoot, 'node_modules', 'esbuild', 'lib', 'main.js')
).href;

const esbuild = await import(esbuildUrl);

const result = await esbuild.build({
  entryPoints: [languageContextPath],
  bundle: true,
  write: false,
  format: 'esm',
  jsx: 'automatic',
  plugins: [
    {
      name: 'stub-i18n-deps',
      setup(build) {
        build.onResolve({ filter: /^react$/ }, () => ({
          path: 'react',
          namespace: 'stub',
        }));
        build.onResolve({ filter: /^\.\.\/utils\/dates$/ }, () => ({
          path: 'dates',
          namespace: 'stub',
        }));
        build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
          contents: `
            export function createContext() { return null; }
            export function useContext() { return null; }
            export function useEffect() {}
            export function useState(init) { return [typeof init === 'function' ? init() : init, () => {}]; }
            export function formatDate(d) { return String(d || ''); }
          `,
          loader: 'js',
        }));
      },
    },
  ],
});

const code = result.outputFiles[0].text;
const dataUrl = `data:text/javascript;base64,${Buffer.from(code, 'utf8').toString('base64')}`;
const mod = await import(dataUrl);
const translations = mod.TRANSLATIONS;

if (!translations || typeof translations.en !== 'object' || typeof translations.kn !== 'object') {
  console.error('check-i18n: TRANSLATIONS.en and TRANSLATIONS.kn must both be objects.');
  process.exit(1);
}

const enKeys = Object.keys(translations.en);
const knKeys = Object.keys(translations.kn);
const enSet = new Set(enKeys);
const knSet = new Set(knKeys);

const missingInKn = enKeys.filter((k) => !knSet.has(k));
const missingInEn = knKeys.filter((k) => !enSet.has(k));

const emptyValues = [];
const placeholderMismatches = [];

const extractPlaceholders = (str) => {
  const matches = String(str).match(/\{[a-zA-Z0-9_]+\}/g) || [];
  return [...new Set(matches)].sort();
};

for (const key of enKeys) {
  if (typeof translations.en[key] !== 'string' || translations.en[key].trim() === '') {
    emptyValues.push(`en.${key}`);
  }
  if (knSet.has(key)) {
    if (typeof translations.kn[key] !== 'string' || translations.kn[key].trim() === '') {
      emptyValues.push(`kn.${key}`);
    } else {
      const enVars = extractPlaceholders(translations.en[key]);
      const knVars = extractPlaceholders(translations.kn[key]);
      if (enVars.join(',') !== knVars.join(',')) {
        placeholderMismatches.push(
          `${key}: en has [${enVars.join(', ')}], kn has [${knVars.join(', ')}]`
        );
      }
    }
  }
}

for (const key of knKeys) {
  if (!enSet.has(key)) {
    if (typeof translations.kn[key] !== 'string' || translations.kn[key].trim() === '') {
      emptyValues.push(`kn.${key}`);
    }
  }
}

if (
  missingInKn.length > 0 ||
  missingInEn.length > 0 ||
  emptyValues.length > 0 ||
  placeholderMismatches.length > 0
) {
  if (missingInKn.length > 0) {
    console.error(`check-i18n: Keys in en missing from kn (${missingInKn.length}):`, missingInKn);
  }
  if (missingInEn.length > 0) {
    console.error(`check-i18n: Keys in kn missing from en (${missingInEn.length}):`, missingInEn);
  }
  if (emptyValues.length > 0) {
    console.error(`check-i18n: Empty or non-string translation values:`, emptyValues);
  }
  if (placeholderMismatches.length > 0) {
    console.error(`check-i18n: Placeholder mismatches:`, placeholderMismatches);
  }
  process.exit(1);
}

console.log(`check-i18n: OK (${enKeys.length} keys verified in en and kn).`);
