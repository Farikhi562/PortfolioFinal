import sys; sys.path.insert(0,'.')
from kit import *
F='./pjs700.ttf'
def sign(x,y,z,s,r=0,m=INK,w=.62):
    with at(x,y,z,r): box(0,0,0,w,.05,.24,mat(m,.5),.02); text(s,0,-.03,.12,.17,WHITE,font=F)
def telusur():
    riv=densify([(-4.2,1.5),(-2.4,1.15),(-1.0,.1),(.5,-.05),(1.8,-.75),(3.0,-1.0),(4.4,-1.0)])
    tr=densify([(.6,3.2),(.75,1.6),(.35,.6),(.1,.0)])
    slab(6.4,4.2,[(riv,.92),(tr,.32)],trib_drop=True,step=.04)
    def st(q,name,r=0):
        i=min(range(len(riv)),key=lambda i:(Vector(riv[i])-Vector(q)).length); t=(Vector(riv[i+1])-Vector(riv[i-1])).normalized(); n=Vector((t.y,-t.x)); p=Vector(riv[i])+n*.7; station(p.x,p.y,0,1.25); sign(p.x+.02,p.y-.34,0,name,0); return i
    a=st((-1.75,.75),'ANK-1'); b=st((1.75,-.75),'ANK-2')
    ribbon(riv[a:b],.16,-.175,mat(GOLD,.35),.02)
    for i in range(a+6,b-3,9):
        p=Vector(riv[i]);t=(Vector(riv[i+1])-p).normalized();n=Vector((-t.y,t.x)); q=p+t*.13
        poly([(*(q),-.13),(*(p+n*.13),-.13),(*(p-n*.13),-.13),(*(q),-.1),(*(p+n*.13),-.1),(*(p-n*.13),-.1)],[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)],GOLD,0)
    for x,y,r,rf in[(-.55,1.35,8,TILE),(-1.5,1.7,-10,'#8E4A35'),(1.55,1.35,-6,TILE),(2.55,1.45,5,'#A9452A'),(1.75,.45,-14,'#8E4A35'),(2.65,.25,-4,TILE)]: house(x,y,r,.82,WHITE,rf)
    # pipa buangan
    for x,y,r in[(1.32,.03,-28),(-.32,.72,-10)]:
        with at(x,y,-.03,r): cyl(0,-.12,0,.055,.5,CONC,20,rx=90); cyl(0,-.375,0,.04,.02,INK,20,rx=90)
    for p in[(-2.8,.35),(-2.75,-.75),(-1.25,-1.15),(-.45,-1.35),(-1.9,-1.6),(.5,-1.55),(2.75,-1.75),(-2.8,-1.7),(-2.55,1.9),(2.95,.95),(1.0,1.85),(-.1,1.8),(0.1,-1.75)]: tree(p[0],p[1],0,1.05,random.choice([LEAF,LEAF2]))
    return (3.6,-8.6,7.2),(.1,-.12,-.05),62,'#A9D6DE'
def sphere():
    box(0,0,-.2,6.8,4.4,.2,mat('#F7F3E8',.8,noise=10),.05)
    P=[(-2.3,-.95,GOLD,2),(0,-1.25,TILE,4),(2.3,-.95,mat('#1D7C93',.6),3)]
    # gudang pusat
    with at(0,1.05,0):
        box(0,0,0,2.5,1.0,1.15,mat(WHITE,.75,noise=18),.02); box(0,-.02,1.15,2.6,1.08,.09,INK,.02)
        for i in(-.78,0,.78): 
            box(i,-.51,.0,.62,.03,.78,mat('#93A6AC',.4),.01)
            for j in range(6): box(i,-.53,.1+j*.12,.6,.02,.02,PLASTER2,.003)
        box(0,-.52,.88,1.5,.04,.2,mat(GOLD,.5),.015); text('HUB',0,-.545,.98,.15,INK,font=F)
        box(-.7,.1,1.24,.5,.4,.16,CONC,.02); box(.75,.1,1.24,.35,.35,.22,PLASTER2,.02)
    for x,y,c,n in P:
        with at(x,y):
            box(0,-.1,0,1.7,1.5,.05,mat(PLASTER2,.8),.03)
        shop(x-.22,y,0,.95,c,INK)
        for i in range(n): crate(x+.55,y-.38,.05+i*.225,random.uniform(-7,7),.95)
        # kotak "perkiraan": kerangka emas
        z=.05+n*.225; r=.014; h=.21; s=.125
        with at(x+.55,y-.38,z+.02):
            g=mat(GOLD,.35)
            for a in(-s,s):
                for b in(-s,s): tube([(a,b,0),(a,b,h)],r,g,res=1)
            for zz in(0,h):
                tube([(-s,-s,zz),(s,-s,zz)],r,g,res=1);tube([(-s,s,zz),(s,s,zz)],r,g,res=1);tube([(-s,-s,zz),(-s,s,zz)],r,g,res=1);tube([(s,-s,zz),(s,s,zz)],r,g,res=1)
        # jalur pasok
        ex,ey=x*.36,.5
        tube([(ex,ey,.03),(ex+(x-ex)*.25,ey-.28,.03),(x-(x-ex)*.2,y+.92,.03),(x,y+.62,.03)],.04,mat(GOLD,.4))
    # mobil boks
    with at(-1.12,-.75,0,-104,1.0):
        box(-.12,0,.12,.62,.36,.42,mat(WHITE,.5),.03); box(.34,0,.12,.28,.34,.28,mat('#1D7C93',.35,coat=.6),.05); box(.4,0,.28,.18,.35,.1,mat(INK,.15),.02)
        for X in(-.27,.33):
            for s in(-.17,.17): cyl(X,s,.1,.09,.06,'#22292C',24,rx=90)
    for p in[(-2.9,1.5),(-2.3,1.75),(2.9,1.5),(2.3,1.75),(3.1,.7),(-3.1,.7)]: tree(p[0],p[1],0,1.1,LEAF)
    return (2.7,-9.2,6.0),(0,-.1,.3),62,'#F2B632'
def breath():
    box(0,0,-.16,7,3.6,.16,mat(ASPH,.85,noise=30),.04)
    for i in range(-3,4): box(i*1.0+.2,.95,0,.55,.06,.008,WHITE,.002)
    box(0,1.55,0,7,.5,.09,PLASTER2,.02)
    with at(-.15,-.25,0,-14,3.0):
        bike(0,0,0,0,1,GREEN)
        ball(.045,0,.695,.062,mat(WHITE,.85,noise=60),.8,1.05,.85,sub=4)
        tube([(.0,.095,.71),(.035,.075,.7)],.004,WHITE); tube([(.0,-.095,.71),(.035,-.075,.7)],.004,WHITE)
        with at(.085,-.045,.655,-28): 
            box(0,0,0,.032,.056,.062,mat(INK,.35,coat=.6),.008)
            for i,c in enumerate(['#35B26A',GOLD,'#D8432B']): ball(.017,-.0,.047-.016*i,.0065,mat(c,.3,emit=2.2),sub=3)
        tube([(.07,-.06,.66),(.02,-.13,.58),(-.1,-.15,.47),(-.14,-.125,.39)],.006,INK)
        with at(-.14,-.125,.33,0): box(0,0,0,.09,.045,.065,mat(INK,.35,coat=.6),.012); box(0,-.024,.024,.05,.004,.014,mat(GOLD,.4,emit=.6),.002)
    rnd=random.Random(3)
    for _ in range(120):
        x=rnd.uniform(-3.3,3.1); z=rnd.uniform(.3,3.0); y=rnd.uniform(-.9,1.3)
        if -1.1<x<1.3 and y<.5: continue
        ball(x,y,z,rnd.uniform(.012,.04),mat('#7E8A8C',.9),sub=2)
    return (4.4,-7.6,4.6),(.05,-.1,1.2),66,'#A8CBE0'
def smarthome():
    W=mat(WHITE,.8,noise=14)
    box(0,0,-.16,5.0,3.6,.16,mat(WOOD,.6,noise=8),.03); 
    for i in range(12): box(-2.29+i*.417,0,0,.405,3.5,.015,mat(['#C79A6C','#BF9062','#CDA277'][i%3],.6),.002)
    box(0,1.72,0,5.0,.14,2.3,W,.02); box(-2.43,0,0,.14,3.6,2.3,W,.02)
    # rak
    with at(.95,1.45):
        for z in(0,.55,1.1,1.62): box(0,0,z,1.9,.36,.05,WOOD,.008)
        for x in(-.93,.93): box(x,0,0,.05,.36,1.67,WOOD,.008)
        its=[(-.65,.05,.32,'#1D7C93',.3),(-.2,.05,.4,CONC,.36),(.35,.05,.45,TILE,.3),(-.6,.6,.4,WHITE,.28),(0,.6,.3,GOLD,.34),(.55,.6,.42,'#8FA5A2',.38),(-.45,1.15,.5,LEAF,.3),(.3,1.15,.36,'#2C5B8C',.26),(.7,1.15,.26,TILE,.36)]
        for x,z,w,c,h in its: box(x,-.02,z,w,.28,h,mat(c,.6),.015); 
        for x,z,w,c,h in its: box(x,-.165,z+h*.55,w*.4,.008,.06,WHITE,.002)
        # barang yang dicari
        torus(0,-.22,.77,.3,.028,mat(GOLD,.3),rx=90)
    # sofa, meja, lampu
    S_=mat('#1D7C93',.85,noise=50)
    with at(-1.25,.35,0,90,1): 
        box(0,0,.12,1.7,.75,.26,S_,.06); box(0,.32,.12,1.7,.22,.72,S_,.07); box(-.8,0,.12,.2,.78,.5,S_,.06); box(.8,0,.12,.2,.78,.5,S_,.06); box(-.35,-.02,.36,.68,.6,.12,S_,.05); box(.35,-.02,.36,.68,.6,.12,S_,.05)
    box(.35,-.35,.02,2.0,1.35,.012,mat('#E9D9B8',.95,noise=60),.004)
    cyl(.35,-.35,.33,.42,.05,WOOD,48,bev=.01); 
    for a in range(3): cyl(.35+.25*math.cos(a*2.1),-.35+.25*math.sin(a*2.1),0,.025,.34,INK,12)
    box(.3,-.38,.385,.2,.12,.02,mat(INK,.15,coat=1),.01); box(.48,-.25,.385,.09,.09,.1,TILE,.01)
    cyl(-1.9,1.3,0,.16,.03,INK); cyl(-1.9,1.3,0,.02,1.5,INK,12); cyl(-1.9,1.3,1.4,.24,.3,mat('#F7E2AE',.8,emit=.5),40,r2=.15)
    box(-2.35,-.55,.9,.02,1.1,.8,mat('#9DC4D2',.15),.004); 
    with at(-2.0,-1.35): cyl(0,0,0,.17,.28,TILE,32,r2=.2); 
    for i in range(7):
        a=i*.9; tube([(-2.0,-1.35,.25),(-2.0+.16*math.cos(a),-1.35+.16*math.sin(a),.65),(-2.0+.36*math.cos(a),-1.35+.36*math.sin(a),.72+.1*(i%3))],.028,LEAF)
    return (6.3,-7.0,4.9),(-.05,.05,.78),62,'#E39F80'
def forecasting():
    box(0,0,-.18,6.6,3.2,.18,mat('#EEF1EF',.8,noise=10),.05)
    hist=[.7,.95,.8,1.2,1.05,1.45,1.3,1.62]; f=[1.75,1.95,2.12,2.35]
    for r in range(2):
        for i,h in enumerate(hist): 
            hh=h*(1 if r==0 else .72); box(-2.75+i*.5,-.5+r*.95,0,.34,.5,hh,mat('#1D7C93' if r==0 else '#8DB3BC',.55),.025)
        for i,h in enumerate(f):
            hh=h*(1 if r==0 else .72); x=-2.75+(8+i)*.5; box(x,-.5+r*.95,0,.34,.5,hh,mat(GOLD if r==0 else '#F4CF85',.5),.025)
            if r==0:
                e=.13+.1*i; tube([(x,-.5,hh),(x,-.5,hh+e)],.014,INK,res=1); box(x,-.5,hh+e,.2,.03,.02,INK,.003)
    tube([(-2.75+i*.5,-.98,.02) for i in range(12)],.0001,INK)
    pts=[(-2.75+i*.5,-.5,h+.16) for i,h in enumerate(hist)]
    for i in range(12): box(-2.75+i*.5,-1.2,0,.02,.18,.012,INK,.001)
    box(1.0,-.02,0,.025,2.6,.015,TILE,.002)
    return (4.6,-8.2,4.6),(0,0,.85),64,'#9CCAD2'
def petroleum():
    L=[('#7A5A3C',.5),('#B98B58',.62),('#D8B98A',.45),('#8E9A98',.6),('#20292C',.34),('#6B5747',.4)]; z=0
    for c,h in L: z-=h; box(0,0,z,5.2,2.3,h-.012,mat(c,.9,noise=9),.012)
    box(0,0,0,5.2,2.3,.06,mat('#C9B27F',.9,noise=20),.02)
    # potongan sumur di sisi depan
    box(1.05,-1.17,-2.38,.17,.06,2.45,mat('#DCE3E3',.35,.6),.01); box(1.05,-1.2,-2.38,.07,.03,2.45,mat(GOLD,.35),.004)
    B=mat(TILE,.45,coat=.4); D=mat(INK,.4)
    with at(0,-.1,.06):
        box(-.2,0,0,2.7,.7,.09,CONC,.015)
        for s in(-.2,.2): tube([(-.35,s,.09),(0,0,1.5)],.05,D,res=1); tube([(.35,s,.09),(0,0,1.5)],.05,D,res=1)
        box(0,0,1.44,.2,.24,.12,D,.02)
        with at(0,0,1.6,ry=9):
            box(-.05,0,-.08,2.35,.14,.2,B,.02); 
            poly([(1.08,-.1,.2),(1.3,-.1,.02),(1.26,-.1,-.42),(1.02,-.1,-.32),(1.08,.1,.2),(1.3,.1,.02),(1.26,.1,-.42),(1.02,.1,-.32)],[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],B,.02)
            box(-1.15,0,-.13,.2,.3,.3,D,.03)
        tube([(1.13,0,1.05),(1.13,0,.1)],.018,'#DCE3E3',res=1); cyl(1.13,0,0,.1,.34,mat('#DCE3E3',.35,.6),24); box(1.13,-.12,.14,.1,.2,.06,GOLD,.01)
        for s in(-.26,.26): 
            cyl(-1.0,s,.5,.42,.09,B,40,rx=90); box(-1.22,s,.14,.36,.1,.24,D,.03); tube([(-.8,s*.8,.62),(-1.1,s*.6,1.74)],.035,D,res=1)
        box(-1.0,0,.09,.5,.34,.42,D,.03); box(-1.55,0,.09,.35,.4,.35,mat('#1D7C93',.5),.03)
    for x,y in[(2.0,.5)]:
        cyl(x,y,.06,.42,.8,mat(WHITE,.5),48,bev=.02); cyl(x,y,.86,.42,.1,PLASTER2,48,r2=.1); torus(x,y,.6,.42,.02,GOLD)
    tube([(1.13,-.1,.2),(1.5,.1,.2),(1.75,.35,.2)],.04,GOLD)
    return (5.2,-8.6,3.2),(0,0,-.42),60,'#E9CC8C'
def campus_():
    box(0,0,-.2,6.6,4.2,.2,mat(GRASS,.9,noise=12),.05)
    campus(0,.7,0,1.55); ribbon([(0,-2.1),(0,-1.4),(0,-.95)],1.3,0,PLASTER2,.02); 
    for x in(-2.2,2.2): ribbon([(x*1.45,-1.45),(x*.3,-1.45)],.42,0,PLASTER2,.02)
    for p in[(-2.8,-.6),(-2.2,-.85),(1.5,-.75),(2.8,-.7),(2.1,-.95),(-2.9,1.6),(2.9,1.6),(-2.6,-1.85),(2.6,-1.85),(1.4,-1.9),(-2.05,-1.95)]: tree(p[0],p[1],0,1.15,random.choice([LEAF,LEAF2]))
    # kalender tenggat
    with at(-1.05,-1.5,0,14,1.15):
        for x in(-.32,.32): cyl(x,.05,0,.02,.95,INK,12)
        box(0,0,.28,.9,.07,.7,WHITE,.02); box(0,-.01,.84,.9,.075,.16,TILE,.02)
        for i in range(5):
            for j in range(3): box(-.32+i*.16,-.04,.36+j*.15,.1,.012,.1,mat(GOLD if(i,j)==(3,1) else PLASTER2,.6),.004)
    return (4.4,-8.8,4.4),(0,-.15,.62),58,'#A9CFA2'
SC=dict(telusur=telusur,sphere=sphere,breath=breath,smarthome=smarthome,forecasting=forecasting,petroleum=petroleum,campus=campus_)
if __name__=='__main__':
    pct,smp=int(sys.argv[1]),int(sys.argv[2])
    for n in sys.argv[3:]:
        reset(); random.seed(7); cam,tgt,lens,bg=SC[n]()
        base={'petroleum':-2.95}.get(n,{'telusur':-.86,'sphere':-.2,'breath':-.17,'smarthome':-.17,'forecasting':-.19,'campus':-.21}.get(n,0))
        k={'telusur':1.36,'sphere':1.27,'breath':1.52,'smarthome':1.38,'forecasting':1.32,'petroleum':1.62,'campus':1.36}[n]
        cam=tuple(tgt[i]+(cam[i]-tgt[i])*k for i in range(3))
        setup(cam,tgt,lens,(1600,1000),smp,bg=bg,catcher=base); bpy.context.scene.render.resolution_percentage=pct
        render(f'./c_{n}.png'); print('OK',n)
