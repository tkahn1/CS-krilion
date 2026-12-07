import {readFile, writeFile} from 'node:fs/promises';

const questions = JSON.parse(await readFile(new URL('../questions.json', import.meta.url), 'utf8'));
const anchors = Object.fromEntries(questions.map(({q, hint, t}) => {
  const tiers = t.map(tier => {
    const entries = Array.isArray(tier) ? tier : tier.split(';');
    const names = entries.map(entry => entry.split('|', 1)[0].trim());
    return [...new Set(names.filter(name => name && name.length <= 100))].slice(0, 2);
  });
  return [q, {hint, tiers}];
}));

await writeFile(new URL('./rarity-anchors.json', import.meta.url), JSON.stringify(anchors));
