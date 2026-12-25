import {Vector3,Quaternion,Euler} from 'three'
import {ground,surface,buildings,deck} from './islands.js'
import {step} from './dynamics.js'
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
export const parkedHeight=deck+1.905
export function spawn(p,mode='apron'){
 const side=p.id%2?1:-1,duel=mode==='duel',approach=mode==='approach'
 const onGround=!duel&&!approach
 const pos=duel?new Vector3(0,610,side*950):approach?new Vector3(0,parkedHeight+92,3050):
 mode==='runway'?new Vector3(side*8,parkedHeight,1400):new Vector3(-171,parkedHeight,1200+side*10)
 const yaw=mode==='apron'?-Math.PI/2:duel&&side<0?Math.PI:0
 const pitch=approach?-.052:0,gear=duel?0:1
 const frame=new Quaternion().setFromEuler(new Euler(pitch,yaw,0,'YXZ'))
 Object.assign(p,{pos,gear,gearDown:!!gear,frame,attitude:frame.toArray(),horizon:0,stall:0,yaw,pitch,bank:0,
 v:duel?175:approach?89:0,roll:0,throttle:onGround?0:duel?.2:.14,power:onGround?0:duel?.2:.14,
 load:1,alpha:approach?.09:0,hp:100,dead:0,shot:0,onGround,slow:false,steer:0,compression:0,
 course:null,aligned:false,glide:approach,level:false,autoLevel:false,flaps:false,flap:0,rudder:0,pedal:0,manual:0,reason:'',x:0,y:0,stickX:0,stickY:0,brake:false,landed:false})
}
function crash(p,msg){p.reason=msg;p.dead=125}
function wheels(p,dt){
 const pavement=surface(p.pos),rough=pavement==='grass'
 const speed=p.v
 const axis=clamp(p.x+(p.manual||0)+p.rudder,-1,1)
 const steer=axis*.55/(1+(speed/11)**2)
 p.steer+=(steer-p.steer)*(1-Math.exp(-dt*6))
 const lateral=clamp(speed*speed*Math.tan(p.steer)/3.95,-4.5,4.5)
 p.yaw-=lateral*dt/Math.max(1,speed)
 p.frame.setFromEuler(new Euler(0,p.yaw,0,'YXZ'))
 p.attitude=p.frame.toArray()
 p.throttle=clamp(p.throttle+p.t*dt*.32,0,1)
 p.power+=(p.throttle-p.power)*(1-Math.exp(-dt*1.65))
 const rotation=p.landed&&p.power<.65?0:clamp((speed-58)/23,0,1)*clamp(p.y*2.3,0,1)
 p.alpha+=clamp(rotation*.207-p.alpha,-dt*.23,dt*.15)
 const q=.5*1.225*speed*speed*27.87
 const cl=.36+.09*p.flap+4.3*p.alpha
 const lift=q*cl/10500
 const normal=Math.max(0,9.81-lift)
 const friction=Math.sqrt(Math.max(0,(normal*(rough?.39:.73))**2-lateral**2))
 const resistance=(rough?.16:.023)*normal+(p.brake?friction:0)
 const drag=q*(.05+.105*cl*cl)/10500
 const thrust=(72000*Math.min(1,p.power/.85)+50000*Math.max(0,(p.power-.85)/.15))/10500
 p.v=clamp(speed+dt*(thrust-drag-resistance),0,200)
 p.compression*=Math.exp(-dt*4)
 p.pos.y=parkedHeight+1.66*Math.sin(p.alpha)-p.compression
 if(rough&&p.v>29)return crash(p,'RUNWAY EXCURSION')
 if(pavement==='outside')return crash(p,'LEFT AIRFIELD')
 if((!p.landed||p.power>.65)&&lift>10.05&&pavement==='runway'&&!p.brake){
  p.onGround=false;p.landed=false;p.pitch=.022;p.load=lift/9.81;p.steer=0
  p.alpha-=p.pitch
  p.frame.setFromEuler(new Euler(p.pitch,p.yaw,0,'YXZ'))
  p.attitude=p.frame.toArray()
 }
}
export function advance(p,dt){
 const blend=1-Math.exp(-dt*(p.onGround?7:4.5))
 p.rudder+=(p.pedal-p.rudder)*blend
 p.flap=clamp(p.flap+(p.flaps?1:-1)*dt/.9,0,1)
 if(p.level||!p.gearDown||p.onGround)p.glide=false
 const released=!p.manual&&!p.pedal&&Math.abs(p.stickX)<.001&&Math.abs(p.stickY)<.001
 p.autoLevel=!p.course&&!p.onGround&&!p.glide&&(p.level||released)
 p.x+=(p.stickX-p.x)*blend;p.y+=(p.stickY-p.y)*blend
 if(p.onGround)wheels(p,dt)
 else step(p,dt)
 const dir=new Vector3(0,0,-1).applyQuaternion(p.frame)
 p.pos.addScaledVector(dir,p.v*dt)
 const {x,y,z}=p.pos
 if(p.dead)return dir
 if(Math.hypot(x,z)>6500||y>9000)crash(p,'OUT OF BOUNDS')
 else if(buildings.some(([a,b,w,l,h])=>Math.abs(x-a)<w/2+4&&Math.abs(z-b)<l/2+4&&y<deck+h+1))crash(p,'STRUCTURE IMPACT')
 else if(p.onGround){
  if(surface(p.pos)==='outside')crash(p,'LEFT AIRFIELD')
 }else if(surface(p.pos)!=='outside'){
  const angle=p.pitch+p.alpha
  const contact=deck+(p.gear>.98?1.905+1.66*Math.max(0,Math.sin(angle)):1.1)
  if(y<=contact&&(dir.y<=0||y<deck+1.1)){
   const sink=-dir.y*p.v,bank=Math.acos(clamp(new Vector3(0,1,0).applyQuaternion(new Quaternion().fromArray(p.attitude)).y,-1,1))
   if(surface(p.pos)!=='runway')crash(p,'OFF RUNWAY')
   else if(p.gear<.999)crash(p,'GEAR NOT LOCKED')
   else if(bank>.215||angle<-.055||angle>.246||sink>5.5||Math.abs(dir.x)>.22||p.v>119)crash(p,'HARD LANDING')
   else{
    p.course=null;p.onGround=true;p.landed=true;p.pitch=p.bank=p.roll=p.stall=p.horizon=0
    p.slow=false;p.load=1;p.compression=clamp(sink*.045,0,.24)
    p.alpha=Math.max(0,angle);p.pos.y=contact-p.compression
    p.hp=Math.max(1,p.hp-Math.round(Math.max(0,sink-3)*15))
    p.frame.setFromEuler(new Euler(0,p.yaw,0,'YXZ'));p.attitude=p.frame.toArray()
   }
  }
 }else if(y<ground(p.pos)+2)crash(p,'TERRAIN IMPACT')
 return dir
}
