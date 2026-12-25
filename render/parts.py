from bl import *
import cv2
IMG='/home/claude/rizdviane-siaivo/public/img/'
def png(i,k=1):
    p=f'tex/{i}.png'
    import os
    if not os.path.exists(p): cv2.imwrite(p,cv2.imread(f'{IMG}{i}-1s.webp'))
    h,w=cv2.imread(p).shape[:2];return p,w/h
def tiled(name,path,scale,rough=.3,rpath=None,coat=0,bump=None):
    m=imgmat(name,path,rough,rpath,coat);n=m.node_tree;t=n.nodes.new('ShaderNodeTexCoord');k=n.nodes.new('ShaderNodeMapping');k.inputs['Scale'].default_value=(1/scale,1/scale,1/scale);n.links.new(t.outputs['Object'],k.inputs[0])
    for x in n.nodes:
        if x.type=='TEX_IMAGE': n.links.new(k.outputs[0],x.inputs[0])
    return m
def silk(col,axis='xz',scale=1.5,k=.10):
    """шовк на стіні: візерунок трохи світліший і гладший за тло; axis — які координати беремо"""
    m=mat('silk',col,.62);n=m.node_tree;b=n.nodes['Principled BSDF'];t=n.nodes.new('ShaderNodeTexCoord');s=n.nodes.new('ShaderNodeSeparateXYZ');c=n.nodes.new('ShaderNodeCombineXYZ');n.links.new(t.outputs['Object'],s.inputs[0])
    n.links.new(s.outputs[axis[0].upper()],c.inputs[0]);n.links.new(s.outputs['Z'],c.inputs[1]);q=n.nodes.new('ShaderNodeMapping');q.inputs['Scale'].default_value=(1/scale,)*3;n.links.new(c.outputs[0],q.inputs[0])
    i=n.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load('/root/w/r/tex/dam.png',check_existing=True);i.image.colorspace_settings.name='Non-Color';n.links.new(q.outputs[0],i.inputs[0])
    x=n.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.inputs[6].default_value=(*col,1);x.inputs[7].default_value=(*[min(1,v*1.35+.012) for v in col],1);n.links.new(i.outputs[0],x.inputs[0]);n.links.new(x.outputs[2],b.inputs['Base Color'])
    r=n.nodes.new('ShaderNodeMapRange');r.inputs[3].default_value=.7;r.inputs[4].default_value=.38;n.links.new(i.outputs[0],r.inputs[0]);n.links.new(r.outputs[0],b.inputs['Roughness']);return m
# профілі: (виступ, висота)
CORN=[(0,0),(.03,0),(.03,.05),(.07,.09),(.07,.12),(.10,.13),(.10,.20),(.16,.27),(.22,.31),(.22,.34),(.27,.35),(.27,.42),(.30,.44),(.30,.48),(0,.48)]
BASE=[(0,0),(.05,0),(.05,.17),(.035,.20),(.015,.24),(0,.24)]
RAIL=[(0,0),(.025,0),(.045,.025),(.045,.05),(.025,.075),(0,.075)]
def run(prof,a,b,out,m,z=0,k=1):
    a,b,o=Vector(a),Vector(b),Vector(out);V=[]
    for p in(a,b):
        for u,v in prof: V.append(tuple(p+o*u*k+Vector((0,0,z+v*k))))
    n=len(prof);return obj('run',V,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[tuple(range(n)),tuple(range(2*n-1,n-1,-1))],m)
def dent(a,b,out,z,m,s=.075,g=.06,d=.07):
    a,b,o=Vector(a),Vector(b),Vector(out);L=(b-a).length;t=(b-a).normalized();n=int(L/(s+g))
    for i in range(n): c=a+t*(i+.5)*(L/n)+o*(d/2)+Vector((0,0,z));sz=[abs(t[j])*s+abs(o[j])*d+(s*1.1 if j==2 else 0) for j in range(3)];box(c,sz,m)
def ringprof(c,w,h,prof,m,ux,uz,out):
    """рамка w×h навколо центра c із профілю (назовні від отвору, виступ)"""
    c,ux,uz,out=map(Vector,(c,ux,uz,out));V=[];n=len(prof)
    for sx,sz in((-1,-1),(1,-1),(1,1),(-1,1)):
        for u,v in prof: V.append(tuple(c+ux*sx*(w/2+u)+uz*sz*(h/2+u)+out*v))
    return obj('ring',V,[(k*n+i,k*n+i+1,((k+1)%4)*n+i+1,((k+1)%4)*n+i) for k in range(4) for i in range(n-1)],m)
GPROF=[(0,.012),(.012,.02),(.02,.02),(.035,.035),(.055,.028),(.08,.04),(.10,.062),(.115,.066),(.125,.055),(.125,0)]
PPROF=[(0,0),(.006,.018),(.02,.022),(.03,.012),(.045,.012),(.055,.02),(.065,.012),(.065,0)]
def painting(img,c,h,ux,out,gold,lampm=None,bulb=None,power=0,maxw=9):
    p,ar=png(img);w=h*ar
    if w>maxw: w,h=maxw,maxw/ar
    c,ux,out=map(Vector,(c,ux,out));uz=Vector((0,0,1));m=imgmat('p'+img,p,.5);q=[c+ux*a*w/2+uz*b*h/2+out*.014 for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]
    obj('pic',[tuple(v) for v in q],[(0,1,2,3)],m,uv=[(0,0),(1,0),(1,1),(0,1)]);ringprof(c,w,h,GPROF,gold,ux,uz,out)
    if lampm:
        t=c+uz*(h/2+.24)+out*.20;d=[abs(ux[j])*min(.5,w*.6)+abs(out[j])*.07+(.045 if j==2 else 0) for j in range(3)];box(t,d,lampm);d2=[v*.92 if j<2 else .01 for j,v in enumerate(d)];box(t-uz*.026,d2,bulb);d3=[.018 if j!=2 else .018 for j in range(3)];d3=[abs(ux[j])*.018+abs(out[j])*.2+(.018 if j==2 else 0) for j in range(3)];box(t-out*.1,d3,lampm)
        if power: spot(t+uz*.12+out*.55,c-uz*h*.12,power,78,(1,.80,.52),1,.06)
    return w,h
