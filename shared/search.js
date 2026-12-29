// Fund search that understands the way people type names.
const ALIASES = [
  [/\bppfas\b/g, 'parag parikh'], [/\babsl\b/g, 'aditya birla sun life'], [/\bipru\b|\bicici pru\b/g, 'icici prudential'],
  [/\bmosl\b|\bmofsl\b/g, 'motilal oswal'], [/\bidfc\b/g, 'bandhan'], [/\bl ?(?:&|and) ?t\b/g, 'hsbc'], [/\breliance\b/g, 'nippon india'],
  // Older names people still remember, after AMCs renamed their schemes.
  [/\bemerging blue ?chip\b|\bemerging equities\b/g, 'large and mid cap'], [/\bemerging equity\b/g, 'mid cap'], [/(?<!nifty |bse )\btop 100\b/g, 'large cap'],
  [/\bblue ?chip\b/g, 'large cap'], [/\btax sav(?:er|ing)s?\b/g, 'elss'], [/\bbaf\b/g, 'balanced advantage'], [/\bsnp\b/g, 's and p'],
];
const JOIN = /\b(mid|small|large|flexi|multi|micro) ?cap\b/g;

export function normalise(s) {
  let t = String(s).toLowerCase().replace(/&/g, ' and ').replace(/[’']/g, '').replace(/[^a-z0-9. ]+/g, ' ');
  for (const [re, to] of ALIASES) t = t.replace(re, to);
  return t.replace(JOIN, '$1cap').replace(/\bnifty ?(\d+)/g, 'nifty $1').replace(/\s+/g, ' ').trim();
}

// True when two words differ by at most one typing slip (add, drop, change or swap a letter).
function oneSlip(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const [ra, rb] = [a.slice(i), b.slice(i)];
  return ra.slice(1) === rb.slice(1) || ra.slice(1) === rb || ra === rb.slice(1) || (ra[0] === rb[1] && ra[1] === rb[0] && ra.slice(2) === rb.slice(2));
}

export function buildIndex(funds, categoryLabel = () => '') {
  return funds.map((fund) => {
    const name = normalise(`${fund.name}`);
    const extra = normalise(`${fund.amc} ${categoryLabel(fund.cat)}`);
    return { fund, name, words: name.split(' '), all: `${name} ${extra}`.split(' ') };
  });
}

const IGNORE = new Set(['fund', 'funds', 'plan', 'scheme', 'mutual', 'regular', 'growth', 'option', 'the', 'of', 'and', 'mf', 'cap', '-']);

export function searchFunds(index, query, limit = 50) {
  const q = normalise(query);
  const typed = q.split(' ').filter(Boolean);
  const words = typed.filter((w) => !IGNORE.has(w));
  const need = words.length ? words : typed;
  if (!need.length) return [];
  if (/^\d{5,6}$/.test(q)) return index.filter((x) => x.fund.code === q).map((x) => x.fund);

  // strict: every word must match. loose: allow one typing slip per word, and one word
  // that matches nothing (often part of a scheme's old name).
  const run = (loose) => {
    const hits = [];
    const mayMiss = loose && need.length >= 3 ? 1 : 0;
    for (const row of index) {
      let score = 0;
      const missed = need.filter((w) => !(() => {
        if (row.words.includes(w)) { score += 10; return true; }
        if (row.words.some((x) => x.startsWith(w))) { score += 7; return true; }
        if (row.all.some((x) => x.startsWith(w))) { score += 3; return true; }
        if (w.length >= 4 && row.name.includes(w)) { score += 2; return true; }
        if (loose && w.length >= 4 && row.all.some((x) => x.length >= 4 && (oneSlip(w, x) || oneSlip(w, x.slice(0, w.length))))) { score += 1; return true; }
        return false;
      })()).length;
      if (missed > mayMiss) continue;
      score -= missed * 5;
      if (row.name.startsWith(need[0])) score += 4;
      if (row.name.includes(need.join(' '))) score += 6;
      if (row.name.includes(q)) score += 8;
      score -= Math.max(row.words.length - need.length, 0) * 0.4; // shorter, closer names first
      hits.push({ score, fund: row.fund });
    }
    return hits;
  };
  let hits = run(false);
  if (!hits.length) hits = run(true);
  return hits.sort((a, b) => b.score - a.score || a.fund.name.localeCompare(b.fund.name)).slice(0, limit).map((h) => h.fund);
}
