const fs = require('node:fs');
const path = require('node:path');

function loadAliases(dir) {
  const byPrompt = new Map();
  for (const file of fs.readdirSync(dir).filter(file => file.endsWith('.json')).sort()) {
    const rows = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    for (const {q, name, aliases} of rows) {
      if (!byPrompt.has(q)) byPrompt.set(q, []);
      byPrompt.get(q).push({name, aliases});
    }
  }
  return byPrompt;
}

function deriveAliases(prompt, name) {
  const aliases = [];
  if (prompt.person) {
    // Omit middle initials in names such as "Donald E. Knuth".
    const withoutInitials = name.replace(/(?<=\S) (?:\p{Lu}\.\s+)+(?=\p{L})/gu, ' ');
    if (withoutInitials !== name) aliases.push(withoutInitials);
  } else {
    // Recognize an abbreviation actually printed alongside its expansion.
    const abbreviation = name.match(/^([^()]+)\s+\(([A-Z][A-Z0-9-]{1,11})\)$/);
    if (abbreviation) {
      const [, expansion, short] = abbreviation;
      const initials = expansion.match(/\b[A-Za-z]/g)?.join('').toUpperCase();
      if (initials === short) aliases.push(expansion.trim(), short);
    }
    if (/^Name a (famous computer science|research) paper\b/i.test(prompt.q)) {
      const [title, subtitle] = name.split(/:\s+/, 2);
      if (subtitle && title.length >= 24 && title.trim().split(/\s+/).length >= 4) aliases.push(title);
    }
  }
  return aliases;
}

function applyAliases(prompt, entries, owner, key, words, proposals, stats) {
  const byName = new Map(entries.map(entry => [entry.parts[0], entry]));
  const occupied = new Set(owner.keys());
  if (prompt.person) {
    for (const entry of entries) {
      const surname = words(entry.parts[0]).at(-1);
      if (surname) occupied.add(surname);
    }
  }

  const candidates = new Map();
  function propose(entry, value) {
    if (typeof value !== 'string' || value.includes('|')) return;
    const alias = value.trim();
    const k = key(alias);
    if (!k || occupied.has(k)) return;
    const previous = candidates.get(k);
    if (!previous) candidates.set(k, {alias, entry});
    else if (previous.entry !== entry) previous.entry = null;
  }

  for (const entry of entries)
    for (const alias of deriveAliases(prompt, entry.parts[0])) propose(entry, alias);
  for (const {name, aliases} of proposals) {
    const entry = byName.get(name);
    if (!entry) {
      stats.unmatched++;
      continue;
    }
    for (const alias of aliases) propose(entry, alias);
  }
  const changed = new Set();
  for (const {alias, entry} of candidates.values()) {
    if (!entry) {
      stats.ambiguous++;
      continue;
    }
    entry.parts.push(alias);
    changed.add(entry);
    stats.added++;
  }
  stats.changed += changed.size;
}

module.exports = {loadAliases, applyAliases};
