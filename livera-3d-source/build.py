"""Start Bottle by Livera, dibangun dari pengukuran foto produk. 1 unit = jari-jari badan botol."""
import bpy,bmesh,math,os,json
import numpy as np, cv2
from scipy.spatial import cKDTree
OUT=os.path.dirname(os.path.abspath(__file__)); cam=json.load(open(OUT+'/cam.json'))
R=0.026   # jari-jari badan (m). Perkiraan dari volume 250 ml; ganti dengan ukuran asli
RIBS=60; GAP=.018
bpy.ops.wm.read_factory_settings(use_empty=True)
def arc(cx,cz,r,a0,a1,n=8): return [(cx+r*math.cos(math.radians(a)),cz+r*math.sin(math.radians(a))) for a in np.linspace(a0,a1,n)]
def catmull(P,n=4):
    P=np.array(P); o=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
        for t in np.linspace(0,1,n,endpoint=False): o.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    return o+[tuple(P[-1])]
BODY=[(5.235,.712),(5.15,.712),(5.11,.736),(5.077,.766),(5.01,.815),(4.942,.857),(4.874,.897),(4.806,.932),(4.738,.964),(4.67,.988),(4.60,1.0),(4.50,1.003),(4.35,1.0)]
shoulder=[(r,z) for z,r in catmull(BODY)]
walls=[(1.0,z) for z in(3.4,2.4,1.4,.6)]
CR=.20
bottom=arc(1-CR,CR,CR,0,-90,10)+[(.62,.0),(.5,.035),(.25,.06),(0,.065)]
shell=[(.70,5.40),(.70,5.315),(.795,5.31),(.803,5.295),(.795,5.275),(.735,5.25)]+shoulder+walls+bottom
def inset(p,g):
    P=np.array(p); T=np.gradient(P,axis=0); N=np.stack([T[:,1],-T[:,0]],1); N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
    return [(max(a[0]+n[0]*g,0),a[1]+n[1]*g) for a,n in zip(P,N)]
sh2=inset(shoulder+walls+bottom,GAP); sh2=[(r,max(z,GAP)) for r,z in sh2]; sh2[-1]=(0,sh2[-1][1])
juice=[(0,5.34),(.66,5.34),(.69,5.30)]+sh2
def lathe(name,prof,mat,seg,rfn=None,vz=None):
    me=bpy.data.meshes.new(name); bm=bmesh.new(); uv=bm.loops.layers.uv.new('UVMap'); L=[0]
    for a,b in zip(prof,prof[1:]): L.append(L[-1]+math.dist(a,b))
    v=[z/vz for _,z in prof] if vz else [1-l/L[-1] for l in L]; rings=[]
    for i,(r,z) in enumerate(prof):
        if r<1e-6: rings.append([bm.verts.new((0,0,z*R))]); continue
        rings.append([bm.verts.new(((rfn(r,z,t) if rfn else r)*R*math.sin(t),-(rfn(r,z,t) if rfn else r)*R*math.cos(t),z*R)) for t in (2*math.pi*k/seg-math.pi for k in range(seg))])
    for i,(A,B) in enumerate(zip(rings,rings[1:])):
        for k in range(seg):
            m=(k+1)%seg; a,b=k/seg,(k+1)/seg
            if len(A)==1: f=[(A[0],(a+b)/2,v[i]),(B[k],a,v[i+1]),(B[m],b,v[i+1])]
            elif len(B)==1: f=[(A[m],b,v[i]),(A[k],a,v[i]),(B[0],(a+b)/2,v[i+1])]
            else: f=[(A[m],b,v[i]),(A[k],a,v[i]),(B[k],a,v[i+1]),(B[m],b,v[i+1])]
            fc=bm.faces.new([x[0] for x in f])
            for lp,x in zip(fc.loops,f): lp[uv].uv=x[1:]
    bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); me.materials.append(mat)
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(42)); w=o.modifiers.new('wn','WEIGHTED_NORMAL'); w.keep_sharp=True; return o
def image(path,nc=False):
    im=bpy.data.images.load(path); im.pack()
    if nc: im.colorspace_settings.name='Non-Color'
    return im
def material(name,col=(1,1,1),rough=.5,tex=None,**kw):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough
    for k,v in kw.items(): b.inputs[k.replace('_',' ')].default_value=v
    if tex:
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=tex; nt.links.new(t.outputs[0],b.inputs['Base Color'])
        if tex.filepath.endswith('label.png'): nt.links.new(t.outputs[1],b.inputs['Alpha'])
    return m,nt,b
# ---------- tekstur jus + busa ----------
rng=np.random.default_rng(7); W,H=2048,1024; VZ=5.4
def noise(cx,cy):
    g=rng.random((cy+1,cx)); x=np.arange(W)*cx/W; y=np.arange(H)*cy/H; i=x.astype(int); j=y.astype(int); f=x-i; e=(y-j)[:,None]; f=f*f*(3-2*f); e=e*e*(3-2*e); k=(i+1)%cx
    return (g[j][:,i]*(1-f)+g[j][:,k]*f)*(1-e)+(g[j+1][:,i]*(1-f)+g[j+1][:,k]*f)*e
zz=(1-(np.arange(H)+.5)/H)*VZ; Z=zz[:,None]*np.ones((1,W)); sx=2*math.pi/W; sy=VZ/H
n=.5*noise(9,7)+.2*noise(34,30)+.3*noise(160,136)
deep,mid,lite=[np.array(c,float) for c in((240,116,0),(247,130,0),(253,146,4))]
t=np.clip((n-.5)*1.3+.45,0,1)[...,None]; col=np.where(t<.5,deep+(mid-deep)*t*2,mid+(lite-mid)*(t*2-1))
pulp=np.zeros((H,W),np.float32)
for _ in range(2600):
    x,y=rng.integers(W),rng.integers(H); cv2.ellipse(pulp,(int(x),int(y)),(int(rng.integers(1,6)),1),float(rng.uniform(0,180)),0,360,float(rng.uniform(.15,.6)),-1,cv2.LINE_AA)
for _ in range(70):
    x,y=rng.integers(W),rng.integers(H); cv2.ellipse(pulp,(int(x),int(y)),(int(rng.integers(6,13)),int(rng.integers(4,9))),float(rng.uniform(0,180)),0,360,float(rng.uniform(.12,.28)),-1,cv2.LINE_AA)
pulp=cv2.GaussianBlur(pulp,(0,0),.8)[...,None]; col=col+(np.array([255,186,90])-col)*pulp*.42
# busa: gelembung Voronoi, makin kecil ke atas
XX=np.arange(W)*sx; N=5200; pts=np.stack([rng.uniform(0,2*math.pi,N),rng.uniform(4.6,5.45,N)],1); pw=np.concatenate([pts+[k*2*math.pi,0] for k in(-1,0,1)])
d,_=cKDTree(pw*[1,.8]).query(np.stack([np.broadcast_to(XX,(H,W)).ravel(),Z.ravel()],1)*[1,.8],k=2); gap=(d[:,1]-d[:,0]).reshape(H,W)
wall=np.clip(1-gap/.013,0,1); core=np.clip(1-d[:,0].reshape(H,W)/.02,0,1)
edge=4.78+(noise(18,2)-.5)*.10+(noise(120,3)-.5)*.16; m=np.clip((Z-edge)/.20+(noise(260,160)-.5)*.5,0,1); m=(m*m*(3-2*m))[...,None]; up=np.clip((Z-4.85)/.4,0,1)[...,None]
foam=np.array([243,134,18])*(1-up)+np.array([240,158,72])*up; foam=foam+(np.array([255,224,178])-foam)*wall[...,None]*.8-np.array([4,22,30])*core[...,None]*.6
col=col*(1-m)+foam*m; cv2.imwrite(OUT+'/juice.jpg',np.clip(col,0,255).astype(np.uint8)[...,::-1],[1,90])
# ---------- embun: normal map yang bisa diulang ----------
T=1024; h=np.zeros((T,T),np.float32); occ=[]
for _ in range(1500):
    r=float(np.clip(rng.lognormal(1.05,.45),1.6,10)); x,y=rng.uniform(0,T,2)
    if any(min(abs(x-a),T-abs(x-a))**2+min(abs(y-b),T-abs(y-b))**2<(r+q+1.5)**2 for a,b,q in occ): continue
    occ.append((x,y,r)); s=int(r+2); ys,xs=np.mgrid[-s:s+1,-s:s+1]; iy,ix=int(y),int(x); q=np.clip(1-((xs-(x-ix))**2+(ys-(y-iy))**2)/r**2,0,None)
    h[(iy+ys)%T,(ix+xs)%T]=np.maximum(h[(iy+ys)%T,(ix+xs)%T],np.sqrt(q)*r*.55)
gx=(np.roll(h,-1,1)-np.roll(h,1,1))/2; gy=(np.roll(h,-1,0)-np.roll(h,1,0))/2; nn=np.stack([-gx,gy,np.ones_like(h)],-1); nn/=np.linalg.norm(nn,axis=-1,keepdims=True)
cv2.imwrite(OUT+'/dew.png',((nn*.5+.5)*255).round().astype(np.uint8)[...,::-1])
# ---------- objek ----------
Mj,_,_=material('Juice',rough=.42,tex=image(OUT+'/juice.jpg'),Specular_IOR_Level=0.0,Sheen_Weight=.3,Sheen_Roughness=.35,Sheen_Tint=(1,.62,.25,1))
Mc,_,_=material('CapPlastic',(.86,.853,.848),.42)
Ms,nt,b=material('ClearPET',(1,1,1),.03,Transmission_Weight=1.0,IOR=1.45)
ti=nt.nodes.new('ShaderNodeTexImage'); ti.image=image(OUT+'/dew.png',True); nm=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(ti.outputs[0],nm.inputs['Color']); nt.links.new(nm.outputs[0],b.inputs['Normal'])
Ml,_,_=material('LabelPrint',rough=.35,tex=image(OUT+'/label.png')); Ml.surface_render_method='BLENDED'
oj=lathe('Juice',juice,Mj,128,vz=VZ)
os_=lathe('Shell',shell,Ms,128)
for l in os_.data.uv_layers[0].data: l.uv=(l.uv[0]*3,l.uv[1]*3.4)
cap=[(.715,5.30),(.800,5.30),(.812,5.312),(.814,5.34),(.814,5.515),(.808,5.53),(.793,5.538),(.792,5.56),(.792,5.60),(.792,5.70),(.792,5.775),(.791,5.80),(.788,5.835)]+arc(.69,5.895,.10,-15,90,9)[2:]+[(.60,5.998),(.45,6.0),(0,6.0)]
def rib(r,z,t):
    a=min(1,max(0,(z-5.545)/.02))*min(1,max(0,(5.80-z)/.025)); c=.5+.5*math.cos(RIBS*t); return r-.022*a*(1-c**1.6)
oc=lathe('Cap',cap,Mc,RIBS*8,rfn=rib)
# label menempel di badan
me=bpy.data.meshes.new('Label'); bm=bmesh.new(); uv=bm.loops.layers.uv.new('UVMap'); n=48; ph=cam['phi']; yw=cam['yaw']; z0,z1=cam['zb'],cam['zt']
V=[[bm.verts.new((1.004*R*math.sin(yw-ph+2*ph*i/n),-1.004*R*math.cos(yw-ph+2*ph*i/n),z*R)) for i in range(n+1)] for z in(z0,z1)]
for i in range(n):
    f=bm.faces.new((V[0][i],V[0][i+1],V[1][i+1],V[1][i])); f.smooth=True
    for lp,q in zip(f.loops,((i,0),(i+1,0),(i+1,1),(i,1))): lp[uv].uv=(q[0]/n,q[1])
bm.to_mesh(me); bm.free(); ol=bpy.data.objects.new('Label',me); bpy.context.collection.objects.link(ol); me.materials.append(Ml)
root=bpy.data.objects.new('StartBottle_OrangeBoost',None); bpy.context.collection.objects.link(root); tot=0; dg=bpy.context.evaluated_depsgraph_get()
for o in(oj,os_,oc,ol):
    o.parent=root; q=o.evaluated_get(dg).to_mesh(); q.calc_loop_triangles(); tot+=len(q.loop_triangles)
P=np.array([x for x in juice if x[1]<=4.85]); P=P[np.argsort(P[:,1])]; vol=math.pi*np.trapezoid((P[:,0]+GAP-.02)**2,P[:,1])*(R*100)**3
print('tris',tot,'| diameter mm',2000*R,'tinggi mm',round(6000*R,1),'| volume s/d garis busa ml',round(vol))
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/start-bottle.blend')
bpy.ops.export_scene.gltf(filepath=OUT+'/start-bottle.glb',export_format='GLB',export_apply=True,export_image_format='AUTO',export_yup=True,export_tangents=False)
