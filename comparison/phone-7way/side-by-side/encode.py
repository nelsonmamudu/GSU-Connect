import os,glob,re,json
from multiprocessing import Pool
from PIL import Image
OUT='/tmp/site/i'
jobs=[]
for code,d in dict(w='WhatsApp',t='Telegram',h='Thread',i='Instagram',x='X',f='Facebook').items():
    for f in glob.glob(f'/tmp/refs/{d}/screen_*'):
        if f.endswith('.mp4'): continue
        jobs.append((f,code,str(int(re.search(r'screen_(\d+)',f)[1]))))
for k in range(1,7): jobs.append((f'/home/user/GSU-Connect/comparison/phone-7way/all-screens/stills/Instagram/{k}.jpg','i',f'v{k}'))
R='/home/user/GSU-Connect/comparison/phone-7way/'
for it in json.load(open(R+'manifest.json'))['items']: jobs.append((R+it['file'],'g',it['id']))
def one(j):
    f,c,n=j; im=Image.open(f).convert('RGB')
    for s,w,q in (('s',400,62),('l',780,68)):
        p=f'{OUT}/{s}/{c}/{n}.webp'
        if os.path.exists(p): continue
        ww=min(w,im.width); im.resize((ww,round(im.height*ww/im.width)),Image.LANCZOS).save(p+'.tmp','WEBP',quality=q,method=4); os.rename(p+'.tmp',p)
    return c,n,im.width,im.height
if __name__=='__main__':
    for s in 'sl':
        for c in 'gwthixf': os.makedirs(f'{OUT}/{s}/{c}',exist_ok=True)
    with Pool(2) as p: r=[]
    with Pool(2) as p:
        for k,x in enumerate(p.imap_unordered(one,jobs,8),1):
            r.append(x)
            if k%500==0: print(k,flush=True)
    json.dump(r,open('/tmp/site-sizes.json','w')); print('done',len(r))
