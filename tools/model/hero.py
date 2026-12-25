import sys; sys.path.insert(0,'.')
from kit import *
import json
def build():
    reset(); random.seed(4)
    X,Y=11.5,7.6
    riv=densify([(-7.2,2.0),(-4.6,1.55),(-2.6,.35),(-.6,.2),(1.3,-.75),(2.6,-2.3),(3.5,-4.8)])
    trib=densify([(.7,5),(.9,2.6),(.35,1.1),(-.3,.25)])
    slab(X,Y,[(riv,.95),(trib,.34)],trib_drop=True)
    # jalan
    road=densify([(-6.2,-1.9),(-3.4,-1.75),(-.6,-1.95),(1.2,-1.95),(3.1,-.9),(4.4,1.2),(4.6,4.4)])
    road=[p for p in road if abs(p[0])<=X/2 and abs(p[1])<=Y/2]
    bri=min(range(len(road)),key=lambda i:min((Vector(road[i])-Vector(q)).length for q in riv))
    ribbon(road,.98,.0,PLASTER2,.03); ribbon(road,.8,.01,mat(ASPH,.85,noise=30),.035)
    for i in range(3,len(road)-5,9): ribbon(road[i:i+4],.035,.046,WHITE,.006)
    c=Vector(road[bri]); d=(Vector(road[bri+2])-Vector(road[bri-2])).normalized(); a=math.degrees(math.atan2(d.y,d.x))
    with at(c.x,c.y,0,a):
        box(0,0,-.12,2.1,1.0,.12,CONC,.02)
        for s in(-1,1):
            box(0,s*.48,.04,2.1,.05,.2,WHITE,.01)
        box(-.35,0,-.42,.12,.8,.32,CONC,.01); box(.35,0,-.42,.12,.8,.32,CONC,.01)
    # taman tepi sungai
    def near(p,k=.95): return riverdist(p,riv[::4]+trib[::4])<k or riverdist(p,road[::3])<.62
    # stasiun pantau
    P={}
    def st(q,side,name):
        i=min(range(len(riv)),key=lambda i:(Vector(riv[i])-Vector(q)).length); t=(Vector(riv[i+1])-Vector(riv[i-1])).normalized(); n=Vector((-t.y,t.x))*side; p=Vector(riv[i])+n*.72; station(p.x,p.y,0,1.0); P[name]=(p.x,p.y,1.25); return i
    i1=st((-3.6,.95),-1,'ank1'); i2=st((.6,-.35),-1,'ank2')
    ribbon(riv[i1:i2],.13,-.175,mat(GOLD,.35),.02)
    # toko NEXA-Sphere
    shop(-4.7,-2.9,0,.98,GOLD,INK); shop(-3.35,-2.95,0,.98,TILE,INK); shop(-2.0,-2.95,0,.98,mat('#1D7C93',.6),INK)
    P['sphere']=(-3.35,-2.9,1.15)
    # kampus
    campus(2.85,2.35,-12,1.0) if False else campus(2.35,2.55,0,.92); P['campus']=(2.35,2.3,1.5)
    # permukiman
    for x,y,r,w,rf in[(-4.9,3.05,4,PLASTER,TILE),(-3.7,2.75,-6,WHITE,'#A9452A'),(-2.55,2.95,3,PLASTER,'#8E4A35'),(-1.4,2.75,-3,'#E9DCC4',TILE),(-.55,1.75,8,WHITE,'#A9452A'),(-1.75,1.75,-4,PLASTER,TILE),(-2.9,1.75,-20,'#DCE5E4','#8E4A35')]: house(x,y,r,.92,w,rf)
    # gedung
    block(-4.95,-.35,.95,.95,1.7,5,3,3); block(-3.75,-.75,.8,.7,1.15,3,3,2); block(-2.55,-.95,.75,.6,.8,2,3,2)
    block(4.85,-1.95,1.05,1.0,2.0,6,3,3,4); block(4.7,-3.2,.95,.75,.85,2,3,2,0); block(5.25,-.7,.7,.7,1.5,4,2,2); shop(-.65,-2.95,0,.98,LEAF,INK); house(.75,-3.0,0,.9,WHITE,TILE)
    # motor ojol
    def onroad(i,off,rev=False,**k):
        p=Vector(road[i]);t=(Vector(road[i+1])-Vector(road[i-1])).normalized();n=Vector((-t.y,t.x)); q=p+n*off; bike(q.x,q.y,.045,math.degrees(math.atan2(t.y,t.x))+(180 if rev else 0),.78,**k); return q
    q=onroad(62,-.2,mask=True); P['breath']=(q.x,q.y,.85); onroad(76,-.2); onroad(20,-.2); onroad(47,.2,True,jacket='#2C5B8C'); onroad(118,.2,True); onroad(142,-.2,jacket='#C4512D')
    # tiang listrik
    pl=[(-5.3,-1.2),(-3.1,-1.17),(-.9,-1.3)]
    for x,y in pl: pole(x,y,90)
    for a_,b_ in zip(pl,pl[1:]):
        for o in(-.2,0,.2): tube([(a_[0],a_[1]+o,1.42),((a_[0]+b_[0])/2,(a_[1]+b_[1])/2+o,1.24),(b_[0],b_[1]+o,1.42)],.007,INK)
    # pohon
    n=0; built=[(-4.9,3.05),(-3.7,2.75),(-2.55,2.95),(-1.4,2.75),(-.55,1.75),(-1.75,1.75),(-2.9,1.75),(-4.95,-.35),(-3.75,-.75),(-2.55,-.95),(4.85,-2.1),(4.75,-3.25),(5.25,-.7),(-.35,-3.15),(.85,-3.1),(-4.7,-2.9),(-3.35,-2.95),(-2,-2.95),(1.3,2.5),(2.3,2.5),(3.4,2.5),(2.3,1.7)]
    pts=[]
    for _ in range(4000):
        p=(random.uniform(-X/2+.2,X/2-.2),random.uniform(-Y/2+.2,Y/2-.2))
        if near(p,.78) or any((Vector(p)-Vector(b)).length<.78 for b in built) or any((Vector(p)-Vector(b)).length<.34 for b in pts) or any((Vector(p)-Vector(v[:2])).length<.4 for v in P.values()): continue
        pts.append(p); tree(p[0],p[1],0,random.uniform(.8,1.25),random.choice([LEAF,LEAF2,LEAF]))
        if len(pts)>=62: break
    P['home']=(-4.9,3.05,.95)
    return P
if __name__=='__main__':
    P=build(); mode=sys.argv[1]
    W,H=(1280,800)
    co=setup((0,0,1),(0,0,0),62,(W,H),24)
    def cam(deg):
        R=25.6; el=math.radians(33); a=math.radians(-90+deg); return (R*math.cos(el)*math.cos(a),R*math.cos(el)*math.sin(a),R*math.sin(el)-.2)
    from bpy_extras.object_utils import world_to_camera_view as wv
    if mode=='test':
        bpy.context.scene.render.resolution_percentage=int(sys.argv[3]) if len(sys.argv)>3 else 60; aim(co,cam(float(sys.argv[2])),(0,-.1,-.05)); 
        import time; t=time.time(); render('./hero_test.png'); print('T',time.time()-t)

    if mode=='turn':
        import os; os.makedirs('turn',exist_ok=True); sc=bpy.context.scene; out={}
        A=[-30+2.5*i for i in range(25)]
        for i,a in enumerate(A):
            aim(co,cam(a),(0,-.1,-.05)); bpy.context.view_layer.update()
            out[i]={k:[round(wv(sc,co,Vector(v)).x*100,2),round(100-wv(sc,co,Vector(v)).y*100,2)] for k,v in P.items()}
        json.dump({'angles':A,'pts':out},open('turn/pts.json','w'))
        order=[12]+[i for i in range(25) if i!=12]
        for i in order:
            if os.path.exists(f'turn/{i:02d}.png'): continue
            aim(co,cam(A[i]),(0,-.1,-.05)); render(f'./turn/{i:02d}.png')
