import urllib.request, urllib.parse, json, time, re, sys, xml.etree.ElementTree as ET
OUT='/private/tmp/claude-501/s/423486538950/scratchpad/papers/'
UA={'User-Agent':'trivia-dataset-builder/0.1'}
def get(url):
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(url,headers=UA),timeout=120).read()
        except Exception as e: print('retry',url[:90],e,flush=True); time.sleep(10)
    return None
# 1) OpenAlex: core TCS venues, titles only
venues={'STOC':'Symposium on Theory of Computing','FOCS':'Foundations of Computer Science','SODA':'Symposium on Discrete Algorithms','COLT':'Conference on Learning Theory','CCC':'Computational Complexity Conference','ITCS':'Innovations in Theoretical Computer Science'}
oa=open(OUT+'openalex_titles.txt','w')
for tag,q in venues.items():
    r=json.loads(get('https://api.openalex.org/sources?'+urllib.parse.urlencode({'search':q,'per-page':5,'select':'id,display_name,works_count,type'})))
    src=[s for s in r['results'] if s['type']=='conference'] or r['results']
    if not src: continue
    sid=src[0]['id'].split('/')[-1]; print(tag,src[0]['display_name'],src[0]['works_count'],flush=True)
    cur='*';n=0
    while cur:
        d=get('https://api.openalex.org/works?'+urllib.parse.urlencode({'filter':'primary_location.source.id:'+sid,'per-page':200,'cursor':cur,'select':'title'}))
        if not d: break
        d=json.loads(d)
        for w in d['results']:
            if w.get('title'): oa.write(tag+'\t'+w['title'].replace('\n',' ')+'\n'); n+=1
        cur=d['meta'].get('next_cursor'); time.sleep(0.2)
    print(tag,'titles',n,flush=True)
oa.close()
# 2) arXiv: titles by category
cats=sys.argv[1:] or ['cs.DS','cs.CC','cs.CG','cs.DM','cs.LO','cs.FL','cs.GT','cs.CR','cs.DC','cs.IT','quant-ph']
ns={'a':'http://www.w3.org/2005/Atom'}
for c in cats:
    f=open(OUT+'arxiv_'+c+'.txt','w');start=0;n=0
    while True:
        x=get('http://export.arxiv.org/api/query?'+urllib.parse.urlencode({'search_query':'cat:'+c,'start':start,'max_results':2000,'sortBy':'submittedDate','sortOrder':'descending'}))
        if not x: break
        es=ET.fromstring(x).findall('a:entry',ns)
        if not es: break
        for e in es:
            t=re.sub(r'\s+',' ',e.find('a:title',ns).text or '').strip()
            if t: f.write(t+'\n'); n+=1
        start+=2000; print(c,n,flush=True); time.sleep(4)
        if c=='quant-ph' and n>=30000: break
        if c in('cs.CR','cs.DC','cs.IT') and n>=30000: break
    f.close()
print('DONE',flush=True)
