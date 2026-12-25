import sys;sys.path.insert(0,'.')
from parts import *;from garland import Fir
name=sys.argv[1];Q=float(sys.argv[2]) if len(sys.argv)>2 else 1;SPP=int(sys.argv[3]) if len(sys.argv)>3 else 128
C={'lystivka':(.165,.012,.03),'palitra':(.010,.095,.070),'dekor':(.010,.045,.125),'symvoly':(.085,.028,.115)}[name]
P={'lystivka':['191f94a2','4105221c','32af7614','4313abbd','4105221c','4313abbd','191f94a2','32af7614'],'palitra':['a6a507ff','8950dcd1','2d80e1cb','4dec54e7','aaef849f','9aed5e1f','547714dd','9e1546bf'],'dekor':['f5033b53','25e048df','f4c9aa0b','2ec0f1fc','2a7301ce','aa681c76','8219f51a','a07aa24d'],'symvoly':['2942833b','5d8d473e','567b7d17','c29a496c','5d8d473e','c29a496c','2942833b','567b7d17']}[name]
W,D,H=11,13,5.4;reset(int(2400*Q),int(1040*Q),SPP,False,8,1.05);world((.02,.025,.05),.5)
white=mat('wh',(.74,.69,.60),.5);gold=mat('gold',GOLD,.28,1);brass=mat('brs',(.95,.62,.25),.25,1);bulb=mat('blb',(1,.78,.45),.4,emit=9);dado=mat('dd',tuple(v*.62 for v in C),.42)
oak=tiled('oak','tex/oak.png',2.6,.2,'tex/oak_r.png',.25)
x=W/2;obj('floor',[(-x,-2,0),(x,-2,0),(x,D,0),(-x,D,0)],[(0,1,2,3)],oak)
sx,sy=silk(C,'xz'),silk(C,'yz')
obj('end',[(-x,D,0),(x,D,0),(x,D,H),(-x,D,H)],[(0,1,2,3)],sx);obj('l',[(-x,-2,0),(-x,D,0),(-x,D,H),(-x,-2,H)],[(0,1,2,3)],sy);obj('r',[(x,-2,0),(x,-2,H),(x,D,H),(x,D,0)],[(0,1,2,3)],sy);obj('bk',[(-x,-2,0),(-x,-2,H),(x,-2,H),(x,-2,0)],[(0,1,2,3)],mat('b',tuple(v*.4 for v in C),.8))
# стеля зі скляним ліхтарем
lx,y0,y1=2.6,.5,D-2.2;zl=H+.75
for q in([(-x,-2),(x,-2),(x,y0),(-x,y0)],[(-x,y1),(x,y1),(x,D),(-x,D)],[(-x,y0),(-lx,y0),(-lx,y1),(-x,y1)],[(lx,y0),(x,y0),(x,y1),(lx,y1)]): obj('ce',[(*p,H) for p in q],[(0,1,2,3)],white)
for a,b in(((-lx,y0),(-lx,y1)),((lx,y0),(lx,y1)),((-lx,y0),(lx,y0)),((-lx,y1),(lx,y1))): obj('w',[(*a,H),(*b,H),(*b,zl),(*a,zl)],[(0,1,2,3)],white)
sky=mat('sky',(.16,.30,.62),.4,emit=1.5);obj('sky',[(-lx,y0,zl+.02),(lx,y0,zl+.02),(lx,y1,zl+.02),(-lx,y1,zl+.02)],[(0,1,2,3)],sky);area((0,(y0+y1)/2,zl-.05),(0,(y0+y1)/2,0),5,150,(.45,.62,1),sy=9)
for i in range(5): box((-lx+i*lx/2,(y0+y1)/2,zl),(.07,y1-y0,.07),white)
for i in range(12): box((0,y0+i*(y1-y0)/11,zl),(2*lx,.07,.07),white)
for a,b,o in(((-lx,y0,0),(-lx,y1,0),(-1,0,0)),((lx,y0,0),(lx,y1,0),(1,0,0)),((-lx,y1,0),(lx,y1,0),(0,1,0))): run([(0,0),(0,-.05),(.10,-.09),(.16,-.05),(.22,-.05),(.26,0)],a,b,o,white,H)
F=((( -x,-2,0),(-x,D,0),(1,0,0)),((x,-2,0),(x,D,0),(-1,0,0)),((-x,D,0),(x,D,0),(0,-1,0)))
for a,b,o in F:
    run(CORN,a,b,o,white,H-.48);dent(a,b,o,H-.31,white);run(BASE,a,b,o,dado,0);run(RAIL,a,b,o,gold,1.0,1);run([(0,0),(.008,0),(.008,.98),(0,.98)],a,b,o,dado,.02);run(RAIL,a,b,o,gold,H-.62,.7)
for s in(-1,1):
    for i in range(7): c=(s*x-s*.012,-1+i*2.0+.05,.60);ringprof(c,1.55,.44,PPROF,dado,(0,1,0),(0,0,1),(-s,0,0))
for i in range(5): ringprof((-x+1.1+i*2.2,D-.012,.60),1.75,.44,PPROF,dado,(1,0,0),(0,0,1),(0,-1,0))
ringprof((0,D-.005,2.95),6.4,3.0,[(a*1.5,b*1.4) for a,b in PPROF],gold,(1,0,0),(0,0,1),(0,-1,0))
for i,im in enumerate(P):
    s=-1 if i<4 else 1;y=2.6+(i%4)*2.75;painting(im,(s*x-s*.02,y,2.55),1.75,(0,-s,0),(-s,0,0),gold,brass,bulb,75,1.95)
# промені на торцеву стіну
for px in(-2,0,2): spot((px,D-2.6,H-.15),(px,D,2.7),150,70,(1,.80,.52),1,.1)
for px,py in((-3.6,2),(3.6,2),(-3.6,6),(3.6,6)): spot((px,py,H-.1),(px*.9,py,0),70,95,(1,.8,.55),1,.12)
f=Fir(22)
for k in range(3): f.swag((-3.6+k*2.4,D-.16,H-.72),(-3.6+(k+1)*2.4,D-.16,H-.72),.42,(0,-1,0),14,th=.13,dens=75)
for s in(-1,1):
    f.garland([(s*3.62,D-.14,H-.72),(s*3.6,D-.14,3.2),(s*3.62,D-.14,2.4)],(0,-1,0),th=.12,dens=75)
    for k in range(4): f.swag((s*x-s*.32,1.2+k*2.75,H-.55),(s*x-s*.32,1.2+(k+1)*2.75,H-.55),.34,(-s,0,0),12,th=.12,dens=55)
    f.tree(s*4.35,D-1.35,3.5,1.02);spot((s*3,D-5,H-.2),(s*4.3,D-1.3,1.6),260,42,(1,.85,.62),1,.1)
area((0,4,3.2),(0,4,H),4,70,(1,.8,.55),sy=8)
# лава
vel=mat('v',(.20,.012,.03) if name!='lystivka' else (.03,.07,.05),.75,sheen=.8)
b=box((0,7.6,.46),(2.6,.75,.14),vel);md=b.modifiers.new('b','BEVEL');md.width=.05;md.segments=4;box((0,7.6,.36),(2.5,.66,.06),gold)
for i in(-1,1):
    for j in(-1,1): box((i*1.15,7.6+j*.26,.17),(.05,.05,.34),gold)
cam((0,-.9,1.75),(0,D,1.75),23.5,shift=(0,.052));render(f'/root/w/r/out/hall_{name}{"" if Q>.8 else "_t"}.png')
