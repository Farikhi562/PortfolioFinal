import bpy, bmesh, math, random
from mathutils import Matrix, Vector
S=[Matrix.Identity(4)]
class at:
    def __init__(s,x=0,y=0,z=0,r=0,k=1,rx=0,ry=0): s.m=Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(r),4,'Z')@Matrix.Rotation(math.radians(ry),4,'Y')@Matrix.Rotation(math.radians(rx),4,'X')@Matrix.Scale(k,4)
    def __enter__(s): S.append(S[-1]@s.m)
    def __exit__(s,*a): S.pop()
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); S[:]=[Matrix.Identity(4)]; M.clear()
M={}
def lin(h):
    h=h.lstrip('#'); v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return [(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in v]+[1]
def mat(c,rough=.62,metal=0,emit=0,trans=0,coat=0,noise=0):
    k=(c,rough,metal,emit,trans,coat,noise)
    if k in M: return M[k]
    m=bpy.data.materials.new(str(k)); m.use_nodes=True; n=m.node_tree.nodes; b=n.get('Principled BSDF')
    b.inputs['Base Color'].default_value=lin(c); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if coat: b.inputs['Coat Weight'].default_value=coat
    if trans: b.inputs['Transmission Weight'].default_value=trans
    if emit: b.inputs['Emission Color'].default_value=lin(c); b.inputs['Emission Strength'].default_value=emit
    if noise:
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=noise; t.inputs['Detail'].default_value=6
        bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.18; bp.inputs['Distance'].default_value=.03
        m.node_tree.links.new(t.outputs['Fac'],bp.inputs['Height']); m.node_tree.links.new(bp.outputs['Normal'],b.inputs['Normal'])
    M[k]=m; return m
def link(bm,m,bev=0,smooth=False,seg=3):
    me=bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('o',me); bpy.context.collection.objects.link(o)
    o.matrix_world=S[-1].copy(); me.materials.append(m if not isinstance(m,str) else mat(m))
    if smooth:
        for p in me.polygons: p.use_smooth=True
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg; b.limit_method='ANGLE'; b.harden_normals=False
        for p in me.polygons: p.use_smooth=True
        try: me.set_sharp_from_angle(angle=math.radians(40))
        except Exception: pass
        w=o.modifiers.new('w','WEIGHTED_NORMAL'); w.keep_sharp=True
    return o
def box(x,y,z,sx,sy,sz,m,bev=.02,r=0):
    """z = dasar"""
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(sx,sy,sz),verts=bm.verts)
    bmesh.ops.transform(bm,matrix=Matrix.Translation((x,y,z+sz/2))@Matrix.Rotation(math.radians(r),4,'Z'),verts=bm.verts)
    return link(bm,m,bev)
def cyl(x,y,z,r,h,m,seg=32,r2=None,bev=0,rx=0,ry=0):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=h)
    bmesh.ops.transform(bm,matrix=Matrix.Translation((x,y,z+(h/2 if not(rx or ry) else 0)))@Matrix.Rotation(math.radians(ry),4,'Y')@Matrix.Rotation(math.radians(rx),4,'X'),verts=bm.verts)
    o=link(bm,m,bev or .004); return o
def ball(x,y,z,r,m,sx=1,sy=1,sz=1,sub=4):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r); bmesh.ops.scale(bm,vec=(sx,sy,sz),verts=bm.verts)
    bmesh.ops.translate(bm,vec=(x,y,z),verts=bm.verts); return link(bm,m,0,True)
def torus(x,y,z,R,r,m,rx=0,ry=0,rz=0,seg=40):
    bm=bmesh.new(); g=[]
    for i in range(seg):
        a=2*math.pi*i/seg; ring=[]
        for j in range(12):
            b=2*math.pi*j/12; ring.append(bm.verts.new(((R+r*math.cos(b))*math.cos(a),(R+r*math.cos(b))*math.sin(a),r*math.sin(b))))
        g.append(ring)
    for i in range(seg):
        for j in range(12): bm.faces.new((g[i][j],g[(i+1)%seg][j],g[(i+1)%seg][(j+1)%12],g[i][(j+1)%12]))
    bmesh.ops.transform(bm,matrix=Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(rz),4,'Z')@Matrix.Rotation(math.radians(ry),4,'Y')@Matrix.Rotation(math.radians(rx),4,'X'),verts=bm.verts)
    return link(bm,m,0,True)
def poly(verts,faces,m,bev=.01):
    bm=bmesh.new(); vs=[bm.verts.new(v) for v in verts]
    for f in faces: bm.faces.new([vs[i] for i in f])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return link(bm,m,bev)
def tube(pts,r,m,cyclic=False,res=12):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=4; c.use_fill_caps=True; c.resolution_u=res
    s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for p,q in zip(s.bezier_points,pts): p.co=q; p.handle_left_type=p.handle_right_type='AUTO'
    s.use_cyclic_u=cyclic; o=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(o); o.matrix_world=S[-1].copy(); c.materials.append(m if not isinstance(m,str) else mat(m)); return o
def ribbon(pts,w,z,m,th=.03):
    """pita datar mengikuti titik 2D"""
    L=[];R=[]
    for i,p in enumerate(pts):
        a=Vector(pts[max(0,i-1)]);b=Vector(pts[min(len(pts)-1,i+1)]);t=(b-a).normalized();n=Vector((-t.y,t.x));p=Vector(p)
        L.append(p+n*w/2);R.append(p-n*w/2)
    bm=bmesh.new(); T=[(bm.verts.new((*l,z+th)),bm.verts.new((*r,z+th)),bm.verts.new((*l,z)),bm.verts.new((*r,z))) for l,r in zip(L,R)]
    for a,b in zip(T,T[1:]):
        bm.faces.new((a[0],a[1],b[1],b[0]));bm.faces.new((a[0],b[0],b[2],a[2]));bm.faces.new((a[1],a[3],b[3],b[1]))
    bm.faces.new((T[0][0],T[0][2],T[0][3],T[0][1]));bm.faces.new((T[-1][0],T[-1][1],T[-1][3],T[-1][2]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return link(bm,m,0)
def text(s,x,y,z,size,m,rx=90,rz=0,ext=.012,font=None):
    c=bpy.data.curves.new('f','FONT'); c.body=s; c.size=size; c.extrude=ext; c.align_x='CENTER'; c.align_y='CENTER'
    if font: c.font=bpy.data.fonts.load(font,check_existing=True)
    o=bpy.data.objects.new('f',c); bpy.context.collection.objects.link(o)
    o.matrix_world=S[-1]@Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(rz),4,'Z')@Matrix.Rotation(math.radians(rx),4,'X'); c.materials.append(m if not isinstance(m,str) else mat(m)); return o

# ---------- palet maket ----------
PLASTER='#E8EBE7'; PLASTER2='#D5DBD8'; CONC='#B9C2C1'; ASPH='#5C6A70'; INK='#1B3038'; WATER='#0E6F86'; WDEEP='#0A4C60'
GOLD='#F0A30A'; TILE='#BC5233'; LEAF='#4F8A5B'; LEAF2='#6FA36A'; GRASS='#B7CBAE'; GREEN='#1E8A54'; WOOD='#A9764A'; SKIN='#A86F4B'; WHITE='#F6F7F5'

# ---------- objek ----------
def tree(x,y,z=0,k=1,m=LEAF):
    with at(x,y,z,k=k):
        cyl(0,0,0,.035,.3,WOOD,12); 
        rnd=random.Random(int(x*91+y*37))
        for i in range(4): ball(rnd.uniform(-.1,.1),rnd.uniform(-.1,.1),.36+rnd.uniform(-.05,.14),rnd.uniform(.12,.19),mat(m,.8,noise=30),sub=3)
def windows(sx,sy,h,rows,cols,m=INK,z0=.18,face='x'):
    for r in range(rows):
        for c in range(cols):
            zz=z0+r*(h-z0)/rows; 
            if face=='x':
                w=sx/cols; box(-sx/2+w*(c+.5),-sy/2,zz,w*.55,.03,(h-z0)/rows*.55,mat(m,.25),.004)
            else:
                w=sy/cols; box(sx/2,-sy/2+w*(c+.5),zz,.03,w*.55,(h-z0)/rows*.55,mat(m,.25),.004)
def block(x,y,sx,sy,h,rows,cx,cy,r=0,m=PLASTER,wm='#93A6AC'):
    with at(x,y,0,r):
        box(0,0,0,sx,sy,h,mat(m,.75,noise=18),.02); windows(sx,sy,h,rows,cx,wm,face='x'); windows(sx,sy,h,rows,cy,wm,face='y')
        box(0,0,h,sx*.94,sy*.94,.035,m,.01); box(sx*.18,sy*.12,h+.03,sx*.25,sy*.28,.12,PLASTER2,.01)
def gable(sx,sy,z,h,m,over=.08):
    a,b=sx/2+over,sy/2+over; t=.045
    V=[(-a,-b,z),(a,-b,z),(a,b,z),(-a,b,z),(-a,0,z+h),(a,0,z+h)]
    V+= [(v[0],v[1],v[2]+t) for v in V]
    F=[(0,1,5,4),(3,4,5,2),(6,10,11,7),(9,8,11,10),(0,6,7,1),(3,2,8,9),(0,4,10,6),(4,3,9,10),(1,7,11,5),(5,11,8,2)]
    poly(V,F,m,.008)
    # alur genteng
    n=int(sx/.11)
    for i in range(n+1):
        xx=-a+2*a*i/n
        for s in (-1,1): tube([(xx,s*b,z+t+.005),(xx,0,z+h+t+.005)],.012,m,res=1)
    tube([(-a,0,z+h+t+.01),(a,0,z+h+t+.01)],.028,m,res=1)
def house(x,y,r=0,k=1,wall=PLASTER,roof=TILE):
    with at(x,y,0,r,k):
        box(0,0,0,.95,.7,.5,mat(wall,.8,noise=18),.012)
        poly([(-.475,-.35,.5),(-.475,.35,.5),(-.475,0,.79),(.475,-.35,.5),(.475,.35,.5),(.475,0,.79)],[(0,1,2),(3,5,4),(0,2,5,3),(1,4,5,2),(0,3,4,1)],wall,.004)
        gable(.95,.7,.49,.3,mat(roof,.7))
        box(-.2,-.352,0,.17,.03,.34,WOOD,.005); box(.18,-.352,.17,.26,.03,.18,mat('#7C949B',.25),.005); box(.476,.0,.18,.03,.24,.18,mat('#7C949B',.25),.005)
def shop(x,y,r=0,k=1,aw=GOLD,sign=INK,goods=True):
    with at(x,y,0,r,k):
        box(0,.05,0,1.1,.75,.95,mat(WHITE,.75,noise=18),.015); box(0,-.33,.0,.94,.04,.55,mat('#2B4650',.3),.005)
        box(0,-.34,.7,1.06,.06,.2,sign,.012)
        n=9
        for i in range(n):
            w=1.1/n; X=-.55+w*(i+.5); c=aw if i%2==0 else WHITE
            poly([(X-w/2,-.33,.68),(X+w/2,-.33,.68),(X+w/2,-.68,.52),(X-w/2,-.68,.52),(X-w/2,-.33,.65),(X+w/2,-.33,.65),(X+w/2,-.68,.45),(X-w/2,-.68,.45)],[(0,3,2,1),(4,5,6,7),(3,7,6,2),(0,4,7,3),(1,2,6,5),(0,1,5,4)],c,.004)
        if goods:
            box(-.3,-.52,0,.34,.2,.2,WOOD,.01); 
            for i in range(3): ball(-.4+i*.1,-.52,.23,.045,[TILE,GOLD,LEAF][i],sub=3)
            box(.28,-.5,0,.26,.18,.26,mat('#3D7F92',.5),.01)
        box(0,.05,.95,1.02,.68,.04,PLASTER2,.01); box(.28,.15,.98,.26,.2,.14,CONC,.01)
def crate(x,y,z=0,r=0,k=1,m=WOOD):
    with at(x,y,z,r,k):
        box(0,0,0,.26,.26,.22,m,.012); box(0,0,.075,.27,.27,.02,'#7F5532',.004); box(0,0,.15,.27,.27,.02,'#7F5532',.004)
def station(x,y,z=0,k=1,ring=GOLD):
    with at(x,y,z,0,k):
        cyl(0,0,0,.09,.05,CONC,bev=.01); cyl(0,0,0,.028,1.02,mat('#DCE3E3',.35,.6),16)
        box(0,-.03,.42,.2,.13,.27,mat(WHITE,.4),.02); box(0,-.1,.55,.12,.015,.08,mat(INK,.2),.004)
        box(0,.02,.9,.3,.2,.02,mat('#24424D',.2),.004); torus(0,0,1.12,.12,.028,mat(ring,.35)); ball(0,0,1.12,.055,mat(ring,.3))
def bike(x,y,z=0,r=0,k=1,jacket=GREEN,mask=False):
    with at(x,y,z,r,k):   # arah +x
        T=mat('#22292C',.7); B=mat(INK,.35,coat=.5)
        for X in(-.27,.29): torus(X,0,.13,.1,.035,T,rx=90); cyl(X,0,.13,.05,.05,mat('#C6CDCE',.3,.8),20,rx=90)
        box(-.12,0,.19,.42,.13,.1,B,.03); box(.14,0,.12,.2,.12,.05,B,.015); 
        with at(.27,0,.13,ry=-20): cyl(0,0,0,.022,.36,B,12); box(.02,0,.1,.09,.12,.17,B,.03)
        tube([(.17,-.15,.49),(.16,0,.5),(.17,.15,.49)],.014,T); ball(.24,0,.42,.05,mat(WHITE,.2,coat=1),sub=3)
        box(-.13,0,.29,.34,.12,.05,mat('#2E2523',.8),.02)
        # pengendara
        J=mat(jacket,.8,noise=40)
        with at(-.1,0,.33,ry=10): box(0,0,0,.15,.2,.29,J,.06); 
        for s in(-1,1):
            tube([(-.05,s*.09,.57),(.05,s*.14,.5),(.16,s*.14,.49)],.034,J); ball(.165,s*.14,.495,.032,SKIN,sub=3)
            tube([(-.09,s*.07,.35),(.09,s*.09,.33),(.1,s*.09,.17)],.042,mat('#2C3E46',.85)); box(.13,s*.09,.13,.12,.06,.045,T,.015)
        ball(-.02,0,.74,.085,SKIN,sub=3); ball(-.035,0,.76,.105,mat(jacket,.3,coat=.7)); ball(-.022,0,.775,.103,mat('#1B2A30',.1,coat=1),1,.86,.5)
        if mask: ball(.05,0,.69,.05,mat(WHITE,.8),sub=3); box(.1,-.04,.67,.03,.04,.05,mat(GOLD,.4),.008)
def pole(x,y,r=0,h=1.5):
    with at(x,y,0,r):
        cyl(0,0,0,.028,h,CONC,12); box(0,0,h-.16,.5,.04,.04,WOOD,.005)
        for i in(-.2,0,.2): cyl(i,0,h-.12,.015,.06,WHITE,10)
def campus(x,y,r=0,k=1):
    with at(x,y,0,r,k):
        W=mat(WHITE,.75,noise=18)
        box(0,.1,0,2.6,.9,1.0,W,.015); windows(2.6,.7,1.0,3,11,'#7F9DA7',.1)
        box(0,-.1,0,.95,1.0,1.35,W,.015); box(0,-.61,.0,.6,.03,.95,mat('#6E94A2',.15),.005)
        for i in range(4): box(-.36+i*.24,-.66,0,.06,.06,1.02,WHITE,.01)
        box(0,-.66,1.02,.98,.2,.09,PLASTER2,.01)
        for i in range(4): box(0,-.78-.07*i,0,1.1,.08,.12-.03*i,CONC,.005)
        box(0,-.1,1.35,1.0,1.05,.05,mat(GOLD,.5),.01); box(-.85,.1,1.0,.75,.8,.05,PLASTER2,.01); box(.85,.1,1.0,.75,.8,.05,PLASTER2,.01)
        cyl(1.55,-.6,0,.02,1.5,CONC,12); poly([(1.56,-.6,1.47),(1.95,-.62,1.44),(1.95,-.62,1.32),(1.56,-.6,1.34),(1.56,-.59,1.47),(1.95,-.61,1.44),(1.95,-.61,1.32),(1.56,-.59,1.34)],[(0,1,2,3),(4,7,6,5),(0,4,5,1),(3,2,6,7),(1,5,6,2),(0,3,7,4)],TILE,0)
        poly([(1.56,-.6,1.34),(1.95,-.62,1.32),(1.95,-.62,1.2),(1.56,-.6,1.21),(1.56,-.59,1.34),(1.95,-.61,1.32),(1.95,-.61,1.2),(1.56,-.59,1.21)],[(0,1,2,3),(4,7,6,5),(0,4,5,1),(3,2,6,7),(1,5,6,2),(0,3,7,4)],WHITE,0)

# ---------- lempeng tanah dengan sungai ----------
def riverdist(p,pts):
    return min((Vector(p)-Vector(q)).length for q in pts)
def densify(pts,n=30):
    out=[];P=[Vector(p) for p in pts]
    for i in range(len(P)-1):
        a=P[max(0,i-1)];b=P[i];c=P[i+1];d=P[min(len(P)-1,i+2)]
        for k in range(n):
            t=k/n; out.append(tuple(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3)))
    out.append(tuple(P[-1])); return out
def slab(X,Y,rivers,width=.55,depth=.42,th=.75,step=.06,top=PLASTER,water=True,trib_drop=False):
    """rivers = daftar polyline padat"""
    from mathutils import kdtree
    pts=[(p,w) for r,w in rivers for p in r]; kd=kdtree.KDTree(len(pts))
    for i,(p,w) in enumerate(pts): kd.insert((p[0],p[1],0),i)
    kd.balance(); nx,ny=int(X/step),int(Y/step)
    def H(x,y):
        best=0
        for co,i,d in kd.find_n((x,y,0),1) if pts else []:
            w=pts[i][1]; t=(d-w/2)/.13; t=max(0,min(1,t)); best=-depth*(1-t*t*(3-2*t))
        return best
    bm=bmesh.new(); g=[[bm.verts.new((-X/2+X*i/nx,-Y/2+Y*j/ny,0)) for j in range(ny+1)] for i in range(nx+1)]
    for r in g:
        for v in r: v.co.z=H(v.co.x,v.co.y)
    for i in range(nx):
        for j in range(ny): bm.faces.new((g[i][j],g[i+1][j],g[i+1][j+1],g[i][j+1]))
    o=link(bm,mat(top,.85,noise=14),0,True)
    # dinding samping
    edge=[g_ for g_ in []]
    bm=bmesh.new(); ring=[(-X/2+X*i/nx,-Y/2) for i in range(nx)]+[(X/2,-Y/2+Y*j/ny) for j in range(ny)]+[(X/2-X*i/nx,Y/2) for i in range(nx)]+[(-X/2,Y/2-Y*j/ny) for j in range(ny)]
    a=[bm.verts.new((x,y,H(x,y))) for x,y in ring]; b=[bm.verts.new((x,y,-th)) for x,y in ring]; n=len(ring)
    for i in range(n): bm.faces.new((a[i],b[i],b[(i+1)%n],a[(i+1)%n]))
    bm.faces.new(b[::-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); link(bm,mat('#C9D0CD',.85,noise=10),0)
    if water:
        W=mat(WATER,.08,coat=1,noise=5)
        for ri,(r,w) in enumerate(rivers):
            q=[p for p in r if abs(p[0])<=X/2+.001 and abs(p[1])<=Y/2+.001]; ribbon(q,w+.16,-.21-.012*ri,W,.02); 
        # penampang air di tepi maket
    box(0,0,-th-.1,X+.16,Y+.16,.1,mat(WOOD,.55,noise=8),.02)
def setup(cam,tgt,lens=60,res=(1400,1000),samples=48,sun=(38,0,-52),bg=None,strength=3.4,catcher=None,size=None):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=samples; sc.cycles.use_denoising=True; sc.cycles.max_bounces=5
    sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.04; sc.render.use_persistent_data=True
    sc.render.resolution_x,sc.render.resolution_y=res; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.28
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=lin('#CFE0E8'); w.node_tree.nodes['Background'].inputs[1].default_value=.75
    l=bpy.data.lights.new('s','SUN'); l.energy=strength; l.angle=math.radians(5); l.color=(1,.93,.82); o=bpy.data.objects.new('s',l); o.rotation_euler=[math.radians(a) for a in sun]; bpy.context.collection.objects.link(o)
    c=bpy.data.cameras.new('c'); c.lens=lens; co=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(co); sc.camera=co; aim(co,cam,tgt)
    if bg is None: sc.render.film_transparent=True; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
    else: sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGB'
    if catcher is not None or bg is not None:
        bm=bmesh.new(); 
        vs=[bm.verts.new(v) for v in((-60,-60,0),(60,-60,0),(60,60,0),(-60,60,0))]; bm.faces.new(vs); S.append(Matrix.Translation((0,0,catcher if catcher is not None else 0))); p=link(bm,mat(bg or '#FFFFFF',.9)); S.pop()
        if bg is None: p.is_shadow_catcher=True
    return co
def aim(co,cam,tgt):
    co.location=cam; co.rotation_euler=(Vector(tgt)-Vector(cam)).to_track_quat('-Z','Y').to_euler()
def render(path):
    bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
