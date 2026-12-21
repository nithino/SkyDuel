import {paint,finishCAD} from './detail.js'
import * as T from './three.module.js'
import {GLTFLoader} from './addons/loaders/GLTFLoader.js'
import {clone} from './addons/utils/SkeletonUtils.js'

// Keep the pilot's asset local, even when connected to a remote host.
export async function loadAirframe(file,planes,cad=false){
 const manager=new T.LoadingManager()
 manager.setURLModifier(url=>{
  if(!/^(blob:|data:)/.test(url))throw Error('Use a self-contained GLB')
  return url
 })
 const {scene}=await new GLTFLoader(manager).parseAsync(await file.arrayBuffer(),'')
 if(cad){
  scene.traverse(m=>{
   if(m.isMesh&&m.material.name==='CAD214')m.material.color.set(0x788595)
  })
  finishCAD(scene)
  const instances=planes.map((_,i)=>i?clone(scene):scene)
  planes.forEach((plane,i)=>plane.install(instances[i],true))
  return
 }
 const bounds=new T.Box3().setFromObject(scene),size=bounds.getSize(new T.Vector3())
 if(!(size.z>0)||!Number.isFinite(size.z))throw Error('Missing geometry')
 const center=bounds.getCenter(new T.Vector3())
 scene.position.sub(center)
 for(const [i,plane] of planes.entries()){
  const group=new T.Group()
  group.scale.setScalar(15/size.z)
  group.add(i?clone(scene):scene)
  plane.install(group)
 }
}
