import numpy as np,math
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter
def read(x,y):
 a=np.asarray(Image.open(f'{x}_{y}.png')).astype(float);return a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
a=np.block([[read(x,y) for x in range(29515,29519)] for y in range(19983,19988)])
z,x=np.mgrid[-2780:981:10,-1040:1961:10]
lon=x/89295+144.278283493;lat=-z/110979-36.75960689
u=((lon+180)/360*32768-29515)*256-.5;v=((1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)*16384-19983)*256-.5
g=map_coordinates(a,[v,u],order=1);print(g.min(),g.max(),g[278,104],u.min(),u.max(),v.min(),v.max());np.save('data/heights.npy',np.round(gaussian_filter(g,1.2),2).astype('float32'))
