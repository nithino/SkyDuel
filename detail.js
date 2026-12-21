import * as T from './three.module.js'
// Planar paint sheets in aircraft metres. Draw fasteners into the map
// so that they cost no extra draw calls at chase-camera distance.
let sharedMap
export function paint(body){
 if(!sharedMap){
 const canvas=document.createElement('canvas')
 canvas.width=2730;canvas.height=4096
 const ctx=canvas.getContext('2d')
 ctx.scale(canvas.width/12,canvas.height/18);ctx.translate(6,9)
 ctx.fillStyle='#84919e';ctx.fillRect(-6,-9,12,18)
 let seed=16
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let i=0;i<70000;i++){
  ctx.fillStyle=random()>.5?'#0d20300c':'#ffffff14'
  ctx.fillRect(random()*12-6,random()*16-8,.016,.025+random()*.13)
 }
 function line(x,z,u,v){
  ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(u,v)
  ctx.strokeStyle='#27394b99';ctx.lineWidth=.007;ctx.stroke()
  ctx.strokeStyle='#eaf4ff77';ctx.lineWidth=.006;ctx.translate(.01,.01);ctx.stroke();ctx.translate(-.01,-.01)
  for(let i=0,n=Math.hypot(u-x,v-z)*14;i<n;i++){
   ctx.fillStyle='#223040ab';ctx.fillRect(x+(u-x)*i/n+.025,z+(v-z)*i/n+.025,.012,.012)
  }
 }
 for(const s of [-1,1]){
  ctx.save();ctx.scale(s,1)
  ctx.fillStyle='#647383';ctx.beginPath();ctx.moveTo(0,-2.25);ctx.lineTo(.73,-1.8);ctx.lineTo(1.29,-.55);ctx.lineTo(1.22,6);ctx.lineTo(0,6);ctx.fill()
  for(const z of [-5.7,-5.1,-4.75,-2.48,-1.7,-.52,.15,1.25,2.28,2.92,3.45,4.09,4.94,5.34])line(0,z,1.39,z)
  for(const x of [.24,.62,.81,1.16,1.47,1.8,2.58,3.15,4.25,4.69])line(x,x<1?-5.8:-2,x,5.5)
  for(const z of [1.63,2.74,3.27])line(1.3,z,4.86,z)
  line(1.44,-.56,4.84,2.25)
  for(let i=0;i<8;i++){
   const x=.47+i%2*.46,z=-1.22+Math.floor(i/2)*1.55
   ctx.strokeStyle='#273949';ctx.lineWidth=.013;ctx.beginPath();ctx.roundRect(x-.119,z,.235,.36,.06);ctx.stroke()
   ctx.fillStyle='#223141';ctx.fillRect(x-.055,z+.08,.11,.028)
  }
  for(let i=0;i<10;i++){ctx.fillStyle='#1c2637';ctx.fillRect(.9,-.56+i*.044,.18,.017)}
  ctx.font='bold .091px sans-serif';ctx.fillStyle='#293847'
  ctx.fillText('NO STEP',1.6,2.81);ctx.fillText('NO STEP',3.43,2.81)
  ctx.restore()
 }
 ctx.fillStyle='#364455';ctx.beginPath();ctx.arc(-3.2,2,.41,0,Math.PI*2);ctx.fill()
 ctx.fillRect(-3.93,1.875,1.46,.25)
 ctx.fillStyle='#b1bbc2';ctx.beginPath()
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5-Math.PI/2,r=i%2?.14:.36
  ctx.lineTo(-3.2+r*Math.cos(a),2+r*Math.sin(a))
 }
 ctx.fill()
 for(let i=0;i<470;i++){
  const x=random()*10-5,z=random()*14-7
  ctx.fillStyle=random()>.5?'#d4dce610':'#161c260e'
  ctx.fillRect(x,z,.003+random()*.017,random()*.5)
 }
 for(const s of [-1,1]){
  const wash=ctx.createLinearGradient(0,3.2,0,6.8)
  wash.addColorStop(0,'#252d3600');wash.addColorStop(1,'#241e1b6b')
  ctx.fillStyle=wash;ctx.fillRect(0,3.2,s*.8,3.6)
  for(let i=0;i<18;i++)line(s*(1.3+i*.08),5.18+i*.072,s*(1.3+i*.08),5.19+i*.072)
  line(s*1.11,5.32,s*2.87,6.42)
  line(s*1.22,6.64,s*2.86,6.62)
  line(s*1.42,2.55,s*3.66,2.93)
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 sharedMap=tex
 }
 body.traverse(m=>{
  if(!m.isMesh||m.material.color.getHex()!==0x788595||m.rotation.z)return
  const pos=m.geometry.attributes.position,uv=[]
  for(let i=0;i<pos.count;i++)uv.push((pos.getX(i)+m.position.x+6)/12,1-(pos.getZ(i)+m.position.z+9)/18)
  m.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  m.material.color.set(0xffffff);m.material.map=sharedMap
 })
}


// Separate side projection for the fin and fuselage. Use one sheet per
// side so lettering remains readable on the mirrored surface.
const liveries=new Map()
function sidePaint(side){
 if(liveries.has(side))return liveries.get(side)
 const canvas=document.createElement('canvas')
 canvas.width=4096;canvas.height=1280
 const c=canvas.getContext('2d')
 c.scale(256,256);c.translate(8,3.5)
 const g=c.createLinearGradient(0,-1,0,.75)
 g.addColorStop(0,'#616f7e');g.addColorStop(.52,'#788491');g.addColorStop(1,'#adbac4')
 c.fillStyle=g;c.fillRect(-8,-3.5,16,5)
 c.save();c.scale(-side,1)
 c.fillStyle='#737f8b';c.fillRect(3.6,-3.5,4,2.42)
 c.fillStyle='#27323f';c.fillRect(4,-3.35,4,.31)
 c.fillStyle='#bc8140';c.fillRect(4,-3.08,4,.065)
 c.strokeStyle='#26323c90';c.lineWidth=.009
 for(const y of [-2.91,-2.36,-1.66,-1.22,-.98,-.77,-.36,.16,.49]){
  c.beginPath();c.moveTo(y<-1?3.4:-6,y);c.lineTo(7.6,y);c.stroke()
 }
 for(let z=-5.4;z<7;z+=.82){
  c.beginPath();c.moveTo(z,-1.11);c.lineTo(z,1);c.stroke()
  for(let j=-1;j<1;j+=.054){c.fillStyle='#202c3a85';c.fillRect(z+.018,j,.008,.009)}
 }
 for(let z=3.6;z<6.7;z+=.43){
  c.beginPath();c.moveTo(z,-1.13);c.lineTo(z+1.5,-3.12);c.stroke()
 }
 c.fillStyle='#29323c';c.fillRect(5.8,-1.5,.53,.078)
 c.restore()
 c.fillStyle='#202934';c.textAlign='center'
 c.font='900 154px Arial';c.save();c.scale(1/256,1/256);c.fillText('SD',-side*5.72*256,-2.175*256)
 c.font='bold 71px monospace';c.fillText('AF  505',-side*5.46*256,-1.795*256)
 c.font='bold 21px monospace';c.fillStyle='#e6e6dc';c.fillText('SKYDUEL',-side*6.55*256,-3.13*256)
 c.fillStyle='#d9af4a';c.fillRect(-side*3.35*256-47,-.34*256,94,21)
 c.fillStyle='#2b343b';c.font='bold 19px monospace';c.fillText('RESCUE',-side*3.35*256,-.274*256)
 c.restore()
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 liveries.set(side,tex);return tex
}

export function finishCAD(root){
 const maps=[sharedMap,sidePaint(-1),sidePaint(1)]
 root.traverse(m=>{
  if(!m.isMesh)return
  const mat=m.material,g=m.geometry
  if(mat.name==='CAD75'){mat.color.set(0x202125);mat.roughness=.93;mat.metalness=0}
  if(mat.name==='CAD186'){mat.color.set(0x544e49);mat.metalness=.78;mat.roughness=.35}
  if(mat.name==='CAD255'){mat.color.set(0xb9c2c8);mat.roughness=.55}
  if(mat.name==='CAD219'){mat.color.set(0x1e3242);mat.roughness=.085;mat.metalness=.65}
  if(mat.name!=='CAD214'&&mat.name!=='CAD202')return
  const pos=g.attributes.position,normal=g.attributes.normal,uv=[]
  const groups=[[],[],[]]
  for(let i=0;i<g.index.count;i+=3){
   const a=g.index.getX(i),b=g.index.getX(i+1),d=g.index.getX(i+2)
   const side=(Math.abs(normal.getX(a))+Math.abs(normal.getX(b))+Math.abs(normal.getX(d)))>1.87
   groups[side?(pos.getX(a)<0?1:2):0].push(a,b,d)
  }
  // Keep existing CAD normals. Split vertices where projections meet.
  const remap=new Map(),coords=[],normals=[],indices=[]
  g.clearGroups()
  const materials=maps.map((map,k)=>{
   const material=mat.clone()
   material.color.set(0xffffff);material.map=map
   material.bumpMap=map;material.bumpScale=.0025
   material.roughnessMap=map;material.roughness=.97;material.metalness=.16
   g.addGroup(indices.length,groups[k].length,k)
   for(const i of groups[k]){
    const key=i*3+k
    if(!remap.has(key)){
     remap.set(key,coords.length/3)
     const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
     coords.push(x,y,z);normals.push(normal.getX(i),normal.getY(i),normal.getZ(i))
     if(k)uv.push(.5+(k===1?z:-z)/16,.3+y/5)
     else uv.push(.5+x/12,.5-z/18)
    }
    indices.push(remap.get(key))
   }
   return material
  })
  g.setIndex(indices)
  for(const [name,data,n] of [['position',coords,3],['normal',normals,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,n))
  m.material=materials
 })
}
