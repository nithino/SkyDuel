from OCP.IGESControl import IGESControl_Reader
from OCP.BRep import BRep_Tool
from OCP.TopLoc import TopLoc_Location
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.TopExp import TopExp_Explorer
from OCP.TopAbs import TopAbs_FACE,TopAbs_REVERSED
from OCP.TopoDS import TopoDS
import numpy as np,sys
r=IGESControl_Reader()
r.ReadFile(sys.argv[1])
r.TransferRoots()
print('shapes',r.NbShapes(),flush=True)
shape=r.OneShape()
BRepMesh_IncrementalMesh(shape,2.,False,.19,True)
e=TopExp_Explorer(shape,TopAbs_FACE)
vs=[];fs=[];ids=[];offset=0;i=0
while e.More():
 f=TopoDS.Face_s(e.Current());e.Next()
 loc=TopLoc_Location();mesh=BRep_Tool.Triangulation_s(f,loc)
 if mesh and mesh.NbTriangles():
  tr=loc.Transformation()
  v=np.array([mesh.Node(j+1).Transformed(tr).Coord() for j in range(mesh.NbNodes())])
  t=np.array([mesh.Triangle(j+1).Get() for j in range(mesh.NbTriangles())])-1
  if f.Orientation()==TopAbs_REVERSED:t=t[:,::-1]
  vs.append(v);fs.append(t+offset);ids.extend([i]*len(t));offset+=len(v)
 i+=1
v=np.vstack(vs);t=np.vstack(fs)
print(i,v.shape,t.shape,v.min(0),v.max(0))
np.savez('/tmp/f16cad.npz',v=v,t=t,ids=ids)
