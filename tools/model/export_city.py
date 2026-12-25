"""Ekspor kota mini untuk mesin WebGL: python export_city.py  ->  ../../assets/city/city.bin.gz + city.json (di dalam header)"""
import sys,json,gzip,struct,os; sys.path.insert(0,'.')
import kit
from kit import *
import numpy as np
from mathutils.bvhtree import BVHTree
G=['ground']; PIV={}
def grp(n,x=0,y=0,z=0): G[0]=n; PIV.setdefault(n,(x,y,z))
# --- versi ringan dari primitif ---
_link=kit.link
def link(bm,m,bev=0,smooth=False,seg=3):
    o=_link(bm,m,min(bev,.03),smooth,1); o['g']=G[0]; return o
kit.link=link
_ball=kit.ball
def ball(*a,**k): k['sub']=2; return _ball(*a,**k)
kit.ball=ball
def tube(pts,r,m,cyclic=False,res=12):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=1; c.use_fill_caps=True; c.resolution_u=1 if res==1 else 6
    s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for p,q in zip(s.bezier_points,pts): p.co=q; p.handle_left_type=p.handle_right_type='AUTO'
    s.use_cyclic_u=cyclic; o=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(o); o.matrix_world=S[-1].copy(); c.materials.append(m if not isinstance(m,str) else mat(m)); o['g']=G[0]; return o
kit.tube=tube
_cyl=kit.cyl
def cyl(x,y,z,r,h,m,seg=32,**k): return _cyl(x,y,z,r,h,m,min(seg,14),**k)
kit.cyl=cyl
_tor=kit.torus
def torus(*a,**k): k['seg']=22; return _tor(*a,**k)
kit.torus=torus
from kit import *
globals().update({n:getattr(kit,n) for n in('link','ball','tube','cyl','torus')})
reset(); random.seed(4); X,Y=11.5,7.6
riv=densify([(-7.2,2.0),(-4.6,1.55),(-2.6,.35),(-.6,.2),(1.3,-.75),(2.6,-2.3),(3.5,-4.8)]); trib=densify([(.7,5),(.9,2.6),(.35,1.1),(-.3,.25)])
W_=kit.WATER
_rib=kit.ribbon
_block=kit.block; _campus=kit.campus; _house=kit.house; _shop=kit.shop
def block(x,y,sx,sy,h,rows,cx,cy,r=0,m=PLASTER,wm='#93A6AC'):
    _block(x,y,sx,sy,h,rows,cx,cy,r,m,wm)
    with at(x,y,0,r+180): windows(sx,sy,h,rows,cx,wm,face='x'); windows(sx,sy,h,rows,cy,wm,face='y')
def campus(x,y,r=0,k=1):
    _campus(x,y,r,k)
    with at(x,y,0,r,k):
        with at(0,.1,0,180): windows(2.6,.9,1.0,3,11,'#7F9DA7',.1); windows(2.6,.9,1.0,3,3,'#7F9DA7',.1,face='y')
        with at(0,.1,0): windows(2.6,.9,1.0,3,3,'#7F9DA7',.1,face='y')
def house(x,y,r=0,k=1,wall=PLASTER,roof=TILE):
    _house(x,y,r,k,wall,roof)
    with at(x,y,0,r+180,k): box(-.2,-.352,.17,.24,.03,.18,'#7C949B',.005); box(.2,-.352,.17,.24,.03,.18,'#7C949B',.005); box(.476,0,.18,.03,.24,.18,'#7C949B',.005)
def shop(x,y,r=0,k=1,aw=GOLD,sign=INK,goods=True):
    _shop(x,y,r,k,aw,sign,goods)
    with at(x,y,0,r,k): box(-.25,.43,0,.22,.03,.55,WOOD,.005); box(.2,.43,.42,.4,.03,.26,'#7C949B',.005)
grp('ground'); slab(X,Y,[(riv,.95),(trib,.34)],trib_drop=True,step=.08)
road=densify([(-6.2,-1.9),(-3.4,-1.75),(-.6,-1.95),(1.2,-1.95),(3.1,-.9),(4.4,1.2),(4.6,4.4)]); road=[p for p in road if abs(p[0])<=X/2 and abs(p[1])<=Y/2]
bri=min(range(len(road)),key=lambda i:min((Vector(road[i])-Vector(q)).length for q in riv))
ribbon(road,.98,.0,PLASTER2,.03); ribbon(road,.8,.01,mat(ASPH,.85),.035)
for i in range(3,len(road)-5,9): ribbon(road[i:i+4],.035,.046,WHITE,.006)
c=Vector(road[bri]); d=(Vector(road[bri+2])-Vector(road[bri-2])).normalized(); a=math.degrees(math.atan2(d.y,d.x))
with at(c.x,c.y,0,a):
    box(0,0,-.12,2.1,1.0,.12,CONC,.02)
    for s in(-1,1): box(0,s*.48,.04,2.1,.05,.2,WHITE,.01)
    box(-.35,0,-.42,.12,.8,.32,CONC,.01); box(.35,0,-.42,.12,.8,.32,CONC,.01)
def near(p,k): return riverdist(p,riv[::4]+trib[::4])<k or riverdist(p,road[::3])<.62
META={'pick':[],'road':[[round(p[0],3),round(p[1],3)] for p in road[::3]],'trees':[],'lamps':[]}
def pick(n,kind,x,y,sx,sy,h): META['pick'].append(dict(n=n,k=kind,p=[x,y],s=[sx,sy,h]))
def st(q,n,name):
    i=min(range(len(riv)),key=lambda i:(Vector(riv[i])-Vector(q)).length); t=(Vector(riv[i+1])-Vector(riv[i-1])).normalized(); nn=Vector((-t.y,t.x))*-1; p=Vector(riv[i])+nn*.72
    grp('ground')
    with at(p.x,p.y):
        cyl(0,0,0,.09,.05,CONC); cyl(0,0,0,.028,1.02,'#DCE3E3'); box(0,-.03,.42,.2,.13,.27,WHITE,.02); box(0,-.1,.55,.12,.015,.08,INK,.004); box(0,.02,.9,.3,.2,.02,'#24424D',.004)
    grp(n,p.x,p.y,1.16)
    with at(p.x,p.y): torus(0,0,1.16,.15,.035,GOLD,rx=90); ball(0,0,1.16,.065,GOLD)
    pick(n,'station',p.x,p.y,.55,.55,1.5); return i
i1=st((-3.6,.95),'ring0','ANK-1'); i2=st((.6,-.35),'ring1','ANK-2')
META['flow']=[[round(p[0],3),round(p[1],3)] for p in riv[i1:i2:4]]; META['river']=[[round(p[0],3),round(p[1],3)] for p in riv[::5]]
def H(i,x,y,r,k,w,rf): n=f'house{i}'; grp(n,x,y); house(x,y,r,k,w,rf); pick(n,'house',x,y,1.1,.9,.95)
hs=[(-4.9,3.05,4,PLASTER,TILE),(-3.7,2.75,-6,WHITE,'#A9452A'),(-2.55,2.95,3,PLASTER,'#8E4A35'),(-1.4,2.75,-3,'#E9DCC4',TILE),(-.55,1.75,8,WHITE,'#A9452A'),(-1.75,1.75,-4,PLASTER,TILE),(-2.9,1.75,-20,'#DCE5E4','#8E4A35'),(.75,-3.0,0,WHITE,TILE)]
for i,(x,y,r,w,rf) in enumerate(hs): H(i,x,y,r,.92,w,rf)
for i,(x,aw) in enumerate([(-4.7,GOLD),(-3.35,TILE),(-2.0,'#1D7C93'),(-.65,LEAF)]):
    n=f'shop{i}'; y=-2.92; grp(n,x,y); shop(x,y,0,.98,aw,INK); pick(n,'shop',x,y-.1,1.15,1.1,1.15)
grp('campus',2.35,2.55); campus(2.35,2.55,0,.92); pick('campus','campus',2.35,2.5,2.4,1.5,1.45)
for i,b in enumerate([(-4.95,-.35,.95,.95,1.7,5,3,3),(-3.75,-.75,.8,.7,1.15,3,3,2),(-2.55,-.95,.75,.6,.8,2,3,2),(4.85,-1.95,1.05,1.0,2.0,6,3,3,4),(4.7,-3.2,.95,.75,.85,2,3,2,0),(5.25,-.7,.7,.7,1.5,4,2,2)]):
    n=f'tower{i}'; grp(n,b[0],b[1]); block(*b); pick(n,'tower',b[0],b[1],b[2],b[3],b[4]+.15)
grp('ground')
pl=[(-5.3,-1.2),(-3.1,-1.17),(-.9,-1.3)]
for x,y in pl: pole(x,y,90)
for a_,b_ in zip(pl,pl[1:]):
    for o in(-.2,0,.2): tube([(a_[0],a_[1]+o,1.42),((a_[0]+b_[0])/2,(a_[1]+b_[1])/2+o,1.24),(b_[0],b_[1]+o,1.42)],.007,INK)
for x,y in [(-4.3,-2.32),(-1.35,-2.45),(2.75,-1.75),(3.35,.35),(5.15,1.6),(5.25,3.3)]:
    cyl(x,y,0,.022,.85,INK); box(x,y,.85,.16,.16,.05,INK,.01); META['lamps'].append([x,y,.84])
# pohon: 2 geometri, banyak instans
random.seed(4); built=[h[:2] for h in hs]+[(-4.95,-.35),(-3.75,-.75),(-2.55,-.95),(4.85,-1.95),(4.7,-3.2),(5.25,-.7),(-4.7,-2.9),(-3.35,-2.95),(-2,-2.95),(-.65,-2.95),(1.3,2.5),(2.3,2.5),(3.4,2.5),(2.3,1.7),(4.0,2.0)]+pl
pts=[]
for _ in range(4000):
    p=(random.uniform(-X/2+.2,X/2-.2),random.uniform(-Y/2+.2,Y/2-.2))
    if near(p,.78) or any((Vector(p)-Vector(b)).length<.8 for b in built) or any((Vector(p)-Vector(b)).length<.36 for b in pts) or any((Vector(p)-Vector(b[:2])).length<.3 for b in META['lamps']): continue
    pts.append(p); META['trees'].append([round(p[0],3),round(p[1],3),round(random.uniform(.8,1.25),2),random.randint(0,1),round(random.uniform(0,6.28),2)])
    if len(pts)>=58: break
grp('tree0'); tree(0,0,0,1,LEAF); grp('tree1'); tree(.01,.02,0,1,LEAF2)
grp('bike'); bike(0,0,.045,0,.78,'#FF00FF',False)
# ikan & burung
grp('fish'); ball(0,0,0,.1,GOLD,1.7,.6,.75); poly([(-.13,0,0),(-.3,0,.1),(-.3,0,-.1),(-.13,.02,0),(-.3,.02,.1),(-.3,.02,-.1)],[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)],TILE,0)
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
def srgb(c): return [max(0,min(255,round(255*(x*12.92 if x<=.0031308 else 1.055*x**(1/2.4)-.055)))) for x in c[:3]]
GLASS={k for k in('#93A6AC','#7F9DA7','#7C949B','#6E94A2','#2B4650')}; WATERC=srgb(lin(W_))
buf={}
for o in list(bpy.data.objects):
    if 'g' not in o: continue
    e=o.evaluated_get(dg); me=e.to_mesh()
    if not me or not me.polygons: continue
    me.calc_loop_triangles(); M4=o.matrix_world; N3=M4.to_3x3().inverted().transposed(); col=srgb(o.active_material.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value); g=o['g']
    if col==WATERC and g=='ground': g='water'
    glass=1 if any(col==srgb(lin(h)) for h in GLASS) else 0
    flip=M4.determinant()<0; cn=me.corner_normals; vs=[M4@v.co for v in me.vertices]; L=buf.setdefault(g,[[],[],[],[]])
    for t in me.loop_triangles:
        ls=list(t.loops)[::-1] if flip else t.loops
        for li in ls:
            v=vs[me.loops[li].vertex_index]; n=(N3@Vector(cn[li].vector)).normalized(); L[0].append(v[:]); L[1].append(n[:]); L[2].append(col+[glass*255])
# AO per verteks
V=[];F=[]
for g,L in buf.items():
    if g in('bike','fish','tree0','tree1','water') or g.startswith('ring'): continue
    b=len(V); V+=L[0]; F+=[(b+i,b+i+1,b+i+2) for i in range(0,len(L[0]),3)]
for t in META['trees']:   # pohon ikut menaungi tanah: kerucut sederhana
    b=len(V); r=.24*t[2]; z=.36*t[2]; V+=[(t[0]+r,t[1],z),(t[0]-r,t[1],z),(t[0],t[1]+r,z),(t[0],t[1]-r,z),(t[0],t[1],z+r)]; F+=[(b,b+2,b+1),(b,b+1,b+3)]
bv=BVHTree.FromPolygons(V,F); rnd=random.Random(1); dirs=[]
for i in range(20):
    z=math.sqrt((i+.5)/20); a=i*2.399963; r=math.sqrt(1-z*z); dirs.append((r*math.cos(a),r*math.sin(a),z))
def ao(p,n):
    n=Vector(n); t=n.orthogonal().normalized(); b=n.cross(t); p=Vector(p)+n*.012; h=0
    for d in dirs:
        r=bv.ray_cast(p,t*d[0]+b*d[1]+n*d[2],1.1)
        if r[0]: h+=1-r[3]/1.1*.7
    return 1-min(.72,h/20*.95)
head={'meta':META,'g':[]}; out=b''
tot=0
for g in sorted(buf):
    P,N,C,_=buf[g]; pv=PIV.get(g,(0,0,0)); uniq={}; idx=[]; vv=[]
    for p,n,cc in zip(P,N,C):
        k=(round(p[0],3),round(p[1],3),round(p[2],3),round(n[0],1),round(n[1],1),round(n[2],1),*cc)
        if k not in uniq: uniq[k]=len(vv); vv.append((p,n,cc))
        idx.append(uniq[k])
    cache={}; pos=[];nor=[];cl=[]
    for p,n,cc in vv:
        if g in('water','bike','fish') or g.startswith('ring'): a=1
        else:
            k=(round(p[0],2),round(p[1],2),round(p[2],2),round(n[0],1),round(n[1],1),round(n[2],1))
            if k not in cache: cache[k]=ao(p,n) if not g.startswith('tree') else .72+.28*min(1,max(0,p[2]-.1)/.4)
            a=cache[k]
        q=(p[0]-pv[0],p[2]-pv[2],-(p[1]-pv[1])); pos.append(q); nor.append((n[0],n[2],-n[1])); cl.append(cc[:3]+[cc[3]//255*128+round(a*127)])
    pos=np.array(pos,'f4'); s=float(np.abs(pos).max()); ps=np.round(pos/s*32767).astype('<i2'); ps=np.c_[ps,np.zeros(len(ps),'<i2')]; ns=np.round(np.array(nor)*127).astype('i1'); ns=np.c_[ns,np.zeros(len(ns),'i1')]; cs=np.array(cl,'u1'); ix=np.array(idx,'<u2' if len(pos)<65536 else '<u4')
    e=dict(n=g,p=[round(x,4) for x in(pv[0],pv[2],-pv[1])],s=s,v=len(pos),i=len(ix),w=ix.itemsize); head['g'].append(e); tot+=len(pos)
    for ar in(ps.astype('<i2'),ns,cs,ix):
        b=ar.tobytes(); out+=b+b'\0'*(-len(b)%4)
    print(g,len(pos),len(ix)//3)
h=json.dumps(head,separators=(',',':')).encode(); h+=b' '*(-len(h)%4); data=struct.pack('<I',len(h))+h+out
D='/home/claude/portfoliofinal/assets/city'; os.makedirs(D,exist_ok=True); open(D+'/city.bin.gz','wb').write(gzip.compress(data,9)); print('verts',tot,'raw',len(data)//1024,'gz',os.path.getsize(D+'/city.bin.gz')//1024)
