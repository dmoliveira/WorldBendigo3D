import glob,xml.etree.ElementTree as E,json,collections
N={};W={};R={}
for path in sorted(glob.glob('osm??')):
 for el in E.parse(path).getroot():
  if 'id' not in el.attrib:continue
  i=el.get('id');t={c.get('k'):c.get('v') for c in el.findall('tag') if c.get('k').split(':')[0] in 'name access foot oneway steps step_count incline amenity leisure tourism historic highway building natural railway water landuse height levels barrier bridge layer tunnel surface material roof denomination religion public_transport garden_type man_made waterway shop footway'.split() and 'name:' not in c.get('k')}
  if el.tag=='node':N[i]=([float(el.get('lon')),float(el.get('lat'))],t)
  if el.tag=='way':W[i]=([n.get('ref') for n in el.findall('nd')],t)
  if el.tag=='relation' and t.get('name'):R[i]=([(m.get('ref'),m.get('role')) for m in el.findall('member') if m.get('type')=='way'],t)
F=[]
def emit(i,k,c,t):
 if not t or not c:return
 if 'name' in t and (set(t)&set('tourism historic railway leisure amenity building'.split()) or i.startswith('r')):print(i,t['name'])
 F.append(dict(type='Feature',id=i,geometry=dict(type=k,coordinates=c),properties=t))
for i,(c,t) in N.items():emit('n'+i,'Point',c,t)
for i,(ns,t) in W.items():
 if not ns:continue
 c=[N[n][0] for n in ns];p=len(c)>3 and c[0]==c[-1] and not ('highway' in t or 'railway' in t or 'barrier'in t)
 emit('w'+i,'Polygon' if p else 'LineString',[c] if p else c,t)
for i,(ws,t) in R.items():
 for j,(w,r) in enumerate(ws):
  if r=='outer' and w in W and W[w][0][0]==W[w][0][-1]:emit('r'+i+'_'+str(j),'Polygon',[[N[n][0] for n in W[w][0]]]+([[N[n][0] for n in W[h][0]] for h,z in ws if z=='inner'] if i=='7324151' else []),t)
print(collections.Counter(a['geometry']['type'] for a in F))
json.dump(dict(type='FeatureCollection',attribution='© OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright',features=F),open('data/city.geojson','w'),separators=(',',':'))
