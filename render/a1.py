import sys;sys.path.insert(0,'.')
from bl import *;import relief
def studio(p=1):
    world((.35,.33,.30),.55);area((-.9,1.3,1.7),(0,0,0),1.1,26*p,(1,.93,.82));area((1.4,.5,1.2),(0,0,0),.7,6*p,(1,.86,.68));area((.1,-1.5,1.0),(0,0,0),1.2,3.5*p,(.75,.85,1))
w=sys.argv[1]
if w=='frame':
    h,i=relief.frame();reset(1536,1536,64,True,6);studio();m=mat('gold',GOLD,.30,1,noise=.22,nscale=9,bump=.06);grid(h,i,m);cam((0,0,3),(0,0,0),ortho=1);render('/root/w/r/out/frame.png')
if w=='panel':
    h,i=relief.panel();reset(768,768,96,True,4);studio(.8);m=mat('pl',(.5,.5,.5),.55);grid(h,i,m);cam((0,0,3),(0,0,0),ortho=1);render('/root/w/r/out/panel.png')
if w=='velvet':
    h=relief.velvet();s=reset(1024,1024,64,False,5,.6);world((.3,.2,.2),.1);area((-1.1,.9,1.1),(0,0,0),.7,22,(1,.88,.76));area((1.3,.1,.7),(0,0,0),.4,3,(1,.5,.4));m=mat('v',(.23,.006,.022),.8,noise=.10,nscale=60,sheen=.55,spec=.12);m.node_tree.nodes['Principled BSDF'].inputs['Sheen Tint'].default_value=(1,.12,.16,1);m.node_tree.nodes['Principled BSDF'].inputs['Sheen Roughness'].default_value=.35;grid(np.tile(h,(1,3)),None,m,3.0);cam((0,0,3),(0,0,0),ortho=1);render('/root/w/r/out/velvet.png')
if w=='lamp':
    for lit in(0,1):
        reset(720,300,128,True,6,.7);world((.5,.42,.32),.8);area((0,-1.0,1.6),(0,0,.05),1.6,16,(1,.93,.84),sy=.25);area((0,-1.6,-.6),(0,0,.0),1.4,(9 if lit else 2),(1,.75,.4),sy=.3);area((1.2,-.8,.4),(0,0,0),.5,4,(1,.8,.55))
        b=mat('br',(1,.70,.32),.26,1);import math
        def cyl(a,c,r,m,n=48):
            a,c=Vector(a),Vector(c);d=(c-a).normalized();q=d.to_track_quat('Z','Y');V=[];
            for p in(a,c):
                for k in range(n): t=2*math.pi*k/n;V.append(tuple(p+q@Vector((r*math.cos(t),r*math.sin(t),0))))
            F=[(k,(k+1)%n,n+(k+1)%n,n+k) for k in range(n)]+[tuple(range(n))[::-1],tuple(range(n,2*n))];return obj('c',V,F,m)
        # абажур: півциліндр
        n=40;V=[];R=.075
        for x in(-.5,.5):
            for k in range(n+1): t=math.pi*(.0+1.0*k/n);V.append((x,-R*math.cos(t),R*math.sin(t)))
        F=[(k,k+1,n+2+k,n+1+k) for k in range(n)];o=obj('sh',V,F,b,smooth=True);md=o.modifiers.new('s','SOLIDIFY');md.thickness=.008
        for x in(-.5,.5):
            c=cyl((x-.006,0,.0),(x+.006,0,.0),R*.35,b);
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.018,location=(x*1.03,0,.0));bpy.context.object.data.materials.append(b)
        cyl((-.46,0,-.004),(.46,0,-.004),.022,mat('tube',(1,.86,.58),.4,emit=(26 if lit else .25)))
        # гусяча шия
        cv=bpy.data.curves.new('n','CURVE');cv.dimensions='3D';cv.bevel_depth=.014;cv.bevel_resolution=6;sp=cv.splines.new('BEZIER');sp.bezier_points.add(2)
        for bp,(co) in zip(sp.bezier_points,((0,.02,.07),(0,.10,.24),(0,.36,.20))): bp.co=co;bp.handle_left_type=bp.handle_right_type='AUTO'
        o=bpy.data.objects.new('n',cv);cv.materials.append(b);bpy.context.collection.objects.link(o)
        cyl((-.09,0,.075),(.09,0,.075),.017,b);bpy.ops.mesh.primitive_uv_sphere_add(radius=.026,location=(0,0,.09));bpy.context.object.data.materials.append(b)
        cam((0,-3,.42),(0,0,.075),ortho=1.2);render(f'/root/w/r/out/lamp{lit}.png')
