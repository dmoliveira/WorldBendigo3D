from pathlib import Path
import trimesh as tm,json
D=Path(__file__).resolve().parents[1]/'data'
s=tm.Scene()
def block(name,dim,pos,col):
 o=tm.creation.box(dim);o.apply_translation(pos);o.visual.face_colors=col+[255];s.add_geometry(o,node_name=name,geom_name=name)
L,W,H=21.5,18.3,9.32
block('floor',[L,.1,W],[0,-.05,0],[150,103,72])
openings=[]
for axis,side,ratios in [(0,-1,[.33,.78]),(0,1,[.33]),(1,-1,[.5]),(1,1,[.5])]:
 length,other=(L,W) if axis==0 else (W,L)
 cursor=-length/2
 def wall(start,end,y,h,label):
  pos=[(start+end)/2,y,side*(other/2+.1)];dim=[end-start,h,.2]
  block(label+str(len(s.geometry)),dim[::-1] if axis else dim,pos[::-1] if axis else pos,[224,206,169])
 for frac in ratios:
  c=(frac-.5)*length;w=1.72
  wall(cursor,c-w/2,H/2,H,'wall');wall(c-w/2,c+w/2,(H+2.10)/2,H-2.10,'header');cursor=c+w/2
  openings.append(dict(along='z' if axis else 'x',side=side,centre=c,width=w,height=2.10))
 wall(cursor,length/2,H/2,H,'wall')
s.export(D/'Hall-study.glb')
json.dump(dict(source='Town Hall venue guide pp 7 and 9',room=[L,H,W],planLabel=[21,17.5],pendantClearance=7.62,openingsApproximate=openings,warning='Side door size reused for all prototype gaps. Position and end doors inferred. Local frame only.'),open(D/'hall.json','w'),indent=2)
