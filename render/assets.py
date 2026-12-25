import cv2,numpy as np,os,sys
from PIL import Image
O='/home/claude/rizdviane-siaivo/public/jury/a/';os.makedirs(O,exist_ok=True)
rd=lambda f:cv2.cvtColor(cv2.imread('out/'+f,-1),cv2.COLOR_BGRA2RGBA if cv2.imread('out/'+f,-1).shape[2]==4 else cv2.COLOR_BGR2RGB)
def sv(a,n,q=82): 
    im=Image.fromarray(np.clip(a,0,255).astype(np.uint8));im.save(O+n,quality=q,method=6,alpha_quality=80);print(n,im.size,os.path.getsize(O+n)//1024,'KB')
def rs(a,w,h): return cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA)
def grade(a,g=1.0,gain=1.0,sat=1.0,tint=(1,1,1)):
    f=a[...,:3].astype(np.float32)/255;f=(f*gain)**g;l=f@np.array([.3,.59,.11],np.float32);f=l[...,None]+(f-l[...,None])*sat;f=np.clip(f*np.array(tint,np.float32),0,1)*255;return np.dstack([f,a[...,3]]) if a.shape[2]==4 else f
def shade(a,ref=None,k=1.0):
    """сірий рельєф → чорно-біла прозорість, що лягає на будь-який колір"""
    l=a[...,:3].astype(np.float32).mean(2)/255;al=a[...,3].astype(np.float32)/255 if a.shape[2]==4 else 1
    r=np.median(l[(a[...,3]>250)] if a.shape[2]==4 else l) if ref is None else ref
    d=l-r;A=np.where(d>0,d/(1-r)*1.25,-d/r*1.05)*al*k;return np.dstack([np.where(d>0,255,0)[...,None].repeat(3,2),np.clip(A,0,1)*255])
def even(f):
    """вирівнює світло вздовж рейок, щоб повтори фрагмента рами не мали швів"""
    f=f.astype(np.float32);N=f.shape[0];c=336
    for ax in(0,1):
        g=f if ax==0 else f.transpose(1,0,2)
        for a,b in((0,232),(N-232,N)):
            z=g[a:b,c:N-c,:3];m=z.mean(0);x=np.arange(len(m));t=np.stack([np.polyval(np.polyfit(x,m[:,k],2),x) for k in range(3)],1);z*=(t.mean(0)/t)[None]
    return np.clip(f,0,255)
small='small' in sys.argv or len(sys.argv)<2
if small:
    f=grade(rd('frame.png'),1.12,1.10,1.0,(1,.97,.86));f=even(f);sv(rs(f,768,768),'frame.webp',84);sv(rs(f,448,448),'frame-s.webp',84)
    p=rd('panel.png');sv(rs(shade(p,None,1.15).astype(np.float32),512,512),'panel.webp',88)
    for i in(0,1): l=grade(rd(f'lamp{i}.png'),1.45,1.08,1.05,(1,.93,.74)); sv(rs(l,480,200),f'lamp{i}.webp',86)
    v=rd('velvet.png')[...,:3];sv(cv2.cvtColor(v,cv2.COLOR_RGB2RGB) if False else v,'velvet.webp',80)
    c=rd('cornice.png');c=grade(c,.9,1.32,.75,(1,.985,.95));c=c[18:504];sv(rs(c[:,:270],135,243),'cornice.webp',92)
    d=rd('dado.png');l=d[...,:3].astype(np.float32).mean(2);col=l[60:100].mean(0);x=np.arange(len(col));t=np.polyval(np.polyfit(x,col,2),x);L0=l[:,:20].mean(1,keepdims=True);L1=l[:,-20:].mean(1,keepdims=True);d2=np.clip(l/(L0+(L1-L0)*x/len(x))*(L0+L1)/2,0,255);rr=d2[:,:20].mean(1,keepdims=True);d2=np.clip(d2/cv2.GaussianBlur(rr,(1,0) if False else (1,301),80)*np.median(d2),0,255);A=shade(np.dstack([d2]*3+[np.full_like(d2,255)]),None,1.3);sv(rs(cv2.GaussianBlur(A.astype(np.float32),(0,0),1),570,315),'dado.webp',70)
    r=rd('rail.png');r=grade(r,1.3,1.1,1.2,(1,.95,.8));sv(rs(r[:,:100],50,30),'rail.webp',92)
    k=cv2.imread('tex/dam.png',0);k=rs(k,560,560);sv(np.dstack([np.full((560,560,3),255),k]),'silk.webp',80)
    if os.path.exists('out/floor.png'): sv(grade(rd('floor.png')[58:350,:,:3],.82,1.75,.92,(1,.97,.92)),'floor.webp',80)
def bloom(a,k=.55):
    f=a.astype(np.float32)/255;b=np.clip(f-.80,0,1)*5;h,w=b.shape[:2];o=0
    for s,m in((6,.5),(18,.35),(50,.25)):
        t=cv2.GaussianBlur(cv2.resize(b,(w//4,h//4),interpolation=cv2.INTER_AREA),(0,0),s/4);o=o+cv2.resize(t,(w,h))*m
    o=o*np.array([1,.78,.45],np.float32);return np.clip(1-(1-f)*(1-np.clip(o*k,0,1)),0,1)*255
def bulbs(a,n,seed,w0):
    """дві прозорі верстви самих вогників — для мерехтіння"""
    f=a.astype(np.float32);l=f.min(2);warm=(f[...,0]>225)&(f[...,1]>170)&(f[...,0]-f[...,2]>12);m=warm.astype(np.uint8)
    N,lab,st,ce=cv2.connectedComponentsWithStats(m,connectivity=8);rng=np.random.default_rng(seed);ok=[i for i in range(1,N) if 2<=st[i,4]<=260 and max(st[i,2],st[i,3])<=24]
    for z in(0,1):
        M=np.zeros(m.shape,np.float32)
        for i in ok:
            if (i+z)%2==0: M[int(ce[i,1]),int(ce[i,0])]=1
        s=w0/2000;g=cv2.GaussianBlur(M,(0,0),2.2*s)*32*s*s+cv2.GaussianBlur(M,(0,0),7*s)*110*s*s
        A=np.clip(g,0,1)*165;h,w=A.shape;sv(rs(np.dstack([np.full((h,w),255),np.full((h,w),214),np.full((h,w),140),A]).astype(np.float32),w*5//8,h*5//8),f'{n}-{"ab"[z]}.webp',70)
    print(n,len(ok),'вогників')
for n in sys.argv[1:]:
    if n=='small': continue
    a=rd(n+'.png')[...,:3];raw=a;a=bloom(a)
    N='lobby' if n.startswith('lobby') else n.replace('_','-').removesuffix('-t');sv(a,N+'.webp',80);h,w=a.shape[:2]
    bulbs(raw,N,3,w)
