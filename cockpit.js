import * as T from './three.module.js'
import {RoundedBoxGeometry} from './addons/geometries/RoundedBoxGeometry.js'

// Cabin coordinates in metres, with the eye at the origin looking down -Z.
export function createCabin(){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.01,5)
 const ray=new T.Raycaster(),controls=[],screens=[]
 const charcoal=0x1d252c,edge=0x424e56
 const state={range:4,metric:false,bright:true,nav:false,engine:true,hud:true}
 scene.add(new T.HemisphereLight(0xe8f6ff,0x768391,1.45))
 const light=new T.DirectionalLight(0xfff0d6,2.3)
 light.position.set(-2,4,2);scene.add(light)
 function mount(g,m,x,y,z){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);scene.add(o);return o
 }
 function box(x,y,z,w,h,d,c=charcoal){
  return mount(new RoundedBoxGeometry(w,h,d,2,.006),new T.MeshStandardMaterial({color:c,roughness:.65}),x,y,z)
 }
 function display(x,y,z,w,h,transparent=false){
  const canvas=document.createElement('canvas')
  canvas.height=h<.04?96:transparent?1024:512;canvas.width=Math.round(canvas.height*w/h)
  const ctx=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  const obj=mount(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent,depthWrite:!transparent}),x,y,z)
  if(h>.04)screens.push(tex);ctx.scale(canvas.width/400,canvas.height/400)
  return {ctx,obj}
 }
 const mint='#99ffd0',amber='#ffbe65'
 function text(c,t,x,y,n=24,color=mint){
  c.font='bold '+n+'px monospace';c.textAlign='center';c.fillStyle=color;c.fillText(t,x,y)
 }
 function line(c,x,y,u,v,color=mint,width=2){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 function reset(c){c.fillStyle=state.bright?'#051b1d':'#02090b';c.fillRect(0,0,400,400)}
 function button(x,y,label,act){
  const b=box(x,y,-.711,.067,.034,.022,edge)
  const {ctx}=display(x,y,-.699,.062,.027)
  ctx.fillStyle='#24303a';ctx.fillRect(0,0,400,400)
  text(ctx,label,200,272,112,'#e5eae8')
  b.userData.press=act;controls.push(b)
 }
 const radar=display(-.293,-.352,-.725,.214,.202).ctx
 const engine=display(.293,-.352,-.725,.214,.202).ctx
 const center=display(0,-.373,-.725,.229,.2).ctx
 const hud=display(0,.013,-.81,.49,.46,true)
 box(0,-.745,-.82,1.55,1,.16)
 const stick=box(.337,-.425,-.425,.049,.177,.054,0x151a20)
 const hat=box(0,.083,0,.073,.071,.068,0x29323a)
 stick.add(hat)
 const trigger=box(-.017,.091,.036,.023,.02,.008,0x9d3025)
 stick.add(trigger)
 const lever=box(-.329,-.435,-.454,.105,.06,.065,0x303941)
 for(const s of [-1,1]){
  box(.352*s,-.521,-.475,.161,.065,.431,0x10161b)
  for(let j=0;j<6;j++)box(s*.399,-.483,-.38-j*.035,.022,.011,.019,edge)
 }
 const needles=[]
 for(let i=-1;i<=1;i++){
  const x=i*.138
  const bezel=mount(new T.CylinderGeometry(.062,.062,.018,48),new T.MeshStandardMaterial({color:edge}),x,-.588,-.718)
  bezel.rotation.x=Math.PI/2
  const gauge=display(x,-.588,-.707,.111,.111)
  const c=gauge.ctx
  c.fillStyle='#0c1319';c.fillRect(0,0,400,400)
  for(let tick=0;tick<=20;tick++){
   const angle=(tick/20-.5)*4.6
   const u=Math.sin(angle),v=-Math.cos(angle)
   line(c,200+u*149,200+v*149,200+u*178,200+v*178,'#e3e6d8',tick%5?4:10)
  }
  text(c,['PWR','G','AOA'][i+1],200,314,44,'white')
  const needle=box(x,-.588,-.702,.004,.041,.003,0xff9f37)
  needle.geometry.translate(0,.02,0);needles.push(needle)
 }
 box(0,-.235,-.824,1.14,.053,.19,0x13191f)
 box(0,-.216,-.819,.516,.055,.159)
 for(const s of [-1,1]){
  box(.293*s,-.368,-.768,.262,.29,.08,0x10151a)
  box(.293*s,-.352,-.732,.229,.218,.012,edge)
  box(.537*s,-.292,-.58,.076,.066,.86).rotation.y=s*.17
  box(.474*s,-.393,-.438,.104,.19,.61,edge)
  box(.253*s,.014,-.811,.012,.49,.025,edge).rotation.z=-s*.029
  box(.238*s,.243,-.81,.014,.067,.018,edge).rotation.z=s*.58
  for(let i=0;i<5;i++){
   const screw=mount(new T.CylinderGeometry(.004,.004,.005,12),new T.MeshStandardMaterial({color:0x89929c}),s*.413,-.25-i*.049,-.726)
   screw.rotation.x=Math.PI/2
  }
 }
 box(0,-.365,-.77,.27,.295,.081)
 button(-.369,-.485,'RNG-',()=>state.range=Math.max(1,state.range/2))
 button(-.293,-.485,'RNG+',()=>state.range=Math.min(16,state.range*2))
 button(-.217,-.485,'MAP',()=>state.nav=!state.nav)
 button(.217,-.485,'ENG',()=>state.engine=!state.engine)
 button(.293,-.485,'BRT',()=>state.bright=!state.bright)
 button(.369,-.485,'HUD',()=>state.hud=!state.hud)
 button(0,-.246,'UNIT',()=>state.metric=!state.metric)
 function click(x,y){
  ray.setFromCamera(new T.Vector2(x,y),cam)
  const hit=ray.intersectObjects(controls,false)[0]
  if(hit)hit.object.userData.press()
 }
 function update(p,rival){
  stick.rotation.z=-p.x*.31;stick.rotation.x=p.y*.34
  lever.position.z=-.403-p.throttle*.118
  needles[0].rotation.z=(.5-p.power)*4.6
  needles[1].rotation.z=(.5-(p.load+3)/12)*4.6
  needles[2].rotation.z=(.5-(p.alpha+.23)/.72)*4.6
  const hdg=(360-Math.round(p.yaw*180/Math.PI))%360
  const speed=Math.round(p.v*(state.metric?3.6:1.944))+(state.metric?' KMH':' KT')
  const alt=Math.round(p.pos.y*(state.metric?1:3.281))+(state.metric?' M':' FT')
  const h=hud.ctx
  hud.obj.visible=state.hud
  h.clearRect(0,0,400,400)
  h.fillStyle='#004c4826';h.fillRect(0,0,400,400)
  h.shadowColor='#07372a';h.shadowBlur=4
  h.save();h.translate(200,210);h.rotate(p.horizon-p.bank)
  for(let i=-90;i<=90;i+=5){
   const y=(p.pitch+p.alpha-i*Math.PI/180)*704
   if(Math.abs(y)>135)continue
   for(const s of [-1,1]){
    line(h,s*23,y,s*(i?66:104),y,mint,1.4);text(h,i,s*83,y+4,12)
   }
  }
  h.restore()
  text(h,String(hdg).padStart(3,'0')+'°',200,38,19)
  text(h,speed,54,157,15);text(h,alt,346,157,15)
  text(h,p.load.toFixed(1)+' G',48,184,14)
  text(h,'M '+(p.v/340).toFixed(2),49,210,13)
  text(h,p.stall>.25?'STALL':p.power>.85?'AB':'',200,350,22,amber)
  reset(radar);reset(engine);reset(center)
  const r=radar
  text(r,(state.nav?'NORTH UP':'TRACK UP')+'   '+state.range+' KM',200,34)
  r.save();r.translate(200,210)
  for(const radius of [50,100,150]){
   r.strokeStyle='#3e7763';r.beginPath();r.arc(0,0,radius,0,7);r.stroke()
  }
  line(r,-150,0,150,0,'#397365');line(r,0,-150,0,150,'#397365')
  r.rotate(state.nav?0:p.yaw)
  const scale=.15/state.range
  if(rival&&!rival.dead){
   const x=(rival.pos.x-p.pos.x)*scale,y=(rival.pos.z-p.pos.z)*scale
   if(Math.hypot(x,y)<=150)text(r,'◆',x,y+8,31,amber)
  }
  r.rotate(-p.yaw);text(r,'▲',0,9,27);r.restore()
  text(r,rival&&!rival.dead?Math.round(Math.hypot(rival.pos.x-p.pos.x,rival.pos.z-p.pos.z))+' M':'NO CONTACT',200,391,20,amber)
  const e=engine
  text(e,state.engine?'ENGINE':'AIR DATA',200,41,28)
  const rows=state.engine?[['THR',p.throttle],['PWR',p.power],['HULL',p.hp/100]]:[['AOA',p.alpha*57.3,'°'],['LOAD',p.load,' G'],['V/S',p.v*Math.sin(p.pitch),' M/S']]
  rows.forEach(([label,v,unit],i)=>{
   const y=102+i*107
   text(e,label,62,y);text(e,unit?v.toFixed(1)+unit:Math.round(v*100)+'%',285,y)
   line(e,35,y+32,365,y+32,'#29413e',16)
   line(e,35,y+32,35+330*Math.min(1,Math.abs(v)/(unit?[28,9,250][i]:1)),y+32,v>.85?amber:mint,16)
  })
  center.save();center.beginPath();center.arc(200,200,153,0,7);center.clip()
  center.translate(200,200);center.rotate(p.horizon-p.bank)
  center.fillStyle='#345e86';center.fillRect(-200,-200,400,400)
  center.fillStyle='#8e6047';center.fillRect(-200,p.pitch*185,400,600)
  line(center,-160,p.pitch*185,160,p.pitch*185,'white',4);center.restore()
  line(center,90,200,177,200,amber,7);line(center,223,200,310,200,amber,7)
  text(center,hdg+'°',200,34);text(center,p.pitch.toFixed(2)==='0.00'?'LEVEL':(p.pitch*57.3).toFixed(1)+'°',200,386)
  screens.slice(0,4).forEach(tex=>tex.needsUpdate=true)
  for(const o of scene.children)if(o.material?.map)o.material.color.setScalar(state.bright?1:.4)
 }
 return {click,state,draw(renderer,p,rival,inspect,aspect){
  cam.aspect=aspect;cam.updateProjectionMatrix()
  cam.rotation.x=inspect?-.374:-.067
  update(p,rival)
  renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,cam);renderer.autoClear=true
 }}
}
