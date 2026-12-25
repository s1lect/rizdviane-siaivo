import sys;sys.path.insert(0,'.')
from parts import *
w=sys.argv[1];g=(.5,.5,.5)
if w=='cornice':
    U=.135*8;reset(1080,520,96,True,4);world((.9,.9,1),.25);area((-.5,-1.6,2.2),(0,0,.3),3,70,(1,.95,.86));area((0,-2,-.8),(0,0,.3),3,12,(1,.8,.6));m=mat('w',(.78,.74,.66),.5)
    run(CORN,(-3,0,0),(3,0,0),(0,-1,0),m);n=46
    for i in range(n): box(((i-n/2+.5)*.135,-.035-.10,.165),(.078,.075,.075),m)
    # намистини під карнизом
    for i in range(92): bpy.ops.mesh.primitive_uv_sphere_add(radius=.024,segments=16,ring_count=10,location=((i-46+.5)*.0675,-.035,.028)) ;bpy.context.object.data.materials.append(m)
    cam((0,-5,.24),(0,0,.24),ortho=U);render('out/cornice.png')
if w=='dado':
    reset(1140,630,96,True,4);world((1,1,1),.30);area((-1.2,-2,2.6),(0,0,.4),1.6,75);m=mat('w',g,.5)
    obj('b',[(-3,0,0),(3,0,0),(3,0,1.05),(-3,0,1.05)],[(0,1,2,3)],m);run(BASE,(-3,0,0),(3,0,0),(0,-1,0),m)
    for i in(-1,0,1): ringprof((i*1.9,-.0,.60),1.52,.46,[(a*1.3,b*1.5) for a,b in PPROF],m,(1,0,0),(0,0,1),(0,-1,0))
    cam((0,-5,.525),(0,0,.525),ortho=1.9);render('out/dado.png')
if w=='rail':
    reset(400,60,64,True,4);world((.5,.42,.3),.5);area((0,-1.5,1.6),(0,0,0),3,40,(1,.93,.82));area((0,-1.5,-1),(0,0,0),3,8,(1,.7,.4));run(RAIL,(-3,0,-.0375),(3,0,-.0375),(0,-1,0),mat('g',GOLD,.3,1));cam((0,-5,0),(0,0,0),ortho=.5);render('out/rail.png')
if w=='floor':
    reset(2000,380,96,False,5,.9);world((.10,.09,.08),.5);oak=tiled('oak','tex/oak.png',2.0,.2,'tex/oak_r.png',.25);obj('f',[(-14,-9,0),(14,-9,0),(14,0,0),(-14,0,0)],[(0,1,2,3)],oak)
    obj('w',[(-14,0,0),(14,0,0),(14,0,5),(-14,0,5)],[(0,1,2,3)],mat('k',(.05,.04,.035),.6))
    for x in(-6,-3,0,3,6): spot((x,-1.2,4.4),(x,0,2.2),320,60,(1,.8,.52),1,.1);spot((x,-1.6,4.4),(x,-1.5,0),110,70,(1,.8,.55),1,.1)
    cam((0,-7.4,1.9),(0,-1.9,0),30);render('out/floor.png')
