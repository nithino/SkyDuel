import {airbase,footprint} from './base.js'
import {createCabin} from './cockpit.js'
import {loadAirframe} from './model.js'
import {fighter} from './f16.js'
import * as T from './three.module.js'
import {sightDirection,islands,mouseAxis,stickWeight,pitchWeight,deck,surface} from './islands.js'
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.15,22000)
const renderer=new T.WebGLRenderer({antialias:true})
document.body.append(renderer.domElement)
onresize=()=>{
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight
 camera.updateProjectionMatrix()
}
onresize()
const sky=document.createElement('canvas')
sky.width=1024;sky.height=512
const skyCtx=sky.getContext('2d'),gradient=skyCtx.createLinearGradient(0,0,0,512)
for(const [n,c] of [[0,'#28518f'],[.37,'#66a4da'],[.5,'#c6e1ed'],[.54,'#558aa0'],[1,'#284a58']])gradient.addColorStop(n,c)
skyCtx.fillStyle=gradient;skyCtx.fillRect(0,0,1024,512)
const env=new T.CanvasTexture(sky)
env.colorSpace=T.SRGBColorSpace;env.mapping=T.EquirectangularReflectionMapping
scene.background=env;scene.environment=env;scene.environmentIntensity=.38
scene.fog=new T.FogExp2(0xc6e1ed,.00023)
scene.add(new T.HemisphereLight(0xfffaff,0x8497ac,1.85))
const sun=new T.DirectionalLight(0xffecd0,2.35)
sun.position.set(-4,6,-3)
scene.add(sun)
function mesh(parent,g,color,x=0,y=0,z=0,opts={}){
 const m=new T.Mesh(g,new T.MeshStandardMaterial({color,...opts}))
 m.position.set(x,y,z);parent.add(m);return m
}
const sea=new T.PlaneGeometry(32000,32000,250,250)
const attr=sea.attributes.position
for(let i=0;i<attr.count;i++)attr.setZ(i,-Math.random()*5)
mesh(scene,sea,0x167991,0,0,0,{flatShading:true,roughness:.64}).rotation.x=-Math.PI/2
for(const [x,z,r,h] of islands){
 const g=new T.PlaneGeometry(r*2.4,r*2.4,24,24)
 g.rotateX(-Math.PI/2)
 const pos=g.attributes.position,colors=[]
 for(let i=0;i<pos.count;i++){
  const a=pos.getX(i),b=pos.getZ(i),t=1-Math.hypot(a,b)/r
  const y=h*t+Math.min(16,h*.05)*(Math.sin(a*.021+x)+Math.cos(b*.027+z))*.48
  pos.setY(i,y)
  const c=new T.Color(y<14?0xead299:y<100?0x739555:y<h*.61?0x366c50:y<450?0x686f68:0xc9d2cc)
  colors.push(...c.multiplyScalar(.85+.15*Math.sin(i*74)).toArray())
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 mesh(scene,g,0xffffff,x,0,z,{flatShading:true,vertexColors:true})
}
airbase(scene)
const myShadow=footprint(scene),theirShadow=footprint(scene)
const self=fighter(scene,false),enemy=fighter(scene,true)
const cabin=createCabin()
const inspect=()=>view===2&&(keys.has('ShiftLeft')||keys.has('ShiftRight'))
let sound,view=0
function startAudio(){
 if(sound)return
 const ac=new AudioContext(),buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
 const data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 const noise=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain()
 noise.buffer=buffer;noise.loop=true;gain.gain.value=0
 noise.connect(filter).connect(gain).connect(ac.destination);noise.start()
 const turbine=ac.createOscillator(),whine=ac.createGain()
 whine.gain.value=0;turbine.connect(whine).connect(ac.destination);turbine.start()
 sound=(power,muted)=>{
  turbine.frequency.setTargetAtTime(185+power*470,ac.currentTime,.19)
  whine.gain.setTargetAtTime(muted?0:.004+power*.006,ac.currentTime,.1)
  filter.frequency.setTargetAtTime(270+power*1200,ac.currentTime,.12)
  gain.gain.setTargetAtTime(muted?0:.06+.22*power,ac.currentTime,.1)
 }
}
const ws=new WebSocket(location.origin.replace('http','ws'))
let id,me,other,x=0,y=0,fire=false,closed=false
const keys=new Set(),ui=name=>document.getElementById(name)
const bundled=fetch('/F16-flight.glb').then(async response=>{
 if(response.status===204){ui('asset').textContent='F-16  /  Built-in  ·  L  Import GLB';return}
 if(!response.ok)throw Error('CAD model unavailable')
 await loadAirframe(response,[self,enemy],true)
 ui('asset').textContent='F-16  /  CAD  ·  L  Import GLB'
}).catch(err=>{console.error(err);ui('asset').textContent='Fallback airframe · L  Import GLB'})
ui('model').onchange=async e=>{
 await bundled
 const file=e.target.files[0]
 if(!file)return
 try{
  await loadAirframe(file,[self,enemy])
  ui('asset').textContent=file.name
 }catch(err){ui('asset').textContent='GLB failed · '+err.message.slice(0,45)}
 e.target.value=''
}
let lastMotion=-Infinity,tailView=false,course=null
function followPointer(e){
 const aim=ui('aim')
 aim.style.left=e.clientX+'px'
 aim.style.top=e.clientY+'px'
}
onmousemove=e=>{
 followPointer(e)
 if(inspect())return
 if(me&&!me.dead&&!me.onGround&&!tailView&&view!==1&&!keys.has('Space')&&!keys.has('KeyH')&&!keys.has('KeyA')&&!keys.has('KeyD')&&!keys.has('KeyQ')&&!keys.has('KeyE')){
  course=sightDirection(camera,self.root.position,e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
 }
 lastMotion=performance.now()
 x=mouseAxis(e.clientX/innerWidth*2-1)
 y=mouseAxis(1-e.clientY/innerHeight*2)
}
onkeydown=e=>{
 keys.add(e.code)
 if(['Space','KeyH','KeyA','KeyD','KeyQ','KeyE','KeyT','KeyV'].includes(e.code)){
  course=null
  if(e.code!=='KeyH')x=y=0
 }
 if(inspect()||e.code==='Space'){fire=false;x=y=0}
 const start={KeyR:'runway',KeyP:'approach',KeyF:'duel'}[e.code]
 if(start&&!e.repeat&&me?.onGround&&me.v<1&&!closed){
  x=y=0;ws.send(JSON.stringify(start))
 }
 if(e.code==='KeyT'&&!e.repeat){tailView=!tailView;view=0}
 if(e.code==='KeyC'&&!e.repeat&&ws.readyState===1)ws.send(JSON.stringify('flaps'))
 if(e.code==='KeyG'&&!e.repeat&&ws.readyState===1)ws.send(JSON.stringify('gear'))
 if(e.code==='KeyL'&&!e.repeat)ui('model').click()
 if(e.code==='KeyV'&&!e.repeat){tailView=false;view=(view+1)%3}
 if(e.code==='KeyM'&&!e.repeat){startAudio();muted=!muted}
}
let muted=true
onkeyup=e=>keys.delete(e.code)
onmousedown=e=>{
 if(!course)followPointer(e)
 if(inspect()){
  cabin.click(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
  ui("help").dataset.settings=JSON.stringify(cabin.state)
  return
 }
 fire=e.button===0
}
onmouseup=()=>fire=false
document.documentElement.onmouseleave=()=>{fire=false;x=y=0}
onblur=()=>{course=null;fire=false;keys.clear();x=y=0}
ws.onmessage=e=>{
 const data=JSON.parse(e.data)
 if(data.id){id=data.id;return}
 me=data.find(p=>p.id===id);other=data.find(p=>p.id!==id)
 if(me?.dead||me?.onGround)course=null
}
ws.onclose=e=>{closed=true;document.body.classList.remove('flying');ui('aim').hidden=ui('gun').hidden=true;sound?.(0,true);ui('warning').textContent=e.code===4000?'BOTH SEATS TAKEN':'DISCONNECTED · RELOAD TO JOIN'}
setInterval(()=>{
 if(me&&!closed){
  const level=keys.has('Space')
  const age=performance.now()-lastMotion,hold=keys.has('KeyH')
  const weight=level||course?0:stickWeight(age,hold)
  ws.send(JSON.stringify([weight*x,level||course?0:pitchWeight(age,hold,me)*y,+keys.has('KeyW')-keys.has('KeyS'),fire,level?0:+keys.has('KeyD')-keys.has('KeyA'),level,keys.has('KeyB'),level?0:+keys.has('KeyE')-keys.has('KeyQ'),course?.toArray()??null]))
 }
},20)
function place({root,beam,animate},p,a){
 root.visible=!!p&&!p.dead
 if(!root.visible)return
 root.position.lerp(p.pos,root.position.distanceTo(p.pos)>60?1:a)
 root.quaternion.slerp(new T.Quaternion().fromArray(p.attitude),a)
 animate(p)
 beam.visible=p.shot>2
 beam.rotation.z=-p.bank
}
function marker(name,v){
 const el=ui(name),n=v.project(camera)
 el.style.left=(n.x+1)*50+'%';el.style.top=(1-n.y)*50+'%'
 el.hidden=n.z>1||n.z< -1
}
const help=ui('help').textContent
let last=0,strain=0
const tracking=new T.Quaternion()
renderer.setAnimationLoop(now=>{
 if(!me||closed)return
 const a=1-Math.exp(-(now-last)/40);last=now
 place(self,me,a);place(enemy,other,a)
 const root=self.root
 myShadow(me,root);theirShadow(other,enemy.root)
 const q=root.quaternion.clone()
 if(me.onGround&&me.v<1)tracking.copy(q)
 tracking.slerp(q,1-(1-a)**.51)
 const camQ=view===2?q:tracking
 camera.position.set(...(tailView?[3.9,4.1,12.8]:view===1?[10.4,me.onGround?3.3:5-7.7*T.MathUtils.smoothstep(me.gear,0,1),-7.8]:view===2?[0,1.06,-3.6]:[0,6.8,20])).applyQuaternion(camQ).add(root.position)
 camera.quaternion.copy(camQ)
 const nearField=surface(me.pos)!=='outside'
 if(nearField)camera.position.y=Math.max(deck+.65,camera.position.y)
 if(view===0)camera.rotateX(tailView?-.30:me.onGround?-.19:-.115)
 if(tailView)camera.rotateY(.34)
 if(view===1){camera.up.set(0,1,0).applyQuaternion(camQ);camera.lookAt(root.position)}
 if(view===2)camera.rotateX(me.alpha-(inspect()?.374:.067))
 root.visible=!me.dead&&view!==2
 ui('assist').textContent=(me.flaps?'FLAPS  ·  ':'')+(course?(me.aligned?'COURSE HOLD':'TRACKING'):me.autoLevel?'AUTO LEVEL':me.onGround?'T  Tail view':'H  Hold turn')
 ui('stats').hidden=view===2
 Object.assign(ui('help').style,view===2?{left:'3%',width:'23%',bottom:'78%',textAlign:'left',whiteSpace:'normal'}:{left:'0',width:'100%',bottom:'3%',textAlign:'center',whiteSpace:'pre'})
 ui('help').textContent=view===2?(inspect()?'CLICK  Controls  ·  RELEASE SHIFT  Resume flight':'SHIFT  Panel  ·  V  View  ·  M  Audio'):help

 if(tailView)ui('help').textContent='Q / E  Rudder  ·  C  Flaps  ·  A / D  Roll  ·  H  Hold input  ·  T  Chase'
 strain+=(T.MathUtils.clamp((me.load-5)/4,0,1)-strain)*(1-(1-a)**.026)
 ui('strain').style.opacity=strain*.82
 if(me.stall>.05)camera.rotateX(Math.sin(now*.083)*me.stall*.008)
 sound?.(me.power,muted||!!me.dead||document.hidden)
 camera.updateMatrixWorld()
 // Mouse commands steering. The smaller pip stays on the fixed gun line.
 const flying=!me.dead&&!me.onGround&&!inspect()
 document.body.classList.toggle('flying',flying)
 ui('aim').hidden=!flying
 if(flying&&!tailView&&view!==1){
  const forward=new T.Vector3(0,0,-1).applyQuaternion(q)
  marker('gun',forward.clone().multiplyScalar(500).add(root.position))
  marker('aim',(course||forward).clone().multiplyScalar(500).add(root.position))
 }else ui('gun').hidden=true
 ui('target').hidden=true
 let hint=''
 if(other&&!other.dead&&!me.onGround&&!other.onGround){
  const v=enemy.root.position.clone(),dist=v.distanceTo(root.position)
  const local=camera.worldToLocal(v.clone())
  marker('target',v)
  ui('target').textContent='◇ '+Math.round(dist)+' m'
  if(ui('target').hidden||Math.abs(v.x)>.94||Math.abs(v.y)>.94)hint=local.x<0?'◀  BANDIT LEFT':'BANDIT RIGHT  ▶'
 }
 const field=surface(me.pos)
 const speed=Math.round(me.v*3.6)
 const taxi=me.landed&&me.v>1?'TOUCHDOWN · S IDLE / B BRAKE':field==='grass'?'GRASS · SLOW DOWN':me.v<1?(field==='runway'?'W FULL POWER   ·   ROTATE AT 270 KM/H':'W TAXI    R RUNWAY    P FINAL    F AIR DUEL'):field==='runway'?(speed>=270?'ROTATE · MOVE MOUSE UP':'TAKEOFF · W FULL POWER'):speed>55?'TAXI · BRAKE WITH B':'TAXI · FOLLOW YELLOW TO RUNWAY'
 ui('warning').textContent=me.dead?(me.reason||'RESPAWNING…'):me.onGround?taxi:Math.hypot(me.pos.x,me.pos.z)>5400||me.pos.y>8200?'BOUNDARY · TURN BACK':me.stall>.25?'BUFFET · EASE BACK PRESSURE':me.slow?'LOW SPEED · LOWER NOSE':me.gearDown&&me.pitch>.012&&me.pos.y<110?'CLIMB · G RETRACT GEAR':me.gearDown&&me.pitch<0&&me.pos.y<110&&Math.abs(me.pos.x)<50?(me.pos.y<14.6?'FLARE · GENTLY RAISE NOSE':'FINAL · KEEP WINGS LEVEL'):hint
 if(me.onGround&&view!==2)ui('help').textContent='MOUSE / A D  Steer  ·  W / S  Throttle  ·  B  Brakes  ·  V  View  ·  M  Audio'
 const hdg=(360-Math.round(me.yaw*180/Math.PI))%360
 ui('field').textContent=me.onGround?(me.brake?'BRAKING':field.toUpperCase())+'  /  '+hdg+'°':me.gearDown?'RWY 36 / 18   ·   '+Math.round(me.pos.y-deck-1.9)+' M REL   ·   '+(me.v*Math.sin(me.pitch)).toFixed(1)+' M/S   ·   X '+Math.round(me.pos.x)+' M':'BASE  '+Math.round(Math.hypot(me.pos.x,me.pos.z))+' M   '+((360+Math.round(Math.atan2(-me.pos.x,me.pos.z)*180/Math.PI))%360)+'°'
 ui('stats').textContent=Math.round(me.v*3.6)+' KM/H     ALT '+Math.round(me.pos.y)+' M    '+me.load.toFixed(1)+' G    '+(me.power>.85?'AB ':'THR ')+Math.round(me.throttle*100)+'%    HULL '+me.hp+'%'
 ui('gear').textContent=me.gear>=1?'● ● ●  DOWN':me.gear<=0?'GEAR UP':(me.gearDown?'EXTENDING ':'RETRACTING ')+Math.round(100*me.gear)+'%'
 ui('gear').style.color=me.gear>=1?'#8fffa9':me.gear>0?'#ffcc68':'white'
 ui('score').textContent=other?'YOU  '+me.kills+'   /   '+other.kills+'  RIVAL':'SOLO  ·  WAITING FOR RIVAL'
 renderer.render(scene,camera)
 if(view===2&&!me.dead)cabin.draw(renderer,me,other,inspect(),camera.aspect)
})
