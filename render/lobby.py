import sys;sys.path.insert(0,'.')
from parts import *;from garland import Fir
Q=float(sys.argv[1]);SPP=int(sys.argv[2])
reset(int(2700*Q),int(1500*Q),SPP,False,8,1.0);world((.10,.10,.13),.5)
white=mat('wh',(.80,.76,.68),.5);plas=mat('pl',(.84,.71,.52),.75,noise=.05,nscale=3,bump=.03);gold=mat('gold',GOLD,.28,1);brass=mat('brs',(.95,.62,.25),.25,1);bulb=mat('blb',(1,.78,.45),.4,emit=9)
oak=tiled('oak','tex/oak.png',2.0,.25,'tex/oak_r.png',.2);mar=tiled('mar','tex/marble.png',1.6,.09,coat=.3)
PIT,AW,SP,TH=3.2,2.44,2.62,.55;R=AW/2;TOP=8.5;X0=9.0;CX=[-4.8,-1.6,1.6,4.8];NS=40
# стіна з арками: смуга над кожною аркою + простінки
def arch(r,z0,n=NS): return [(r*math.cos(math.pi*k/n),z0+r*math.sin(math.pi*k/n)) for k in range(n+1)]
for c in CX:
    A=arch(R,SP);V=[];F=[]
    for y in(0,TH):
        for a,b in A: V+=[(c+a,y,b),(c+a,y,TOP)]
    n=len(A)
    for k in range(n-1): F.append((2*k,2*k+2,2*k+3,2*k+1));F.append((2*n+2*k,2*n+2*k+1,2*n+2*k+3,2*n+2*k+2));F.append((2*k,2*n+2*k,2*n+2*k+2,2*k+2))
    obj('arc',V,F,plas)
E=[-X0]+[v for c in CX for v in(c-R,c+R)]+[X0]
for a,b in zip(E[::2],E[1::2]): box(((a+b)/2,TH/2,TOP/2),(b-a,TH,TOP),plas)
# наличник: профіль, витягнутий уздовж арки
AP=[(0,-.02),(0,.05),(.03,.07),(.06,.07),(.08,.04),(.17,.04),(.19,.075),(.23,.085),(.25,.06),(.25,0)]
for c in CX:
    path=[(R,.0,1,0),(R,SP,1,0)]+[(R*math.cos(math.pi*k/NS),SP+R*math.sin(math.pi*k/NS),math.cos(math.pi*k/NS),math.sin(math.pi*k/NS)) for k in range(1,NS)]+[(-R,SP,-1,0),(-R,.0,-1,0)]
    V=[(c+px+nx*u,-v,pz+nz*u) for px,pz,nx,nz in path for u,v in AP];n=len(AP);obj('nal',V,[(k*n+i,k*n+i+1,(k+1)*n+i+1,(k+1)*n+i) for k in range(len(path)-1) for i in range(n-1)],white,smooth=False)
    for s in(-1,1): box((c+s*(R+.125),-.055,.16),(.31,.13,.32),white)
    V=[(c,-.40,SP+R+.24)]
    for q in range(16): a=q*math.pi/8;r=.25 if q%2==0 else .10;V.append((c+r*math.sin(a),-.33,SP+R+.24+r*math.cos(a)))
    obj('st',V,[(0,1+q,1+(q+1)%16) for q in range(16)],gold)
seg=list(zip(E[::2],E[1::2]))
for a,b in seg: run(BASE,(a,0,0),(b,0,0),(0,-1,0),white,0,1.2)
run(CORN,(-X0,0,0),(X0,0,0),(0,-1,0),white,6.35,1.25);dent((-X0,0,0),(X0,0,0),(0,-1,0),6.55,white,.09,.07,.09)
for c in [-6.4,-3.2,0,3.2,6.4]: ringprof((c,-.004,4.72),.0 if False else 1.0,.0+ .9,PPROF,white,(1,0,0),(0,0,1),(0,-1,0)) if False else None
obj('fl',[(-X0,-16,0),(X0,-16,0),(X0,0,0),(-X0,0,0)],[(0,1,2,3)],mar)
CO=[(.165,.012,.03),(.010,.095,.070),(.010,.045,.125),(.085,.028,.115)]
PI=[['4105221c','4313abbd','191f94a2'],['8950dcd1','a6a507ff','2d80e1cb'],['f5033b53','25e048df','f4c9aa0b'],['5d8d473e','2942833b','567b7d17']]
def ux_ok(u,o): return u.cross(Vector((0,0,1))).dot(o)>0
f=Fir(20);DP=5.2;HR=4.6
for i,c in enumerate(CX):
    col=CO[i];y0,y1=TH,TH+DP;sx,sy=silk(col,'xz',1.1),silk(col,'yz',1.1);dd=mat('d',tuple(v*.62 for v in col),.45);fc=c*1.352
    N={-1:Vector((c-1.56,y0,0)),1:Vector((c+1.56,y0,0))};G={-1:Vector((fc-1.36,y1,0)),1:Vector((fc+1.36,y1,0))};up=Vector((0,0,1));Hh=up*HR
    obj('rf',[(c-1.6,0,.001),(c+1.6,0,.001),tuple(N[1]+up*.001),tuple(G[1]+up*.001),tuple(G[-1]+up*.001),tuple(N[-1]+up*.001)],[(0,1,2,3,4,5)],oak)
    obj('re',[tuple(v) for v in(G[-1],G[1],G[1]+Hh,G[-1]+Hh)],[(0,1,2,3)],sx)
    for s in(-1,1): obj('rs',[tuple(v) for v in(N[s],G[s],G[s]+Hh,N[s]+Hh)],[(0,1,2,3)],sy)
    obj('rc',[tuple(v+Hh) for v in(N[-1],N[1],G[1],G[-1])],[(0,1,2,3)],white)
    T={s:(G[s]-N[s]).normalized() for s in(-1,1)};O={s:(T[s].cross(up) if (T[s].cross(up)).x*s<0 else -T[s].cross(up)) for s in(-1,1)}
    for a,b,o in((N[-1],G[-1],O[-1]),(N[1],G[1],O[1]),(G[-1],G[1],Vector((0,-1,0)))):
        run(CORN,a,b,o,white,HR-.4,.8);run(BASE,a,b,o,dd);run([(0,0),(.008,0),(.008,.9),(0,.9)],a,b,o,dd,.02);run(RAIL,a,b,o,gold,.9)
    for s in(-1,1):
        L=(G[s]-N[s]).length
        for k in range(3): ringprof(tuple(N[s]+T[s]*(L*(k+.5)/3)+O[s]*.012+up*.55),L/3-.25,.38,PPROF,dd,tuple(T[s]),(0,0,1),tuple(O[s]))
    ringprof((fc,y1-.012,.55),2.3,.38,PPROF,dd,(1,0,0),(0,0,1),(0,-1,0))
    painting(PI[i][0],(fc,y1-.02,2.42),1.25,(1,0,0),(0,-1,0),gold,brass,bulb,110,1.6)
    mx=(c+fc)/2;spot((c,y0+1.2,HR-.2),(c,y0+2.2,0),130,100,(1,.82,.58),1,.15);spot((mx,y0+2.3,HR-.2),(fc,y1,2.5),150,90,(1,.82,.58),1,.15)
    # гірлянда по арці
    rr=R+.12;pts=[(c+rr*math.cos(a),-.12,SP+rr*math.sin(a)) for a in [math.pi*(-.10+1.2*k/26) for k in range(27)]]
    pts=[(px if abs(px-c)<=rr else px,py,pz) for px,py,pz in pts];pts=[(c+rr,-.12,SP-.75)]+[p for p in pts if p[2]>=SP]+[(c-rr,-.12,SP-.75)]
    f.garland(pts,(0,-1,0),th=.14,dens=95,lights=11,balls=2.6,berry=7)
# бра між арками
for c in(-6.4,-3.2,0,3.2,6.4):
    box((c,-.03,2.15),(.11,.05,.34),brass)
    for s in(-1,1):
        box((c+s*.07,-.10,2.12),(.14,.03,.03),brass);bpy.ops.mesh.primitive_cylinder_add(radius=.018,depth=.14,location=(c+s*.13,-.11,2.22));bpy.context.object.data.materials.append(white);bpy.ops.mesh.primitive_uv_sphere_add(radius=.024,location=(c+s*.13,-.11,2.325));o=bpy.context.object;o.scale=(.75,.75,1.7);o.data.materials.append(mat('fl',(1,.66,.30),.4,emit=30))
    l=bpy.data.lights.new('p','POINT');l.energy=22;l.color=(1,.74,.44);l.shadow_soft_size=.10;o=bpy.data.objects.new('p',l);o.location=(c,-.34,2.42);bpy.context.collection.objects.link(o)
area((-4,-10,8.5),(0,0,3.6),6,420,(1,.86,.68));area((5,-9,8),(1,0,3),5,170,(.72,.82,1));area((0,-5,8.2),(0,0,5.2),7,120,(1,.88,.7),sy=2)
cam((0,-15.2,2.35),(0,0,2.35),36*15.2/13.35,shift=(0,.058));render(f'/root/w/r/out/lobby{"" if Q>.8 else "_t"}.png')
