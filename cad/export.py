import numpy as np,sys
d=np.load('/tmp/f16cad.npz');v=d['v'];t=d['t'];ids=d['ids']
colors={};faces=[]
for l in open(sys.argv[1],errors='ignore'):
 if l[72]=='D' and int(l[:8])==144 and int(l[73:80])%2==0:faces.append(-int(l[16:24]))
 if l.startswith('314,') and l[72]=='P':
  try:colors[int(l[64:72])]=tuple(round(float(x)*2.55) for x in l.split(',')[1:4])
  except:pass
cs=np.array([colors.get(f,(0,0,0)) for f in faces])
a=np.full((len(cs),3),np.inf);b=-a
for i in range(3):np.minimum.at(a,ids,v[t[:,i]]);np.maximum.at(b,ids,v[t[:,i]])
import json,struct
assert len(cs)==2112 and ids.max()==2111
# SolidWorks millimetres to glTF metres, nozzle axis on Y=0.
v=(v-[0,1867,-7717.6])*[-.001,.001,-.001]
data=bytearray();views=[];access=[];mats=[];prims=[]
def add(arr,typ):
 n=len(views)
 views.append(dict(buffer=0,byteOffset=len(data),byteLength=arr.nbytes))
 data.extend(arr.tobytes())
 item=dict(bufferView=n,componentType=5126 if typ=='VEC3' else 5125,count=len(arr),type=typ)
 if typ=='VEC3':item.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
 access.append(item)
 return n
palette={75:'232429',0:'777f89',28:'192335',128:'505864',150:'535c69',186:'423e3b',192:'be3823',202:'687889',214:'788595',219:'24415b',255:'cdd1d4'}
cs[138:144]=[28,28,28]
# These are ordinal IGES face numbers for the supplied SolidWorks export.
parts={
 'flapL':[0,1,6,7], 'flapR':[51,54,55,56,58],
 'slatL':[8,9,10,12,25], 'slatR':[29,30,31,32,46],
 'tailL':range(587,594), 'tailR':range(1485,1492),
 'rudder':[180,181,182,183,184,223],
 'noseDoor':range(1492,1542),'nose':range(1542,1667),
 'doorL':range(1667,1691),'mainL':range(1691,1842),
 'doorR':range(1898,1921),'mainR':range(1921,2065),
}
part=np.full(2112,'fixed',dtype='<U16')
for name,indices in parts.items():part[list(indices)]=name
nodes=[];meshes=[]
group=part[ids];surface=cs[ids,0]
for name in np.unique(group):
 prims=[]
 nodes.append(dict(name=str(name),mesh=len(meshes)))
 meshes.append(dict(primitives=prims,name=str(name)))
 for key,color in palette.items():
  faces=t[(group==name)&(surface==key)]
  if not len(faces):continue
  idx,inv=np.unique(faces.ravel(),return_inverse=True)
  pos=v[idx].astype('<f4')
  tri=inv.reshape(-1,3)
  ab=pos[tri[:,1]]-pos[tri[:,0]];ac=pos[tri[:,2]]-pos[tri[:,0]]
  n=np.cross(ab,ac);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-15)
  normal=np.zeros_like(pos)
  for col in tri.T:np.add.at(normal,col,n)
  length=np.linalg.norm(normal,axis=1)
  normal[length<1e-6]=[0,1,0]
  normal/=np.linalg.norm(normal,axis=1,keepdims=True)
  rgb=[(x/255)**2.2 for x in bytes.fromhex(color)]
  mat=dict(name='CAD'+str(key),doubleSided=True,pbrMetallicRoughness=dict(baseColorFactor=rgb+[1],roughnessFactor=.13 if key==219 else .53,metallicFactor=.72 if key==186 else .18))
  prims.append(dict(attributes=dict(POSITION=add(pos,'VEC3'),NORMAL=add(normal,'VEC3')),indices=add(inv.astype('<u4'),'SCALAR'),material=len(mats)))
  mats.append(mat)
doc=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=meshes,materials=mats,buffers=[dict(byteLength=len(data))],bufferViews=views,accessors=access)
j=json.dumps(doc).encode();j+=b' '*(-len(j)%4)
with open('F16-flight.glb','wb') as out:
 out.write(struct.pack('<4sIII4s',b'glTF',2,28+len(j)+len(data),len(j),b'JSON')+j+struct.pack('<I4s',len(data),b'BIN\0')+data)
assert sum(access[p["indices"]]["count"] for m in meshes for p in m["primitives"])==3*len(t)
print(len(t),len(data))
