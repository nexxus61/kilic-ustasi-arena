import sys
from PIL import Image, ImageChops, ImageFilter
import numpy as np
from collections import deque
U,O,SC=sys.argv[1:4]
M={'kor-kirigi':'18f6ff14','gumus-girdap':'ffa9367c','tam-tutulma':'46ae0961','kirik-yemin':'80dc0bd2','onarilmis-yemin':'2b68ebc3'}
import glob
sheet=Image.new('RGB',(5*400,800),(120,60,60))
for i,(n,p) in enumerate(M.items()):
    im=Image.open(glob.glob(f'{U}/{p}*')[0]).convert('RGB').resize((1024,1024),Image.LANCZOS)
    a=np.asarray(im).astype(float)
    bg=np.median(np.concatenate([a[:30].reshape(-1,3),a[-30:].reshape(-1,3),a[:,:30].reshape(-1,3),a[:,-30:].reshape(-1,3)]),axis=0)
    d=np.abs(a-bg).max(axis=2)
    sm=np.asarray(Image.fromarray(np.clip(d,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(2))).astype(float)
    solid=sm>18
    # kenardan ulaşılan zemin
    small=Image.fromarray((solid*255).astype('uint8')).filter(ImageFilter.MaxFilter(5))
    s=np.asarray(small)>127; H,W=s.shape; seen=np.zeros_like(s); q=deque()
    for x in range(W):
        for y in (0,H-1):
            if not s[y,x] and not seen[y,x]: seen[y,x]=1;q.append((y,x))
    for y in range(H):
        for x in (0,W-1):
            if not s[y,x] and not seen[y,x]: seen[y,x]=1;q.append((y,x))
    while q:
        y,x=q.popleft()
        for v,w in ((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
            if 0<=v<H and 0<=w<W and not s[v,w] and not seen[v,w]: seen[v,w]=1;q.append((v,w))
    out=Image.fromarray((seen*255).astype('uint8')).filter(ImageFilter.MaxFilter(5))
    al=ImageChops.invert(out).filter(ImageFilter.GaussianBlur(1.6))
    r=im.convert('RGBA'); r.putalpha(al); bb=al.point(lambda v:255 if v>40 else 0).getbbox()
    side=max(bb[2]-bb[0],bb[3]-bb[1])+12; cx,cy=(bb[0]+bb[2])/2,(bb[1]+bb[3])/2
    r=r.crop((int(cx-side/2),int(cy-side/2),int(cx+side/2),int(cy+side/2))).resize((512,512),Image.LANCZOS)
    r.save(f'{O}/{n}.webp',quality=82,method=6,alpha_quality=90); print(n,bg,bb)
    t=r.resize((390,390)); sheet.paste(t,(i*400,0),t); t=r.resize((64,64),Image.LANCZOS); sheet.paste(t,(i*400+100,500),t)
sheet.save(SC+'/emb.png')
