import cairocffi as c,numpy as np,cv2,random,math
# паркет «ялинка» (безшовна плитка) + мапа шорсткості
random.seed(4)
def herring(N=2048,w=128,L=5):
    s=c.ImageSurface(c.FORMAT_RGB24,N,N);g=c.Context(s);r=c.ImageSurface(c.FORMAT_RGB24,N,N);h=c.Context(r)
    P={}
    n=N//w
    # класична ялинка на сітці: період 2L клітинок
    per=2*L
    def plank(x,y,wd,ht,key,vert):
        if key not in P: v=random.random();P[key]=(v,random.random())
        v,u=P[key];b=.80+.42*v;col=(.36*b+.03*u,.205*b+.012*u,.105*b)
        for dx in(-N,0,N):
            for dy in(-N,0,N):
                X,Y=x+dx,y+dy
                if X>N or Y>N or X+wd<0 or Y+ht<0: continue
                g.rectangle(X,Y,wd,ht);g.set_source_rgb(*col);g.fill_preserve();g.save();g.clip();rr=random.Random(str(key))
                for _ in range(26):
                    t=rr.random();g.set_source_rgba(.1,.045,.015,.05+.16*rr.random());g.set_line_width(1+3*rr.random());a=rr.random()*6
                    if vert: q=X+t*wd;g.move_to(q,Y);g.curve_to(q+a,Y+ht*.3,q-a,Y+ht*.7,q+a*.5,Y+ht)
                    else: q=Y+t*ht;g.move_to(X,q);g.curve_to(X+wd*.3,q+a,X+wd*.7,q-a,X+wd,q+a*.5)
                    g.stroke()
                g.restore();g.rectangle(X,Y,wd,ht);g.set_source_rgb(.07,.035,.016);g.set_line_width(3);g.stroke()
                h.rectangle(X,Y,wd,ht);k=.17+.10*u;h.set_source_rgb(k,k,k);h.fill_preserve();h.set_source_rgb(.6,.6,.6);h.set_line_width(3);h.stroke()
    G=[[0]*n for _ in range(n)]
    for y in range(n):
        for x in range(n):
            k=(x-y)%per
            if k==0: plank(x*w,y*w,L*w,w,('h',x,y),0)
            if (x-y)%per==L*1+0 and False: pass
    for y in range(n):
        for x in range(n):
            if (x-y)%per==per-1: plank(x*w,y*w,w,L*w,('v',x,y),1)
    s.write_to_png('tex/oak.png');r.write_to_png('tex/oak_r.png')
herring(2560,128,5)
# мармурова шахівниця
def marble(N=2048):
    rng=np.random.default_rng(3)
    def fbm(s):
        o=np.zeros((N,N),np.float32);a=1
        for k in(4,8,16,32,64,128,256):
            z=rng.random((k,k)).astype(np.float32);z=np.pad(z,((2,2),(2,2)),mode='wrap');u=N//k;z=cv2.resize(z,((k+4)*u,(k+4)*u),interpolation=cv2.INTER_CUBIC)[2*u:2*u+N,2*u:2*u+N];o+=a*z;a*=.55
        return (o-o.min())/(o.max()-o.min())
    a,b=fbm(1),fbm(2);v=np.exp(-np.abs(a-.5)*26)*.8+np.exp(-np.abs(b-.45)*50)*.5
    L=np.array([.80,.76,.69],np.float32)*(0.92+.12*b[...,None])-v[...,None]*np.array([.18,.18,.17],np.float32)
    D=np.array([.045,.10,.085],np.float32)*(.7+.7*b[...,None])+v[...,None]*np.array([.20,.24,.21],np.float32)*.7
    yy,xx=np.mgrid[0:N,0:N];h=N//2;ch=((xx//h+yy//h)%2)[...,None];T=np.where(ch,D,L);e=np.minimum(np.minimum(xx%h,h-xx%h),np.minimum(yy%h,h-yy%h));T=np.where((e<3)[...,None],.25,T)
    cv2.imwrite('tex/marble.png',(np.clip(T,0,1)[...,::-1]*255).astype(np.uint8))
marble()
# шовк: ледь помітний візерунок з восьмикутних зірок і гілок
def damask(N=1024):
    s=c.ImageSurface(c.FORMAT_A8,N,N);g=c.Context(s)
    def star(x,y,R):
        for k in range(8):
            g.save();g.translate(x,y);g.rotate(k*math.pi/4);g.move_to(0,-R*.12);g.curve_to(R*.24,-R*.35,R*.22,-R*.72,0,-R);g.curve_to(-R*.22,-R*.72,-R*.24,-R*.35,0,-R*.12);g.fill();g.restore()
        for k in range(8):
            g.save();g.translate(x,y);g.rotate((k+.5)*math.pi/4);g.arc(0,-R*.86,R*.05,0,7);g.fill();g.restore()
    def sprig(x,y,a,L):
        g.save();g.translate(x,y);g.rotate(a);g.set_line_width(L*.03);g.move_to(0,0);g.curve_to(L*.1,-L*.3,-L*.1,-L*.7,0,-L);g.stroke()
        for i in range(1,8):
            t=i/8
            for sg in(-1,1): g.save();g.translate(0,-L*t);g.rotate(sg*.9);l=L*.30*(1-t*.55);g.move_to(0,0);g.curve_to(l*.28,-l*.4,l*.2,-l*.8,0,-l);g.curve_to(-l*.2,-l*.8,-l*.1,-l*.4,0,0);g.fill();g.restore()
        g.restore()
    pts=[(0,0),(N,0),(0,N),(N,N),(N/2,N/2)]
    for p in pts: star(*p,N*.17)
    for x,y in((N/2,0),(N/2,N),(0,N/2),(N,N/2)):
        star(x,y,N*.075)
        for a in range(4): sprig(x,y,a*math.pi/2+math.pi/4,N*.21)
    s.write_to_png('tex/dam_a.png');a=np.ndarray((N,N),np.uint8,s.get_data()).copy();cv2.imwrite('tex/dam.png',a)
damask()
