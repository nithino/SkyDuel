import {rigAircraft,deflection} from './rig.js'
import {paint} from './detail.js'
import * as T from './three.module.js'
export function fighter(scene,red){
 const root=new T.Group(),body=new T.Group()
 scene.add(root);root.add(body)
 const gray=0x788595,light=0xaab5c0,dark=0x394454,trim=red?0xd44331:0xf2ad31
 function part(g,color,parent=body,options={}){
  const obj=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.48,metalness:.22,...options}))
  parent.add(obj);return obj
 }
 function hull(rows,color,x=0,y=0,options={}){
  const pts=[],idx=[],n=48
  rows.forEach(([z,w,h,l=0],j)=>{
   for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n,k=j*n+i,b=j*n+(i+1)%n
    pts.push(w*Math.cos(a),l+h*Math.sin(a),z)
    if(j)idx.push(k-n,b-n,k,b-n,b,k)
   }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals()
  const m=part(g,color,body,options);m.position.set(x,y,0);return m
 }
 function plate(points,color,thick=.065,parent=body){
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,z)))
  const geo=new T.ExtrudeGeometry(shape,{depth:thick,bevelSize:.014,bevelThickness:.014,bevelSegments:2})
  geo.translate(0,0,-thick/2);geo.rotateX(Math.PI/2)
  return part(geo,color,parent)
 }
 function seam(points,color=dark){
  const g=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p)))
  body.add(new T.Line(g,new T.LineBasicMaterial({color,transparent:true,opacity:.65})))
 }
 hull([[-8.3,.008,.008,-.24],[-7.9,.055,.055,-.22],[-7.4,.23,.23,-.17],[-6.7,.41,.42,-.1],[-5.8,.53,.54]],0x515967)
 hull([[-5.81,.53,.54],[-4,.62,.64],[-2,.79,.73],[0,.92,.86],[2,.89,.87],[4,.81,.81],[5.45,.69,.69]],gray)
 hull([[-5.25,0,0],[-4.7,.31,.42],[-3.96,.435,.68],[-3.33,.46,.73],[-2.5,.44,.58],[-1.44,.32,.31],[-1,0,0]],0x203747,0,.52,{roughness:.095,metalness:.5,transparent:true,opacity:.52,depthWrite:false})
 hull([[-2.57,.453,.595],[-2.49,.454,.593]],dark,0,.52)
 hull([[-2.4,.43,.44],[-1,.42,.4],[2,.28,.31],[4,.22,.3]],gray,0,.58)
 function oval(x,y,z,w,h,d,color){
  const m=part(new T.SphereGeometry(1,36,24),color)
  m.scale.set(w,h,d);m.position.set(x,y,z);return m
 }
 oval(0,.63,-3.56,.385,.17,1.31,0x101922)
 oval(0,.79,-3.42,.26,.26,.25,0x37483c)
 oval(0,1.02,-3.58,.148,.166,.17,0xd5d8d8)
 oval(0,1.045,-3.67,.145,.095,.104,0x10151d)
 oval(0,.94,-3.72,.09,.086,.076,0x464f48)
 oval(0,.85,-3.05,.226,.23,.11,0x222931)
 oval(0,.71,-4.29,.29,.123,.34,0x212b34)
 for(const side of [-1,1]){
  oval(.215*side,.815,-3.66,.074,.078,.268,0x475745)
  hull([[-4.86,0,0],[-3.75,.045,.045],[-2.5,.04,.04],[-1.68,0,0]],dark,.405*side,.645)
  for(let i=0;i<2;i++){
   const vane=part(new T.BoxGeometry(.034,.087,.35),dark)
   vane.position.set(side*(.105+i*.121),.525,-5.57);vane.rotation.x=-.15
  }
 }
 // Chin inlet and lower duct
 hull([[-3.35,.63,.32],[-3.2,.71,.41],[-2,.76,.49],[0,.78,.48],[2,.67,.31],[4,0,0]],light,0,-.59)
 hull([[-3.36,0,0],[-3.355,.59,.29]],0x111821,0,-.59)
 const tails=[],flaps=[]
 for(const s of [-1,1]){
  const wing=(pts,c,t,parent)=>plate(pts.map(([x,z])=>[s*x,z]),c,t,parent)
  wing([[.4,-4.3],[.72,-3.6],[1.43,-1.04],[4.84,1.81],[4.84,2.97],[1.2,2.97],[1.06,5.85],[.44,5.32]],gray,.135)
  wing([[1.31,-1.11],[4.86,1.79],[4.86,1.94],[1.31,-.85]],light,.14)
  hull([[-3.9,0,0],[-1,.42,.19],[1,.51,.26],[3,.47,.24],[5.64,.21,.12],[5.94,0,0]],gray,s*.77)
  hull([[.98,.008,.008],[1.42,.079,.079],[3.37,.079,.079],[3.45,0,0]],light,s*4.91)
  hull([[1.65,.084,.084],[1.83,.084,.084]],trim,s*4.91)
  const flap=wing([[1.42,0],[4.76,0],[4.73,.46],[1.42,.46]],0x687889,.09)
  flap.position.z=2.99;flaps.push([flap,s])
  const tail=wing([[.93,-1.89],[2.84,-.13],[2.68,1.43],[.89,1.06]],gray,.09)
  tail.position.set(0,-.11,5.29);tails.push([tail,s])
  const vent=wing([[0,2.1],[.65,3.36],[.66,4.13],[0,3.75]],light)
  vent.rotation.z=-s*1.17;vent.position.set(s*.71,-.49,0)
  for(const path of [[[1.46,-.51],[4.78,2.21]],[[1.4,2.9],[4.77,2.9]],[[2.5,.39],[2.5,2.9]],[[3.74,1.44],[3.74,2.91]],[[1.62,.2],[2.18,.63],[2.18,1.81],[1.62,1.81],[1.62,.2]]])
   seam(path.map(([x,z])=>[x*s,.085,z]))
  const lamp=s>0?0x13ff99:0xff2812
  part(new T.SphereGeometry(.06,10,8),lamp,body,{emissive:lamp}).position.set(s*4.93,.055,3.29)
 }
 // Dorsal fairing, swept fin and cap
 hull([[.38,0,0],[2,.29,.37],[4.8,.23,.37],[5.9,.16,.22],[6,.01,.01]],gray,0,.77)
 function fin(points,c,t){plate(points,c,t).rotation.z=Math.PI/2}
 fin([[.76,1.36],[3.54,4.24],[3.54,5.36],[3.25,5.34],[3.25,4.87],[1.21,4.14],[1.21,5.09],[.77,5.05]],gray,.135)
 fin([[3.29,4],[3.54,4.24],[3.54,5.36],[3.29,5.34]],trim,.15)
 const rudder=plate([[0,0],[2.04,.73],[2.04,1.18],[0,.93]],dark,.14)
 rudder.geometry.rotateZ(Math.PI/2);rudder.position.set(0,1.21,4.16)
 const hingeAxis=new T.Vector3(0,1,.36).normalize()
 for(const s of [-1,1]){
  const c=document.createElement('canvas');c.width=c.height=256
  const ctx=c.getContext('2d');ctx.fillStyle='#192739';ctx.textAlign='center';ctx.font='bold 116px Arial'
  ctx.fillText('SD',128,121);ctx.font='bold 66px monospace';ctx.fillText(red?'016':'007',128,202)
  const m=part(new T.PlaneGeometry(1,1),0xffffff,body,{map:new T.CanvasTexture(c),transparent:true})
  m.position.set(.094*s,2.17,3.92);m.rotation.y=s*Math.PI/2
 }
 paint(body)
 // Wingtip rail fins and aft antenna housings
 for(const s of [-1,1]){
  for(const z of [1.78,3.27])for(const k of [-1,1]){
   const f=plate([[0,-.32],[.19,.04],[.19,.14],[0,.11]],light,.012)
   f.position.set(4.91*s,0,z);f.rotation.z=k*.85+(s<0?Math.PI:0)
  }
  hull([[4.8,0,0],[5.25,.15,.12],[5.89,.115,.09],[5.91,0,0]],dark,s*1.02,.055)
  oval(s*1.02,.055,5.9,.076,.067,.026,0xd9dcde)
 }
 hull([[4.22,0,0],[4.47,.094,.081],[5.46,.085,.072],[5.52,0,0]],dark,0,3.52)
 for(const z of [5.47,5.63,5.74]){
  const rim=part(new T.TorusGeometry(.704,.018,8,64),0x939496);rim.position.z=z
 }
 // Segmented exhaust petals
 hull([[5.4,.7,.7],[5.8,.69,.69],[6.55,.54,.54],[6.56,.48,.48],[6.49,0,0]],0x242933)
 for(let i=0;i<20;i++){
  const g=new T.CylinderGeometry(.555,.71,.84,4,1,true,i*Math.PI/10,.296)
  g.rotateX(Math.PI/2)
  part(g,i%2?0x51525a:0x666971).position.z=6.15
 }
 const core=part(new T.CircleGeometry(.476,48),0xffffff)
 core.position.z=6.57
 for(let j=0;j<5;j++){
  const rim=part(new T.TorusGeometry(.115+j*.083,.012,8,54),0x302823)
  rim.position.z=6.582
 }
 const flame=part(new T.ConeGeometry(.47,1,32,1,true),0xffa864,body,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
 flame.geometry.translate(0,.5,0);flame.rotation.x=Math.PI/2;flame.position.z=6.58
 const beam=part(new T.BoxGeometry(.1,.1,65),0xffda66,root,{emissive:0xffbd45})
 beam.position.z=-52
 function animate(p){
  body.rotation.x=p.alpha
  if(updateRig)updateRig(p)
  else{
   const surface=deflection(p)
   rudder.quaternion.setFromAxisAngle(hingeAxis,surface.yaw)
   for(const [m,s] of tails)m.rotation.x=surface.tail(s)
   for(const [m,s] of flaps)m.rotation.x=surface.flap(s)
  }
  const burn=Math.max(0,(p.power-.85)/.15)
  flame.visible=burn>0;flame.scale.y=burn*(3.8+Math.random()*.4)
  flame.material.opacity=burn*.43
  core.material.color.setRGB(.014+p.power*.17,.01+p.power*.043,.011)
  core.material.emissive.setRGB(burn*2,burn*.75,burn*.31)
 }
 const original=[...body.children].filter(m=>m!==flame)
 let external=null,updateRig=null
 function install(group,cad=false){
  updateRig=cad?rigAircraft(group):null
  flame.position.z=cad?7.08:6.58
  core.position.z=cad?7.09:6.57
  if(external)body.remove(external)
  original.forEach(m=>m.visible=false)
  core.visible=cad;external=group;body.add(group)
 }
 return {root,beam,animate,install}
}
