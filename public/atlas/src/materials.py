import numpy as np,json
from scipy.ndimage import gaussian_filter
from PIL import Image
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'materials'
rng=np.random.default_rng(1881)
n=1024
y,x=np.mgrid[:n,:n]/n
def cloud(s):
 a=gaussian_filter(rng.normal(size=x.shape),s,mode='wrap');return a/a.std()
grain=cloud(.6);p=cloud(3);q=cloud(15);r=cloud(48)
catalog={}
for name,col,m,rough,metal,scale,bump in [
('Harcourt_proxy','9f928a',2,.24,0,0,.003),('sandstone','c9ad83',4,.78,0,4,.009),('brick','934d38',2,.81,0,8,.008),('bluestone','615f62',3,.75,0,5,.009),('marble','e0dcd2',3,.19,0,5,.001),('asphalt','524f4c',3,.90,0,0,.006),('path','beab90',4,.83,0,4,.006),('copper','568577',2,.56,0,0,.003),('slate','525965',3,.7,0,10,.009),('lawn','717d3e',4,.95,0,0,.018),('timber','905b38',2,.55,0,12,.004),('iron','363938',1,.44,1,0,.002)]:
 a=grain*.06+p*.04+q*.035+r*.035;h=.075*grain+.04*p+.025*q
 if name=='Harcourt_proxy':a+=.19*np.tanh(p*2)+.09*grain
 if name=='marble':a=.012*q-.27*np.exp(-abs(p*.12+q*.4+r)*14);h*=.08
 if name=='timber':a+=.09*np.sin(2*np.pi*(x*112+q*.25+r))
 if name=='lawn':a+=grain*.14+.09*r
 if name=='copper':a+=.14*q+.08*r
 rgb=np.array(list(bytes.fromhex(col)))*(1+a[:,:,None])
 if scale:
  ny=scale*(3 if name=='brick' else 2 if name in ['sandstone','bluestone'] else 1);nx=1 if name=='timber' else scale
  v=y*ny;u=x*nx+(.5*(np.floor(v)%2) if name in ['brick','sandstone','bluestone','slate'] else 0)
  dist=np.minimum(abs((u+.5)%1-.5)/nx,abs((v+.5)%1-.5)/ny)*m
  joint=np.clip((.013-dist+.001*p)/.006,0,1)
  rgb*=1+.06*rng.normal(size=(ny,nx))[np.floor(v).astype(int),np.floor(u).astype(int)%nx,None]
  rgb=rgb*(1-joint[:,:,None])+joint[:,:,None]*(162 if name=='brick' else 65)*(1+.04*grain[:,:,None]);h-=joint*.8
 def grad(i):return (np.roll(h,-1,i)-np.roll(h,1,i))*n*bump/(2*m)
 N=np.stack([-grad(1),grad(0),np.ones_like(x)],2);N/=np.linalg.norm(N,axis=2,keepdims=True)
 for typ,img in [('color',rgb),('normal',(N+1)*127.5),('orm',np.stack([np.clip(.98+h*.35,0,1),np.clip(rough+a*.32,.04,1),np.full_like(x,metal)],2)*255)]:
  Image.fromarray(np.clip(img,0,255).astype('uint8')).save(out/(name+'_'+typ+'.png'))
 catalog[name]=dict(tileMetres=m,reliefMetres=bump)
json.dump(catalog,open(out/'catalog.json','w'),indent=2)
