// Build a trivia category from the checked-in arXiv and conference title snapshots.
const fs = require('node:fs');
const path = require('node:path');

const titles = new Map();
const add = (title, rarity) => {
  const name = title.normalize('NFC').replaceAll('|', '∣').trim();
  if (name.length < 4 || !/\p{L}/u.test(name)) return;
  const key = name.toLowerCase();
  const previous = titles.get(key);
  if (!previous || previous[1] > rarity) titles.set(key, [name, rarity]);
};

for (const file of fs.readdirSync(__dirname).filter(name => /^arxiv_cs\.(CC|CG|DS)\.txt$/.test(name))) {
  for (const title of fs.readFileSync(path.join(__dirname, file), 'utf8').split('\n')) add(title, 5);
}
for (const line of fs.readFileSync(path.join(__dirname, 'openalex_titles.txt'), 'utf8').split('\n')) {
  const [venue, title] = line.split('\t', 2);
  if (title && ['STOC', 'FOCS', 'SODA', 'CCC', 'ITCS', 'COLT'].includes(venue)) add(title, 4);
}
for (const title of [
  'The complexity of theorem-proving procedures',
  'Reducibility among combinatorial problems',
  'Computers and intractability: A guide to the theory of NP-completeness',
  'A fast quantum mechanical algorithm for database search',
  'Lower bounds by probabilistic arguments',
  'Time bounds for selection',
  'A linear-time algorithm for testing the truth of certain quantified boolean formulas',
]) {
  // Only override rarity for titles already present in a catalog.
  if (titles.has(title.toLowerCase())) add(title, 1);
}

const prompt = {
  q: 'Name a research paper on algorithms or computational complexity',
  hint: 'Title of a paper in algorithms, computational geometry, or complexity theory.',
  a: [...titles.values()],
};
fs.writeFileSync(path.join(__dirname, '../db/new/out_28.json'), JSON.stringify([prompt]) + '\n');
console.log(prompt.a.length);
