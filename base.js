import * as T from 'three'
import {buildings,deck} from './islands.js'
export function airbase(scene){
 const blocks=[],lights=[]
 const block=(x,y,z,w,h,d,color,angle=0)=>blocks.push([x,y,z,w,h,d,color,angle])
 const white=0xe7e6d9,yellow=0xf3b930,asphalt=0x40474d
 block(-80,-4,0,480,8,3200,0x717b57)
 block(-144,.01,0,128,.025,2800,0x828789)
 block(-91,.03,0,30,.02,2790,0x535960)
 for(let z=-1390;z<1400;z+=15)block(-144,.033,z,128,.01,.06,0x646c71)
 for(let x=-205;x<-110;x+=15)block(x,.033,0,.06,.01,2800,0x676e70)
 block(-91,.06,0,.32,.01,2740,yellow)
 for(const z of [-1370,-1200,-700,0,700,1200,1370]){
  block(-62,.043,z,72,.014,44,0x54595e)
  block(-111,.063,z,158,.012,.42,yellow)
  for(const dx of [-60,-59,-57,-56])block(dx,.067,z,.36,.01,42,yellow)
  for(const s of [-1,1]){
   block(-55,.76,z+s*24,4,1.5,1,0xb52d23)
   for(let x=-89;x<-35;x+=11)lights.push([x,.21,z+s*22,0x328aff])
  }
 }
 for(const z of [1190,1210]){
  block(-140,.07,z,108,.01,.27,yellow)
  block(-177,.072,z,.26,.015,13,yellow)
 }
 block(0,.054,0,64,.017,3000,asphalt)
 for(const s of [-1,1]){
  block(s*30,.074,0,.52,.01,2996,white)
  for(let z=-1490;z<=1490;z+=30)lights.push([s*32,.24,z,0xfffce0])
  for(let x=-27;x<=27;x+=3)lights.push([x,.23,1496*s,0x32ff94])
  for(let i=0;i<6;i++)for(const side of [-1,1])block(side*(4+i*4.5),.085,s*1465,2.6,.012,43,white)
  for(const side of [-1,1]){
   block(side*16,.08,s*1190,7,.01,46,white)
   for(let j=0;j<20;j++)block(side*(2+(j*3.71)%6),.071,s*(1120+j*9),.14,.007,35+j*3,0x30363c)
  }
  const c=document.createElement('canvas');c.width=c.height=256
  const ctx=c.getContext('2d');ctx.font='bold 195px Arial';ctx.textAlign='center';ctx.fillStyle='#fff'
  ctx.fillText(s>0?'36':'18',128,200)
  const num=new T.Mesh(new T.PlaneGeometry(24,32),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true}))
  num.rotation.x=-Math.PI/2;num.rotateZ(s>0?0:Math.PI);num.position.set(0,deck+.1,s*1404);scene.add(num)
 }
 for(let z=-1350;z<=1350;z+=50)block(0,.08,z,.85,.01,26,white)
 for(const [x,z,w,d,h] of buildings){
  if(h===36){
   block(x,14,z,9,28,9,0xb7b7ad)
   for(let k=0;k<5;k++)block(x,6+k*4,z,9.1,1,9.1,0x495c64)
   block(x,28,z,19,2,19,0x37434b);block(x,31,z,16,5,16,0x224050)
   block(x,34,z,19,1,19,white);block(x,38,z,.4,8,.4,white)
   lights.push([x,42,z,0xff4343]);continue
  }
  block(x,h/2,z,w,h,d,0x69736b)
  block(x,h,z,w+1.6,1,d+2,0x565f60)
  block(x+w/2,h*.4,z,1,h*.8,d*.84,0x303940)
  for(let i=-4;i<=4;i++)block(x+w/2+.6,h*.4,z+i*d*.09,.35,h*.79,.23,0x849191)
  block(x+w/2+.5,h*.88,z,.45,.9,d,0xd3a341)
  for(let i=-4;i<=4;i++)block(x+w/2+.7,h*.73,z+i*d*.09,.24,1.7,d*.073,0x8faab2)
 }
 function batch(items,geometry,mat){
  const m=new T.InstancedMesh(geometry,mat,items.length),o=new T.Object3D()
  items.forEach(([x,y,z,w,h,d,color,r],i)=>{
   o.position.set(x,deck+y,z);o.scale.set(w,h,d);o.rotation.y=r||0;o.updateMatrix()
   m.setMatrixAt(i,o.matrix);m.setColorAt(i,new T.Color(color))
  })
  scene.add(m)
 }
 batch(blocks,new T.BoxGeometry(),new T.MeshStandardMaterial())
 batch(lights.map(([x,y,z,c])=>[x,y,z,.35,.35,.35,c]),new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial())
}

// Soft aircraft footprint projected onto the flat airfield.
export function footprint(scene){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const c=canvas.getContext('2d')
 c.translate(256,256);c.scale(26,26)
 c.filter='blur(5px)'
 c.fillStyle='#0c1420'
 for(const s of [-1,1]){
  c.save();c.scale(s,1);c.beginPath();c.moveTo(0,-7.6)
  for(const [x,z] of [[.53,-5.3],[.8,-2],[1.4,-.46],[4.9,2.2],[4.9,3.38],[1.1,3.38],[1.1,4.6],[2.9,6.2],[2.7,7.1],[.6,6.63],[0,7.15]])c.lineTo(x,z)
  c.fill()
  for(const x of [1.6,2.7,4.9]){
   c.beginPath();c.ellipse(x,1.57,x<2?.4:.14,2.26,0,0,7);c.fill()
  }
  c.restore()
 }
 const m=new T.Mesh(new T.PlaneGeometry(19.7,19.7),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false}))
 m.rotation.order='YXZ';m.rotation.x=-Math.PI/2;scene.add(m)
 return (p,root)=>{
  const height=root.position.y-deck
  m.visible=!!p&&!p.dead&&height<95&&Math.abs(root.position.z)<1590&&root.position.x>-310&&root.position.x<150
  if(!m.visible)return
  m.position.set(root.position.x+height*.55,deck+.13,root.position.z+height*.42)
  m.rotation.y=p.yaw;m.material.opacity=.52*(1-height/95)
 }
}
