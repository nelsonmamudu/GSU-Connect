"""Checks that each of the 508 app screens is drawn in the redesign or is on the list."""
import json,re,sys,os
here=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,here)
from items import S
m=json.load(open(os.path.join(here,'../../comparison/phone-7way/manifest.json')))['items']
order=[x['id'] for x in m]; title={x['id']:x['title'] for x in m}
def ex(s):
    out=[]
    for tok in s.split():
        a,_,b=tok.partition(':'); f=lambda z:z[0]+'-'+z[1:]
        a=f(a); b=f(b) if b else a
        i,j=order.index(a),order.index(b); out+=order[i:j+1]
    return out
cov={}
for k,t,n,its in S:
    for q,it in enumerate(its,1):
        for a in ex(it[5]): cov.setdefault(a,[]).append(k+str(q))
# app screens the redesign already draws (redesign screen numbers, new version)
R='''G001:G003 101|A001 5|A006 5|A007 6|A009 7|A010 7|A012 8|A013 6|A014:A015 12|A016 13|A017 14-16|A020 15-16|A021 17-19|A024 17-20|A028 24
B008:B009 236|C001:C004 35|C005:C007 55|C008:C009 65|C010 40|C011 35|C012 43|C013 44|C015:C016 45|C017:C018 44|C020 46|C022 47|C023:C024 58|C025 44|C027 60|C028:C029 61|C030 58|C032 50|C036 70|C039:C040 75|C041 76|C043:C044 75|C045 75|C046 82|C047:C049 78|C050 50|C051:C052 67|C055 35|C056 86|C058 86|C060 87|C065 82|C066 238|C067 74
D001:D002 116|D007 116|D009 117|D016 131|D021 116|D022:D023 119|D029:D030 121|D034:D035 122|D036 121|D037 122|D038:D040 123|D044 124|D045 240|D062 121|D063:D064 124|D065:D066 123|D067:D068 126|D082 125
E026:E027 129|F001:F003 133|F005 129|F006 133|F008:F009 153|F010 155|F011 154|F012 135|F014 135|F028:F029 138|F039 139|F067:F068 149
G013 101|G014:G015 185|G016:G017 121|G018 185|G022 98|G023 98|G024 97|G025 99|G026 100|G027:G028 98|G029:G031 200|G032 200
H001:H003 183|H010 187|H012:H013 187|H015 187|H020 183|H021:H022 208|H023 209|H026:H027 229|H030:H031 210|H034:H035 213|H037 213|H038:H041 216|H047 228|H051 217|H055 223|H057 224|H058 226|H059 5
I002 247|I007 248|I008 243-247|I010 261|I018 249|I019 262|I035 283|I037 158-159
J001:J011 dark versions exist|J012 49|J014 134|J019 240|J022 240|J031 39|J032 242'''
for e in re.split(r'[|\n]',R):
    a,r=e.strip().split(' ',1)
    for z in ex(a): cov.setdefault(z,[]).append('drawn '+r)
miss=[o+' '+title[o] for o in order if o not in cov]
print(len(order),'app screens;',len(miss),'not accounted for'); print('\n'.join(miss))
nums={int(x) for _,_,_,its in S for it in its for x in re.findall(r'\d+',it[2])}
assert max(nums)<=290
