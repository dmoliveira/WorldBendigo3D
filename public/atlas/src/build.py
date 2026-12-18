import numpy as np,json,trimesh as tm,networkx as nx,math
from shapely.geometry import shape,Polygon,LineString,Point,box,mapping
from shapely.affinity import affine_transform
from pathlib import Path
from collections import defaultdict
from scipy.ndimage import map_coordinates
D=Path(__file__).resolve().parents[1]/'data'
A=json.load(open(D/'city.geojson'))['features']
X,Y=144.278283493,-36.75960689
def local(g):return affine_transform(g,[89295,0,0,-110979,-89295*X,110979*Y])
H=np.load(D/'heights.npy').astype(float);H-=H[278,104]
def ht(x,z):return map_coordinates(H,[np.atleast_1d((z+2780)/10),np.atleast_1d((x+1040)/10)],order=1,mode='nearest')
def y(x,z):return float(ht(x,z)[0])
groups=defaultdict(list);scene=tm.Scene()
def mesh(v,f):return tm.Trimesh(v,f,process=False)
def add(name,obj):groups[name].append(obj)
def world(v,h):return np.column_stack((v[:,0],h,v[:,1]))
def disk(name,x,z,r,h,b,top=None):
 o=tm.creation.cylinder(r,h,sections=24) if top==None else tm.creation.cone(r,h,sections=12)
 o.apply_transform(tm.transformations.rotation_matrix(-np.pi/2,[1,0,0]));add(name,o.apply_translation([x,b+(h/2 if top==None else 0),z]))
L={a['id']:local(shape(a['geometry'])) for a in A}
lake=L['r7324151_0'];lev=y(lake.centroid.x,lake.centroid.y)
import shapely
Z,U=np.mgrid[-2780:981:10,-1040:1961:10];mask=shapely.contains_xy(lake.buffer(8),U,Z);H[mask]=lev-.35
np.round(H,3).astype('<f4').tofile(D/'ground.f32')
g=np.arange(U.size).reshape(U.shape)[:-1,:-1].flatten();w=U.shape[1]
add('ground',mesh(np.c_[U.ravel(),H.ravel(),Z.ravel()],np.vstack([np.c_[g,g+w,g+1],np.c_[g+1,g+w,g+w+1]])))
clip=box(-1030,-2770,1950,970);G=nx.Graph();counts=defaultdict(int)
def ribbon(line,width,layer,offset=0):
 if line.is_empty:return
 if line.geom_type!='LineString':
  for part in getattr(line,'geoms',[]):ribbon(part,width,layer,offset)
  return
 v=np.asarray(line.segmentize(6).coords);t=np.gradient(v,axis=0);normal=np.c_[-t[:,1],t[:,0]]/np.maximum(1e-6,np.linalg.norm(t,axis=1)[:,None])
 p=np.vstack([v+normal*(offset+width/2),v+normal*(offset-width/2)]);n=len(v);i=np.arange(n-1)
 add(layer,mesh(world(p,ht(*p.T)+dict(tram=.23,road=.10,path=.15,walk=.33)[layer]),np.vstack([np.c_[i,i+1,i+n],np.c_[i+n,i+1,i+1+n]])))
ids='w289172814 w179588234 w144035839 w179560110 w37555667 n8079517217 n8080501117 w1378459027 w31879752 w179591172 w179573922 w795686297 w179588243 w379003060 w379003061 w1349121202 w179560109 w211261351 r7324151_0 w551526800 w797213570 w823113726 w822786519 w37555113 w831766469 w179733135 w51678583 n8086512919 w828806164 w838398586 w836396729 w551537868 w1085743339 w1085231396 w419217217 n8282191217 w37555626 w144035293 n2696243437 n7448637741 n9357220021 n7448637771 n1897856686 n7448637750'.split()
P={}
for a in A:
 i=a['id'];s=L[i];p=a['properties'];x,z=s.centroid.coords[0];b=y(x,z)
 if i in ids:P[i]=dict(name=p['name'],x=round(x,2),z=round(z,2),ground=round(b,2),lon=round(x/89295+X,7),lat=round(Y-z/110979,7))
 if not clip.intersects(s):continue
 if s.geom_type=='LineString':
  h=p.get('highway')
  if p.get('railway')=='tram':
   for o in [-.72,.72]:ribbon(s.intersection(clip),.20,'tram',o)
   counts['rails']+=1
  if h and h not in ('construction','proposed'):
   foot=h in ['path','steps','pedestrian','footway','cycleway','living_street']
   ribbon(s.intersection(clip),{'pedestrian':6,'service':4,'primary':11,'trunk':10,'secondary':9}.get(h,1.9 if foot else 6.4),'path' if foot else 'road')
   if foot and p.get('access') not in ('private','no') and p.get('foot')!='no' and h!='cycleway':
    for c,d in zip(s.coords,list(s.coords)[1:]):G.add_edge(c,d,weight=math.dist(c,d),osm=i)
 elif s.geom_type=='Point' and p.get('natural')=='tree':
  o=tm.creation.icosphere(subdivisions=1,radius=3.1);o.apply_scale([1,1.35,1]);add('canopy',o.apply_translation([x,b+6,z]));disk('trunk',x,z,.22,5,b)
 elif s.geom_type=='Polygon':
  s=s.buffer(0).intersection(clip)
  if s.geom_type!='Polygon' or s.area<1:continue
  if 'building' in p:
   h=float(p.get('height',0) or 0) if str(p.get('height','')).replace('.','').isdigit() else 0
   if not h:h=3.6*float(p.get('building:levels','1') if p.get('building:levels','1').isdigit() else 1)+1
   h={'w289172814':25,'w31879752':16,'w795686297':14,'w179573922':18,'w179591172':14,'w37555667':10,'w823113726':15}.get(i,h)
   o=tm.creation.extrude_polygon(s,h+4,engine='earcut');o.vertices[:,1]*=-1;o.apply_transform(tm.transformations.rotation_matrix(-np.pi/2,[1,0,0]));o.invert();o.apply_translation([0,b-4,0]);add(i if i in ids else 'mass',o);counts['buildings']+=1
  elif i=='r7324151_0':
   v,f=tm.creation.triangulate_polygon(s,engine='earcut');add('water',mesh(world(v,np.full(len(v),lev)),f[:,::-1]))
  elif p.get('leisure') in ['park','garden','pitch']:
   v,f=tm.creation.triangulate_polygon(s,engine='earcut');v,f=tm.remesh.subdivide_to_size(np.c_[v,np.zeros(len(v))],f,max_edge=18,max_iter=10);add('grass',mesh(world(v[:,:2],ht(*v[:,:2].T)+.06),f[:,::-1]))
print(counts)
C=G.subgraph(max(nx.connected_components(G),key=len))
for i in ids:
 x,z=min(C,key=lambda v:L[i].distance(Point(v)))
 P[i]['view']=[round(x,2),round(y(x,z),2),round(z,2)]
 P[i]['gap']=round(L[i].distance(Point(x,z)),1)
 print(i,P[i]['name'],P[i]['gap'])
json.dump({i:P[i] for i in ids},open(D/'sites.json','w'),indent=2)
routes=[]
for route in [[0,1,2,4,3,13,8,9,10,11,23,21],[1,8,14,15,17,19,18],[25,0,7,6,5,4,16,26]]:
 start=None
 for j in route:
  end=min(C,key=lambda v:math.dist(v,P[ids[j]]['view'][::2]))
  if start and start!=end:
   path=nx.shortest_path(C,start,end,weight='weight');line=LineString(path);ribbon(line,1,'walk')
   routes.append(dict(type='Feature',properties=dict(tour=route[0],to=ids[j],metres=round(line.length),ways=list(dict.fromkeys(C[a][b]['osm'] for a,b in zip(path,path[1:])))),geometry=mapping(affine_transform(line,[1/89295,0,0,-1/110979,X,Y]))))
  start=end
json.dump(dict(type='FeatureCollection',features=routes),open(D/'walks.geojson','w'))
disk('base',0,0,7.5,.75,0);disk('water',0,0,7,.1,.76)
for r,h,b in [(2,3,.8),(3,.35,3.8),(.6,2.65,4.15),(1.6,.3,6.8),(.32,1.4,7.1)]:disk('base',0,0,r,h,b)
for i,dx,dz,r,h,t in [('w289172814',10,-6,6,49,37.64),('w289172814',-32,9,3.5,30,10.53),('w289172814',-23,23,3.5,30,10.53),('w31879752',-11,7,4,30,8)]:
 a=P[i];x=a['x']+dx;z=a['z']+dz;b=a['ground'];disk('tower',x,z,r,h,b);disk('spire',x,z,r,t,b+h,1)
colors=dict(ground='b2aa90',road='656769',tram='393b3d',grass='789657',water='448794',canopy='507149',trunk='725743',path='e6cfa7',mass='c7bba9',base='aa8065',tower='ceb390',spire='3b554f',walk='f7ae32')
for name,ls in groups.items():
 o=tm.util.concatenate(ls);o.visual=tm.visual.TextureVisuals(material=tm.visual.material.PBRMaterial(name=name,baseColorFactor=list(bytes.fromhex(colors.get(name,'c78d64')))+[255],metallicFactor=0,roughnessFactor=.85,doubleSided=True));scene.add_geometry(o,node_name=name,geom_name=name)
scene.export(D/'Bendigo.glb')
