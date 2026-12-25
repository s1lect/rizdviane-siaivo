from bl import *
import random
def sprigmesh(name,m,L=.22,n=70,nl=.045,seed=0,flat=.0):
    """гілочка: голки з трикутників навколо стебла вздовж +Z"""
    R=random.Random(seed);V=[];F=[]
    for i in range(n):
        t=i/n;z=L*t;a=i*2.4+R.random();l=nl*(1-.45*t)*(.8+.4*R.random());up=.55+.5*t
        d=Vector((math.cos(a),math.sin(a)*(1-flat),up)).normalized();s=d.cross(Vector((0,0,1))).normalized()*.0016*2.2
        b=Vector((0,0,z));k=len(V);V+=[tuple(b-s),tuple(b+s),tuple(b+d*l*.6+s*.8),tuple(b+d*l),tuple(b+d*l*.6-s*.8)];F.append((k,k+1,k+2,k+3,k+4))
    k=len(V);r=.0035
    for z in(0,L): V+=[(r,0,z),(-r*.5,r*.87,z),(-r*.5,-r*.87,z)]
    F+=[(k,k+1,k+4,k+3),(k+1,k+2,k+5,k+4),(k+2,k,k+3,k+5)]
    me=bpy.data.meshes.new(name);me.from_pydata(V,[],F);me.materials.append(m);return me
class Fir:
    def __init__(s,warm=14):
        s.g=[mat(f'n{i}',c,.55,sheen=0) for i,c in enumerate([(.02,.085,.032),(.035,.13,.045),(.06,.17,.065)])]
        s.sp=[sprigmesh(f's{i}',s.g[i%3],seed=i) for i in range(6)]
        s.gold=mat('bg',(1,.62,.2),.16,1);s.red=mat('br',(.42,.008,.012),.12,.0,coat=1);s.ber=mat('ka',(.5,.01,.01),.2,coat=.6);s.li=mat('li',(1,.62,.25),.5,emit=warm)
        def ball(n,m,r,q=2): 
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=q,radius=r,location=(0,0,-99));o=bpy.context.object;me=o.data;me.materials.append(m);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));bpy.data.objects.remove(o);return me
        s.b=[ball('b1',s.gold,1,4),ball('b2',s.red,1,4)];s.k=ball('k',s.ber,1,2);s.l=ball('l',s.li,1,1);s.R=random.Random(7)
    def put(s,me,p,dirn=None,k=1.0):
        o=bpy.data.objects.new('i',me);o.location=p;o.scale=(k,k,k)
        if dirn is not None: o.rotation_mode='QUATERNION';o.rotation_quaternion=Vector(dirn).normalized().to_track_quat('Z','Y')
        bpy.context.collection.objects.link(o);return o
    def garland(s,pts,out,th=.13,dens=60,lights=9,balls=2.2,berry=5,ks=1.0):
        """pts: ламана; out: напрям від стіни"""
        pts=[Vector(p) for p in pts];out=Vector(out)
        for a,b in zip(pts,pts[1:]):
            L=(b-a).length;t=(b-a).normalized();side=t.cross(out).normalized()
            for i in range(int(dens*L*1.0)):
                q=a.lerp(b,s.R.random());w=s.R.uniform(-1,1)*1.35;d=t*s.R.choice((1,1,-1))*.8+out*(.25+.75*math.cos(w))*.9+side*math.sin(w)*1.1;s.put(s.R.choice(s.sp),q,d,ks*s.R.uniform(.7,1.15)*th/.13)
            def surf(): w=s.R.uniform(-1.25,1.25);return a.lerp(b,s.R.random())+(out*math.cos(w)+side*math.sin(w))*th*s.R.uniform(.75,1.05)
            for me,n,r in((s.l,lights,.011),):
                for i in range(int(n*L+s.R.random())): s.put(me,surf()+out*.02,None,r*ks)
            for i in range(int(balls*L+s.R.random())): s.put(s.R.choice(s.b),surf(),None,s.R.uniform(.035,.05)*ks)
            for i in range(int(berry*L+s.R.random())):
                c=surf()
                for j in range(5): s.put(s.k,c+Vector([s.R.uniform(-.03,.03)*ks for _ in range(3)]),None,.012*ks)
    def swag(s,a,b,drop,out,n=16,**k):
        a,b=Vector(a),Vector(b);s.garland([a.lerp(b,i/n)+Vector((0,0,-drop*(1-(2*i/n-1)**2))) for i in range(n+1)],out,**k)
    def tree(s,x,y,H=3.4,R0=1.15,lights=150,balls=60,face=(0,-1)):
        base=.35
        lev=int(H*9)
        for i in range(lev):
            t=(i+.5)/lev;z=base+t*(H-base);r=R0*(1-t)**.92+.05;n=max(4,int(15*(1-t)+4))
            for j in range(n):
                a=j*2*math.pi/n+i*1.3+s.R.random()*.25;d=Vector((math.cos(a),math.sin(a),-.22));q=s.R.uniform(.88,1.08)*r
                m=max(1,int(q/.11))
                for u in range(m):
                    p=Vector((x,y,z))+d*q*(u+.4)/m;
                    if (u+.4)/m<.3: continue
                    s.put(s.R.choice(s.sp),p,d+Vector((0,0,.32)),1.25)
                    for sg in(-1,1): e=Vector((math.cos(a+sg*.75),math.sin(a+sg*.75),.05));s.put(s.R.choice(s.sp),p,e,1.0*s.R.uniform(.75,1.05))
        def on(k=1.0): 
            t=1-math.sqrt(s.R.random()*.98);a=s.R.uniform(0,2*math.pi);r=(R0*(1-t)**.92+.05)*k;return Vector((x+r*math.cos(a),y+r*math.sin(a),base+t*(H-base)-.1*r))
        for i in range(lights): s.put(s.l,on(1.03),None,.013)
        for i in range(balls): s.put(s.R.choice(s.b),on(1.0),None,s.R.uniform(.045,.07))
        # восьмикутна зоря
        V=[(x,y-.05,H+.18),(x,y+.05,H+.18)];F=[]
        for i in range(16): a=i*math.pi/8;r=.26 if i%2==0 else .10;V.append((x+r*math.sin(a),y,H+.18+r*math.cos(a)))
        for i in range(16): F+=[(0,2+i,2+(i+1)%16),(1,2+(i+1)%16,2+i)]
        obj('zorya',V,F,mat('zz',(1,.62,.2),.25,1,emit=.6))
        obj('pot',[(x+r*math.cos(a*math.pi/12),y+r*math.sin(a*math.pi/12),z) for z,r in((0,.26),(.42,.34)) for a in range(24)],[(k,(k+1)%24,24+(k+1)%24,24+k) for k in range(24)],mat('pt',(.5,.3,.1),.3,1),smooth=True)
