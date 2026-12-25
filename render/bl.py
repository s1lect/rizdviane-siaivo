import bpy,numpy as np,math
from mathutils import Vector
def reset(w,h,spp=96,transparent=False,bounces=8,exp=0,look='AgX - Medium High Contrast'):
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=True;c.adaptive_threshold=.04;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.max_bounces=bounces;c.diffuse_bounces=min(5,bounces);c.glossy_bounces=4;c.sample_clamp_indirect=6;c.caustics_reflective=c.caustics_refractive=False
    s.render.resolution_x=w;s.render.resolution_y=h;s.render.film_transparent=transparent;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA' if transparent else 'RGB';s.view_settings.view_transform='AgX'
    try: s.view_settings.look=look
    except Exception as e: print(e)
    s.view_settings.exposure=exp;s.render.threads_mode='AUTO';return s
def world(col=(.05,.05,.05),st=1):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground');b.inputs[0].default_value=(*col,1);b.inputs[1].default_value=st;return w
def mat(name,col,rough=.5,metal=0,noise=0,nscale=30,bump=0,emit=0,spec=.5,coat=0,sheen=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree;b=n.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;b.inputs['Specular IOR Level'].default_value=spec;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.12;b.inputs['Sheen Weight'].default_value=sheen
    if emit: b.inputs['Emission Color'].default_value=(*col,1);b.inputs['Emission Strength'].default_value=emit
    if noise or bump:
        t=n.nodes.new('ShaderNodeTexCoord');z=n.nodes.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=nscale;z.inputs['Detail'].default_value=6;n.links.new(t.outputs['Object'],z.inputs['Vector'])
        if noise:
            r=n.nodes.new('ShaderNodeMix');r.data_type='RGBA';r.inputs[6].default_value=(*[c*(1-noise) for c in col],1);r.inputs[7].default_value=(*[min(1,c*(1+noise)) for c in col],1);n.links.new(z.outputs[0],r.inputs[0]);n.links.new(r.outputs[2],b.inputs['Base Color'])
        if bump:
            u=n.nodes.new('ShaderNodeBump');u.inputs['Strength'].default_value=bump;u.inputs['Distance'].default_value=.01;n.links.new(z.outputs[0],u.inputs['Height']);n.links.new(u.outputs[0],b.inputs['Normal'])
    return m
def imgmat(name,path,rough=.4,rpath=None,coat=0,emit=0,mul=1):
    m=mat(name,(1,1,1),rough,coat=coat);n=m.node_tree;b=n.nodes['Principled BSDF'];i=n.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(path);n.links.new(i.outputs[0],b.inputs['Base Color'])
    if emit: n.links.new(i.outputs[0],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=emit
    if rpath: r=n.nodes.new('ShaderNodeTexImage');r.image=bpy.data.images.load(rpath);r.image.colorspace_settings.name='Non-Color';n.links.new(r.outputs[0],b.inputs['Roughness'])
    return m
def obj(name,V,F,m,uv=None,smooth=False):
    me=bpy.data.meshes.new(name);me.from_pydata(V,[],F);me.update()
    if uv is not None:
        l=me.uv_layers.new();li=np.zeros(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',li);l.data.foreach_set('uv',np.asarray(uv,np.float32)[li].ravel())
    if smooth: me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool))
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
    if m: me.materials.append(m)
    return o
def grid(h,mask,m,S=1.0):
    H,W=h.shape;k=S/max(H,W);yy,xx=np.mgrid[0:H,0:W];V=np.stack([(xx-W/2)*k,(H/2-yy)*k,h*k],-1).reshape(-1,3).astype(np.float32)
    a=(yy[:-1,:-1]*W+xx[:-1,:-1]);q=np.stack([a,a+W,a+W+1,a+1],-1)
    if mask is not None: ok=mask[:-1,:-1]&mask[1:,:-1]&mask[:-1,1:]&mask[1:,1:];q=q[ok]
    q=q.reshape(-1,4).astype(np.int32);me=bpy.data.meshes.new('g');me.vertices.add(len(V));me.vertices.foreach_set('co',V.ravel());me.loops.add(q.size);me.loops.foreach_set('vertex_index',q.ravel());me.polygons.add(len(q));me.polygons.foreach_set('loop_start',np.arange(0,q.size,4,dtype=np.int32));me.polygons.foreach_set('use_smooth',np.ones(len(q),bool));me.update(calc_edges=True);me.materials.append(m);o=bpy.data.objects.new('g',me);bpy.context.collection.objects.link(o);return o
def area(loc,tgt,size,power,col=(1,1,1),sy=None):
    l=bpy.data.lights.new('a','AREA');l.energy=power;l.color=col;l.size=size
    if sy: l.shape='RECTANGLE';l.size_y=sy
    o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();bpy.context.collection.objects.link(o);return o
def spot(loc,tgt,power,ang=60,col=(1,.85,.6),blend=.8,r=.05):
    l=bpy.data.lights.new('s','SPOT');l.energy=power;l.color=col;l.spot_size=math.radians(ang);l.spot_blend=blend;l.shadow_soft_size=r;o=bpy.data.objects.new('s',l);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();bpy.context.collection.objects.link(o);return o
def cam(loc,tgt,lens=35,ortho=None,shift=(0,0)):
    c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if ortho: c.type='ORTHO';c.ortho_scale=ortho
    c.lens=lens;c.shift_x,c.shift_y=shift;c.clip_end=200;bpy.context.collection.objects.link(o);bpy.context.scene.camera=o;return o
def render(p): bpy.context.scene.render.filepath=p;bpy.ops.render.render(write_still=True)
def box(c,s,m,name='b'):
    x,y,z=c;a,b,d=[v/2 for v in s];V=[(x+i*a,y+j*b,z+k*d) for i in(-1,1) for j in(-1,1) for k in(-1,1)];return obj(name,V,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m)
GOLD=(1.0,.66,.26)
