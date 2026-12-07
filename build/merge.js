// Merge base prompts (Sonnet out_* or originals) with Haiku generations into questions.json.
// Usage: node merge.js [--verified]   (with --verified, applies db/verify/out_*.json verdicts)
const fs=require('fs'),D=__dirname+'/db/';
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
eval(html.match(/const STOP=.*\n/)[0].replace('const STOP','global.STOP'));
eval(html.match(/const norm=.*\n/)[0].replace('const norm','global.norm'));
eval(html.match(/const exactTokens=.*\n/)[0].replace('const exactTokens','global.exactTokens'));
const J=f=>fs.existsSync(f)?JSON.parse(fs.readFileSync(f)):null;
const toArr=p=>({...p,t:p.t.map(t=>Array.isArray(t)?t:t.split(';')).map(t=>t.map(e=>e.split('|').map(x=>x.trim()).filter(x=>x&&x!=='__').join('|')).filter(Boolean))});
let base=[];
for(let i=0;i<5;i++)base=base.concat(J(D+`out_${i}.json`)||J(D+`in_${i}.json`));
base=base.concat(J(D+'out_a.json')||require(__dirname+'/prompts_a.js'),J(D+'out_b.json')||require(__dirname+'/prompts_b.js'));
// brand-new prompts generated wholesale (db/new/out_*.json): turn rarity into tiers
const NEW={};if(fs.existsSync(D+'new'))for(const f of fs.readdirSync(D+'new').filter(f=>/^out_\d+\.json$/.test(f))){let a;try{a=J(D+'new/'+f)}catch(e){console.error('bad',f);continue}
  for(const p of a){if(!p||!p.q||!Array.isArray(p.a))continue;const t=[[],[],[],[],[]];for(const [s,r] of p.a){const ti=Math.min(4,Math.max(0,(r|0)-1));t[ti].push(String(s));}
    NEW[p.q]=1;base.push({q:p.q,hint:p.hint||'',g:p.g?1:undefined,person:!!p.person,t});}}
// carry g/person flags from originals
const orig={};for(let i=0;i<5;i++)for(const p of J(D+`in_${i}.json`))orig[p.q]=p;
for(const p of require(__dirname+'/prompts_c.js'))orig[p.q]=Object.assign(orig[p.q]||{},{g:p.g});
const ver=process.argv.includes('--verified');const verdict={};
if(ver)for(const f of fs.readdirSync(D+'verify').filter(f=>f.startsWith('out_')))for(const r of J(D+'verify/'+f))verdict[r.q+'\u0000'+r.name]=r;
const pending=[];const stats=[];
const {loadAliases,applyAliases}=require('./aliases.js');
const aliases=loadAliases(D+'aliases');
const aliasStats={added:0,changed:0,ambiguous:0,unmatched:0};
const out=base.map(toArr).map(p=>{
  const key=exactTokens(p.q)?a=>a.trim():a=>norm(a).join('');
  const o=orig[p.q]||{};const P={q:p.q,hint:p.hint||''};if(p.g||o.g)P.g=1;if(p.person||o.person)P.person=true;
  const ents=[];const owner=new Map();
  const add=(parts,ti,src)=>{const e={parts:[],ti,src};
    for(const a of parts){const k=key(a);if(!k||owner.has(k))continue;owner.set(k,e);e.parts.push(a);}
    if(e.parts.length)ents.push(e);return e;};
  p.t.forEach((tier,ti)=>tier.forEach(s=>add(s.split('|'),ti,'base')));
  let added=0,rej=0;
  for(const f of fs.readdirSync(D+'gen').filter(f=>f.startsWith('out_'))){const g=J(D+'gen/'+f).find(x=>x.q===p.q);if(!g)continue;
    for(const [s,r] of g.a){const parts=String(s).split('|').map(x=>x.trim()).filter(Boolean);if(!parts.length)continue;
      const hit=parts.map(key).map(k=>owner.get(k)).find(Boolean);
      if(hit){for(const a of parts){const k=key(a);if(k&&!owner.has(k)){owner.set(k,hit);hit.parts.push(a);}}continue;}
      const ti=Math.min(4,Math.max(0,(r|0)-1));
      if(ver){const v=verdict[p.q+'\u0000'+parts[0]];if(!v||!v.valid){rej++;continue;}add(parts,v.tier!=null?Math.min(4,Math.max(0,v.tier-1)):ti,'haiku');added++;}
      else{pending.push({q:p.q,name:parts[0],aliases:parts.slice(1),tier:ti+1});add(parts,ti,'haiku');added++;}}}
  applyAliases(P,ents,owner,key,norm,aliases.get(P.q)||[],aliasStats);
  P.t=[0,1,2,3,4].map(ti=>ents.filter(e=>e.ti===ti).map(e=>e.parts.join('|')));
  stats.push(`${String(ents.length).padStart(5)} (+${added}${ver?`, -${rej}`:''}) ${p.q}`);return P;});
fs.writeFileSync(__dirname+'/../questions.json','['+out.map(p=>JSON.stringify(p)).join(',\n')+']');
fs.writeFileSync(D+'pending.json',JSON.stringify(pending));
console.log(stats.join('\n'));console.log('prompts',out.length,'entries',out.reduce((s,p)=>s+p.t.flat().length,0),'haiku-only pending',pending.length,
  'bytes',fs.statSync(__dirname+'/../questions.json').size);
const bulkRegistryPrompts = new Set([
  'Name a Rust crate published on crates.io',
  'Name a formula from Homebrew Core',
  'Name a Homebrew cask',
]);
const countEntries = prompts => prompts.reduce((sum, prompt) => sum + prompt.t.flat().length, 0);
const nonRegistry = out.filter(prompt => !bulkRegistryPrompts.has(prompt.q));
const distinctNames = prompts => new Set(prompts.flatMap(prompt =>
  prompt.t.flat().map(answer => answer.split('|')[0].normalize('NFC').toLowerCase())
)).size;
console.log('bulk registry entries', countEntries(out) - countEntries(nonRegistry),
  'other entries', countEntries(nonRegistry), 'distinct other display names', distinctNames(nonRegistry),
  'distinct display names overall', distinctNames(out));

console.log('alias pass',aliasStats);
