# Hardness — handoff notes

A theoretical-CS take on Krillion-style "Name a ___" rarity trivia. Original game, own look (chalkboard + complexity hierarchy), not a copy of Krillion's art or name.

## The game (index.html)

- Single static page, no backend. Loads `questions.json` with `fetch()` on start.
- 7 prompts per round, 25 s each, one answer per prompt.
- Score tiers (answer rarity, common → rare): P 10, NP 30, PSPACE 60, EXPSPACE 85, Undecidable 100.
- Unrecognised answer → 0, but the player can press **"It's a valid answer"** to claim a flat 50 ("Unlisted"). Toby is fine with the honour system; cheating is not a concern.
- Modes: **Today's set** (seeded from the local date, so everyone gets the same 7 prompts that day) and **Unlimited** (random). Each round picks 4 theory prompts + 3 general-CS prompts (`g:1` marks general).
- Results screen: score, verdict, per-prompt list, "Copy result" (emoji-free share grid ▁▂▄▆█, ✗ for miss, ? for claimed), best score in localStorage.
- Published as a private claude.ai artifact: https://claude.ai/artifact/MecECUrty8j2ByDJYBURDw (title "Hardness"). The live version still has the older inline question set; the next publish should ship `index.html` + `questions.json` together.

## Data format (questions.json)

```json
[{"q":"Name an NP-complete problem","hint":"...","g":1?,"person":true?,
  "t":[["SAT|satisfiability", "..."], [...tier2], [...], [...], [...tier5]]}]
```
- `t` = 5 tiers, tier 1 most common. Each entry `"Display name|alias|alias"`.
- `g:1` = general-CS prompt (else theory). `person:true` = surname alone also accepted.

## Answer matching (judge() in index.html)

1. Normalise: lowercase, strip accents, `#`→sharp, `+`→plus, `*`→star, `=`/`≠`→vs, π/√/ℵ/φ/ω/γ/ζ spelled out, drop possessive 's, drop filler words (the, a, problem, algorithm, theorem, lemma, conjecture, hypothesis, method, inequality, of, s), remove non-alphanumerics, join.
2. Exact key, then plural/`es` stripping, then dropping one leading/trailing extra word.
3. Typo tolerance (Levenshtein ≤1 for ≥4 chars, ≤2 for ≥8, ≤3 for ≥12) — only against keys of length ≥5, so short keys (P, NP, ls) must match exactly.
4. Containment: a known key (≥ half the input length) inside a longer phrase.
5. Else unrecognised → claim button.

## Build pipeline (build/)

- `build/db/in_*.json` — the original hand-written prompts split in 5 groups.
- `build/db/out_*.json` — Sonnet expansions of those groups (where finished). `out_a/out_b` — expansions of the extra theory prompts in `prompts_a.js` / `prompts_b.js` (if present).
- `build/db/gen/out_*.json` — Haiku bulk generations: `[{"q", "a":[["Name|alias", rarity1to5], ...]}]`.
- `node build/merge.js` → writes `questions.json`. Base lists win on tier; Haiku entries only add new answers or new aliases; alias collisions are dropped (first owner keeps the key). Prints per-prompt counts. It also writes `db/pending.json` = Haiku-only entries, which were meant to go through a cheap verification pass (Haiku votes valid/invalid + tier → `db/verify/out_*.json`, then `node merge.js --verified` drops invalid ones). Note: merge.js reads index.html's `STOP`/`norm` lines via eval, so keep those single-line.
- `build/papers/wiki.py` / `wiki2.py` — pulls link titles from Wikipedia "List of …" pages per prompt (Wikipedia rate-limits; wiki2 is slow + resumable) → `wiki_links.json`. Links are noisy; they need a filter/rarity pass before merging.
- `build/papers/fetch.py` — arXiv API titles for cs.DS, cs.CC, cs.CG, cs.DM, cs.LO, cs.FL, cs.GT, cs.CR, cs.DC, cs.IT, quant-ph. Plan: regex-prefilter titles for named things (eponyms "X–Y", "X's algorithm", acronyms, "conjecture/lemma"), then cheap model extraction → named algorithms/results routed to a prompt or a new catch-all "Name an algorithm (any)" prompt.
- Do NOT: scrape DBLP (bot challenge), get an OpenAlex key, or email anyone (Toby said no).

## Toby's preferences for this project

- Database must be massive: valid answers should essentially never be rejected. Expect niche answers from research papers.
- Lots of theory prompts, plus broad general CS (package managers, OSes, keyboard switches, peripherals, drivers, CI/CD, web frameworks, databases, languages). Maths only if it's CS-flavoured.
- Use cheap models for bulk generation/scoring; strong models only for orchestration and debugging.

## Status at handoff (2026-12-07)

- `questions.json` (merged, in hardness/): **49 prompts, 20,421 answers, ~24k aliases, 765 KB**. 3,843 answers are Haiku-only and unverified.
- **152 new prompts are specified but not generated yet**: `build/db/new/in_0.json` … `in_25.json` (70 + 82 prompts; 49 + 152 ≈ 201 total, the target is ≥200). The generation instructions for any model are in `build/db/new/INSTRUCTIONS.md`. Each output goes to `build/db/new/out_K.json` as `[{q,hint,g,person,a:[["Name|alias",rarity1-5],...]}]`. merge.js already picks up `db/new/out_*.json` automatically and turns rarity into tiers.
  - Haiku agents were running for every file when usage ran out. Their outputs land in the **scratchpad** (`/private/tmp/claude-501/s/423486538950/scratchpad/db/new/`), not here, so copy any `out_*.json` that appeared there into `build/db/new/` before regenerating.
  - Any `in_K.json` without an `out_K.json` still needs generating (with ChatGPT or any model, using INSTRUCTIONS.md).
- `build/papers/wiki_links.json`: Wikipedia list-page links for about 30 prompts (some empty from rate limiting). arXiv title files `arxiv_*.txt` are partial. Neither is merged yet.
- The published artifact still has the OLD inline-question version. The current `index.html` loads `questions.json` with fetch, so publish both files together (Claude used `publish_files` with slug `a737009f-db54-4d28-b959-616e659749c6`; any static host also works, but `fetch` needs http, not file://).
- **The new `index.html` hasn't been tested in a browser.** It has a fetch loader, the claim button, the `reveal()`/`drop()` refactor and lazy `index()`. Test a full round, the claim button, the results screen and the daily seed. The matcher was tested in Node only.

## Ideas not done

- Re-tier rarity using Wikipedia pageview counts (free API, no key), close to Krillion's "familiarity database". Krillion: server-side judging, source-aggregated answer sets, mechanical rarity plus AI/manual pass, fun-picked top tier.
- Cheap verification pass on Haiku-only answers (`db/pending.json`), then `node merge.js --verified`.
- Known data nits: in the sorting prompt, the alias "yaroslavskiy" maps to Pdqsort (it should be Dual-pivot quicksort); some Sonnet tiers were assigned by list position, not judged commonness; the Gödel Prize list includes 2026.

## Next steps

1. Wait for/collect remaining generations, run `node build/merge.js`.
2. Verify Haiku-only entries (cheap pass), re-merge with `--verified`.
3. Filter `wiki_links.json` and arXiv titles into new answers; add "Name an algorithm (any)".
4. Spot-test the matcher (normalise edge cases, short-key collisions), test the page in a browser, publish `index.html` + `questions.json` to the artifact.

## Data to fix before shipping (from agent reports)
- "Name a Knuth Prize or Nevanlinna/Abacus Medal winner" has only 11 winners and some may be wrong. Rebuild it from the official prize lists, or drop the prompt.
- Thin new prompts (under 60 answers) need a second generation pass: shortest-path, flow/matching, self-balancing trees, heaps, greedy, divide-and-conquer, version control, normal forms, page replacement, growth rates.

## Continuation in the copied workspace

Rebuild from this directory with `node build/merge.js`. The merge now resolves the HTML and output JSON relative to the script. All 26 originally requested generation batches are present. The published artifact mentioned above predates these changes.

- The additional answer catalogs include 110,623 Rust crates and 16,073 Homebrew formulae and casks from official cached registry snapshots. These historical snapshots cover specific registry states. A short list of familiar entries has curated tiers; most catalog entries use a provisional deep-cut tier.
- Run `node build/papers/catalog.js` to rebuild the research-paper prompt from the checked-in arXiv titles and conference title snapshots. The game uses exact normalized matching for catalogs over 5,000 keys. Vim uses case-sensitive token matching.
- The faculty prompt uses official CS department directories from 17 institutions and accepts surnames. Its hint lists the institutions. Coverage within those directories is partial.
- The answer bank also incorporates the NIST Dictionary of Algorithms and Data Structures, primary papers, Dagstuhl and publisher proceedings, and curated entries from the Wikipedia cache. The Knuth Prize, Nevanlinna Prize, and Abacus Medal recipient list was rebuilt from ACM SIGACT and International Mathematical Union records.
- Unlisted answers can earn 50 points with the player’s validity claim. This covers answers missing from the finite catalog. Some generated entries still need independent verification, and rarity estimates remain provisional.
- The original Krillion creator describes merging prompt-specific datasets and using corpus familiarity where available, with model assistance and manual review for other categories: https://krillion.io/faq
