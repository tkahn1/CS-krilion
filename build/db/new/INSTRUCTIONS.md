# Task: build answer lists for a CS trivia game

Players see a prompt like "Name a version control system" and type ONE answer. Rarer valid answers score more. The answer list must be big enough that a valid answer is almost never rejected.

Read your input file `in_K.json`, which holds several prompts as {q, hint, g, person}. For EACH prompt:

- List as many distinct, real, correct answers as you can. Aim for 150-300 where the field is that large. A small field (e.g. HTTP status codes, character encodings) gets everything that exists.
- Cover the obvious answers first, then the common, then the niche, academic and obscure. Generic correct answers count ("Lock" for a concurrency primitive, "Tree" for a graph class).
- Give each answer aliases: abbreviations, expansions, alternate spellings, old names, and surname-only forms for eponyms and people. Matching already ignores case, punctuation, spaces and accents and tolerates small typos, so don't list those variants.
- Give each answer a rarity from 1 to 5. 1 = what most players say first (about 10% of answers), 2 = common (15%), 3 = known to enthusiasts (25%), 4 = specialist (25%), 5 = deep cut (25%). Judge rarity by how often a CS or TCS person would actually type it.
- Accuracy matters: only real things that truly answer the prompt. No invented names, no placeholders, no "?".

Output: write `out_K.json` in the same folder:
```json
[{"q":"<exact prompt text>","hint":"<same hint>","g":1,"person":false,"a":[["Display name|alias|alias",3], ...]}]
```
Copy q, hint, g and person exactly from the input. Omit g when the input has none. Never put "|" inside a name, and don't repeat an alias within a prompt.

Build the file in chunks if needed: write plain-text lists, then convert them with a small node or python script. Validate that it parses with node. Then report only the output path and the answer count per prompt.
