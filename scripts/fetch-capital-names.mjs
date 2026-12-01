// Builds src/data/capital-names.json: each country's capital in Traditional
// Chinese and Japanese, keyed by ISO alpha-2 code. countries-list only has
// English capital names. Source: Wikidata (CC0). Run: node scripts/fetch-capital-names.mjs
import { writeFile } from 'node:fs/promises';
import { countries } from 'countries-list';

const QUERY = `
SELECT ?iso ?capEn ?capZhTw ?capZhHant ?capZh ?capJa WHERE {
  ?country wdt:P297 ?iso; wdt:P36 ?cap.
  OPTIONAL { ?cap rdfs:label ?capEn FILTER(LANG(?capEn) = "en") }
  OPTIONAL { ?cap rdfs:label ?capZhTw FILTER(LANG(?capZhTw) = "zh-tw") }
  OPTIONAL { ?cap rdfs:label ?capZhHant FILTER(LANG(?capZhHant) = "zh-hant") }
  OPTIONAL { ?cap rdfs:label ?capZh FILTER(LANG(?capZh) = "zh") }
  OPTIONAL { ?cap rdfs:label ?capJa FILTER(LANG(?capJa) = "ja") }
}`;

const res = await fetch(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(QUERY)}`, {
  headers: { 'User-Agent': 'bon-voyage-capital-names/1.0 (build script)', Accept: 'application/sparql-results+json' },
});
if (!res.ok) throw new Error(`Wikidata ${res.status}`);
const rows = (await res.json()).results.bindings;

const norm = (s = '') => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const byIso = new Map();
for (const r of rows) {
  const iso = r.iso.value;
  if (!byIso.has(iso)) byIso.set(iso, []);
  byIso.get(iso).push({
    en: r.capEn?.value,
    zh: r.capZhTw?.value ?? r.capZhHant?.value ?? r.capZh?.value,
    ja: r.capJa?.value,
  });
}

const out = {};
for (const [code, data] of Object.entries(countries)) {
  const capital = Array.isArray(data.capital) ? data.capital[0] : data.capital;
  const options = byIso.get(code);
  if (!capital || !options) continue;
  // Several capitals (e.g. South Africa): prefer the one countries-list names.
  const pick = options.find((o) => norm(o.en) === norm(capital))
    ?? options.find((o) => norm(o.en).includes(norm(capital)) || norm(capital).includes(norm(o.en)))
    ?? (options.length === 1 ? options[0] : undefined);
  if (!pick) continue;
  out[code] = { zh: pick.zh, ja: pick.ja };
}
const sorted = Object.fromEntries(Object.entries(out).sort());
await writeFile(new URL('../src/data/capital-names.json', import.meta.url), `${JSON.stringify(sorted, null, 1)}\n`);
console.log(`${Object.keys(sorted).length} capitals written`);
