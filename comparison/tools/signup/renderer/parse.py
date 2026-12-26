import json,re
from html.parser import HTMLParser
d=json.load(open('/tmp/fin/screens.json'))
ids={s['id'] for s in d['screens']}
VOID={'img','br','input','path','rect','circle','line','polyline','polygon','ellipse','hr','meta','stop'}
class P(HTMLParser):
    def __init__(s): super().__init__(); s.stack=[]; s.taps=[]; s.text=[]
    def handle_starttag(s,t,a):
        a=dict(a)
        if t in VOID: return
        tap=a.get('data-tap'); node={'t':t,'tap':tap,'txt':[],'icon':[]}
        if t=='svg':
            m=[x for x in re.findall(r'lucide-([a-z0-9-]+)',a.get('class','') or '')]
            for n in s.stack: n['icon']+=m[:1]
        if tap: s.taps.append(node)
        s.stack.append(node)
    def handle_startendtag(s,t,a): pass
    def handle_endtag(s,t):
        if t in VOID: return
        if s.stack: s.stack.pop()
    def handle_data(s,x):
        x=x.strip()
        if x:
            s.text.append(x)
            for n in s.stack: n['txt'].append(x)
for s in d['screens']:
    p=P(); p.feed(s['html']); s['text']=' · '.join(p.text)
    s['taps']=[(n['tap'],' '.join(n['txt'])[:70],','.join(n['icon'][:2])) for n in p.taps]
    del s['html']
json.dump(d,open('/tmp/fin/dump.json','w'),ensure_ascii=False,indent=0)
bad={}
for s in d['screens']:
    for t,l,i in s['taps']:
        if t not in ids and t not in('x','back'): bad.setdefault(t,[]).append(s['id'])
print('broken targets',bad)
print('dead taps',sum(1 for s in d['screens'] for t in s['taps'] if t[0]=='x'),'of',sum(len(s['taps']) for s in d['screens']))
linked={t[0] for s in d['screens'] for t in s['taps'] if t[0]!=s['id']}
print('never reached:',[s['id'] for s in d['screens'] if s['id'] not in linked])
for f in d['flows']: print(f['num'],f['title'],sum(1 for s in d['screens'] if s['flow']==f['id']))
