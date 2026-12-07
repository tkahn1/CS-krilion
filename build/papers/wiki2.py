import urllib.request, urllib.parse, json, time
UA={'User-Agent':'trivia-dataset-builder/0.1 (educational)'}
pages={
'Name an NP-complete problem':['List of NP-complete problems'],
'Name a PSPACE-complete problem':['List of PSPACE-complete problems'],
'Name an undecidable problem':['List of undecidable problems'],
'Name an open problem in TCS':['List of unsolved problems in computer science'],
'Name a data structure':['List of data structures'],
'Name a programming language':['List of programming languages'],
'Name an operating system':['List of operating systems'],
'Name a Unix command':['List of POSIX commands','List of GNU Core Utilities commands'],
'Name a complexity class':['List of complexity classes'],
'Name a sorting algorithm':['Sorting algorithm'],
'Name a cryptographic hash function':['List of hash functions'],
'Name a famous computer scientist':['List of computer scientists','List of pioneers in computer science'],
'Name a Turing Award winner':['Turing Award'],
'Name a database system':['List of relational database management systems','List of NoSQL database management systems'],
'Name a web development framework':['Comparison of server-side web frameworks','Comparison of JavaScript-based web frameworks'],
'Name a package manager':['List of software package management systems'],
'Name a text editor or IDE':['List of text editors','Comparison of integrated development environments'],
'Name a network or distributed protocol':['Lists of network protocols','List of network protocols (OSI model)'],
'Name a CPU architecture or instruction set':['Comparison of instruction set architectures'],
'Name a compression algorithm or format':['List of archive formats','Data compression'],
'Name a machine learning model or algorithm':['Outline of machine learning'],
'Name an algorithm (any)':['List of algorithms'],
'Name a theorem from combinatorics or graph theory':['List of theorems','List of graph theory topics'],
'Name a model of computation':['Model of computation'],
'Name a TCS conference':['List of computer science conferences'],
'Name a famous integer sequence':['List of integer sequences'],
'Name a graph algorithm':['List of algorithms'],
'Name a quantum algorithm':['Quantum algorithm'],
'Name a string algorithm':['String-searching algorithm'],
'Name a computer peripheral':['Peripheral'],
'Name a famous computer or early computing machine':['List of vacuum-tube computers','List of early microcomputers','History of computing hardware'],
}
import os
out=json.load(open('wiki_links.json')) if os.path.exists('wiki_links.json') else {}
for q,ps in pages.items():
    if out.get(q): continue
    s=set()
    for p in ps:
        u='https://en.wikipedia.org/w/api.php?'+urllib.parse.urlencode({'action':'parse','page':p,'prop':'links','format':'json','redirects':1})
        try: d=json.loads(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read())
        except Exception as e: print('fail',p,e,flush=True); time.sleep(30); continue
        if 'parse' not in d: print('missing',p); continue
        for l in d['parse']['links']:
            if l['ns']==0 and 'exists' in l: s.add(l['*'])
        time.sleep(6)
    out[q]=sorted(s); print(len(s),q,flush=True); json.dump(out,open('wiki_links.json','w'),indent=0)
json.dump(out,open('wiki_links.json','w'),indent=0)
