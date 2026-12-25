# Рельєфи як карти висот: рама, рейка панелі, карниз, оксамит. Далі їх освітлює Cycles
import numpy as np, cairo, math
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf
def canvas(w,h):
    s=cairo.ImageSurface(cairo.FORMAT_A8,w,h);c=cairo.Context(s);return s,c
def arr(s):
    s.flush();return np.ndarray((s.get_height(),s.get_stride()),np.uint8,s.get_data())[:,:s.get_width()].astype(np.float32)/255
def puff(m,R):
    d=np.clip(edt(m>.5)/R,0,1);return np.sqrt(1-(1-d)**2)
def leaf(c,x,y,a,l,w):
    c.save();c.translate(x,y);c.rotate(a);c.move_to(0,0);c.curve_to(l*.25,-w,l*.75,-w*.9,l,0);c.curve_to(l*.75,w*.9,l*.25,w,0,0);c.fill();c.restore()
def spiral(c,x,y,a,r,turns,w,sgn=1):
    c.save();c.translate(x,y);c.rotate(a);c.set_line_cap(cairo.LINE_CAP_ROUND);n=60;p=None
    for i in range(n+1):
        t=i/n;q=r*(1-t*.86);th=sgn*t*turns*2*math.pi;X,Y=q*math.cos(th)-r,q*math.sin(th)
        if p: c.set_line_width(w*(1-t*.55));c.move_to(*p);c.line_to(X,Y);c.stroke()
        p=(X,Y)
    c.arc(p[0],p[1],w*.8,0,7);c.fill();c.restore()
def smooth(x,a,b): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)

def frame(N=1536,rail=232,corner=336,per=96):
    y,x=np.mgrid[0:N,0:N].astype(np.float32)+.5
    dx=np.minimum(x,N-x);dy=np.minimum(y,N-y);d=np.minimum(dx,dy)/rail
    # профіль: зовнішній валик, викружка, поле з листям, бусини, внутрішня губка
    h=np.zeros_like(d)
    h+=.42*smooth(d,0,.03)+.30*np.sqrt(np.clip(1-((d-.13)/.115)**2,0,1))
    h+=-.10*smooth(d,.235,.26)+.36*smooth(d,.26,.36)*(1-smooth(d,.36,.70)*.55)
    h+=.13*np.sqrt(np.clip(1-((d-.90)/.06)**2,0,1))-.16*smooth(d,.945,1)
    # біг листя вздовж рейки
    L,H=N,rail;s,c=canvas(L,H);c.set_source_rgba(1,1,1,1);m=.53*rail
    half=N/2
    k=0
    for i in range(int((N-2*corner)/per)):
        X=corner+i*per+per/2
        sg=1
        for v in(-1,1):
            leaf(c,X-sg*30,m,(0 if sg>0 else math.pi)+v*.62,64,15);leaf(c,X-sg*30,m,(0 if sg>0 else math.pi)+v*.18,70,11)
        c.arc(X-sg*34,m,10,0,7);c.fill()
    run=puff(arr(s)[:H,:L],10);bead=np.zeros((H,L),np.float32)
    bp=24;xx=(np.arange(L)+.5);u=((xx-corner)%bp)-bp/2;vv=(np.arange(H)+.5-.80*rail)[:,None];r2=(u**2+vv**2)/(10.5**2);bead=np.sqrt(np.clip(1-r2,0,1)).astype(np.float32)
    egg=((xx-corner)%48)-24;ve=(np.arange(H)+.5-.13*rail)[:,None];gad=np.cos(egg/24*math.pi)*.5+.5
    top=.15*run+.085*bead
    top[:int(.25*rail)]+= -.07*(1-gad[None,:]**.4)*np.sqrt(np.clip(1-(ve[:int(.25*rail)]/(.115*rail))**2,0,1))
    orn=np.zeros((N,N),np.float32);orn[:rail]=top
    tri=(np.minimum(y,N-y)<np.minimum(x,N-x))
    o=np.where(tri&(y<N/2),orn,0);full=o+np.rot90(o,1)+np.rot90(o,2)+np.rot90(o,3)
    # кут: картуш із завитками
    s,c=canvas(corner,corner);c.set_source_rgba(1,1,1,1);q=.52*rail
    for a,l,w in((.785,205,30),(.785-.42,190,24),(.785+.42,190,24),(.785-.80,176,20),(.785+.80,176,20),(.785-1.13,150,15),(.785+1.13,150,15)): leaf(c,q-62,q-62,a,l,w)
    ca=puff(arr(s),17)
    s,c=canvas(corner,corner);c.set_source_rgba(1,1,1,1)
    spiral(c,corner-62,q-16,0,34,1.35,17,1);spiral(c,q-16,corner-62,math.pi/2,34,1.35,17,-1);leaf(c,q-20,q-52,.05,corner-q-70,13);leaf(c,q-52,q-20,1.52,corner-q-70,13)
    c.arc(q-44,q-44,30,0,7);c.fill()
    cb=puff(arr(s),13);C=np.maximum(ca*.24,cb*.30)
    veins=np.zeros((corner,corner),np.float32);yy,xc=np.mgrid[0:corner,0:corner];ang=np.arctan2(yy-(q-62),xc-(q-62));C-=.05*(np.abs(np.sin(ang*13))**8)*(ca>.25)
    w=np.ones((N,N),np.float32);F=np.zeros((N,N),np.float32)
    F[:corner,:corner]=C;F[:corner,-corner:]=C[:,::-1];F[-corner:,:corner]=C[::-1];F[-corner:,-corner:]=C[::-1,::-1]
    cm=(F>.012);fade=gf(cm.astype(np.float32),2.2)
    h2=np.maximum(h+full*(1-fade),0)
    base=np.where(cm,np.maximum(h*.55+.24,h-.02),h2)
    h=h2*(1-fade)+(base+F)*fade
    ins=(d<1)|cm
    h[~ins]=-1
    return gf(h,.8)*.36*rail,ins   # висота в пікселях

def strip_profile(W,H,f): # горизонтальна рейка, профіль залежить лише від y
    y=(np.arange(H)+.5)/H;return np.repeat(f(y)[:,None],W,1).astype(np.float32)

def panel(N=768,rail=64):
    y,x=np.mgrid[0:N,0:N].astype(np.float32)+.5;d=np.minimum(np.minimum(x,N-x),np.minimum(y,N-y))/rail
    h=.55*np.sqrt(np.clip(1-((d-.30)/.22)**2,0,1))+.22*smooth(d,0,.08)*(1-smooth(d,.88,1))+.25*np.sqrt(np.clip(1-((d-.74)/.12)**2,0,1))
    bp=16;s=np.where(np.minimum(y,N-y)<np.minimum(x,N-x),x,y);u=(s%bp)-bp/2;h+=.16*np.sqrt(np.clip(1-(u**2+((d-.74)*rail)**2)/49,0,1))
    ins=d<1;return gf(h,.7)*rail*.42,ins

def velvet(W=1024,H=1024):
    x=np.linspace(0,1,W,endpoint=False);rng=np.random.default_rng(4);h=np.zeros((H,W),np.float32);y=np.linspace(0,1,H)[:,None]
    for k,a in((7,1.),(14,.32),(21,.16)):
        ph=rng.uniform(0,6.28);h+=a*np.abs(np.sin(np.pi*k*x[None]+ph+.25*np.sin(3*y+ph)))**.75*(1 if k==7 else (.6+.6*y))
    return h.astype(np.float32)*46
if __name__=='__main__':
    import cv2
    h,i=frame();cv2.imwrite('h_frame.png',np.clip(h/h.max()*255,0,255));h,i=panel();cv2.imwrite('h_panel.png',np.clip(h/h.max()*255,0,255));cv2.imwrite('h_velvet.png',np.clip(velvet()/70*255,0,255))
