import {Quaternion,Vector3,Euler} from 'three'
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
// The flight-path frame is transported through vertical. Bank rotates
// the lift vector around that path without changing the velocity vector.
export function step(p,dt){
 const g=9.81,mass=10500
 const frame=p.frame??=new Quaternion().setFromEuler(new Euler(p.pitch,p.yaw,0,'YXZ'))
 const up=new Vector3(0,1,0).applyQuaternion(frame)
 const right=new Vector3(1,0,0).applyQuaternion(frame)
 const forward=new Vector3(0,0,-1).applyQuaternion(frame)
 const altitude=p.pos.y
 const density=Math.exp(-altitude/9000)
 const pressureArea=.5*1.225*density*p.v*p.v*27.87
 const scale=pressureArea/(mass*g)
 p.throttle=clamp(p.throttle+p.t*dt*.39,0,1)
 p.power+=(p.throttle-p.power)*(1-Math.exp(-dt*1.65))
 const tracking=p.course&&!p.level&&!p.manual&&!p.pedal
 const leveling=p.level||(!tracking&&p.autoLevel)
 const pull=leveling?0:p.y
 const turn=leveling?0:p.x
 const rollAxis=new Vector3(0,0,1)
 // Rebase on the real horizon without moving the aircraft. Keeping the
 // opposite rotation in bank lets the roll controller recover smoothly.
 // Preserve the transported frame through intentional vertical loops.
 if((tracking||leveling||Math.abs(pull)<.06)&&!p.manual&&Math.hypot(right.y,up.y)>1e-6){
  const tilt=Math.atan2(right.y,up.y)
  frame.multiply(new Quaternion().setFromAxisAngle(rollAxis,-tilt)).normalize()
  p.bank+=tilt
  up.set(0,1,0).applyQuaternion(frame)
  right.set(1,0,0).applyQuaternion(frame)
 }
 // Gear-down approach mode softens pitch and roll and limits commanded lift.
 const approach=p.gear??0
 // Track a bank angle proportional to stick travel. A tiny displacement
 // used to command a large bank because lateral G was converted via atan2.
 let vertical=leveling
  ?up.y+clamp(-forward.y*p.v*.92/g,-2.1,3.7)
  :up.y+pull*(pull<0?2.15-1.4*approach:3.5-2.1*approach+4.5*pull*pull*(1-approach))
 let desired=-turn*(1.24-.65*approach)
 p.aligned=false
 if(tracking){
  const [x,y,z]=p.course
  const delta=Math.atan2(-x,-z)-p.yaw
  const heading=Math.atan2(Math.sin(delta),Math.cos(delta))
  const elevation=Math.atan2(y,Math.hypot(x,z))-p.pitch
  // Reserve lift for turning. Reduce bank early so the jet rolls out on course.
  const horizontal=Math.max(.08,Math.cos(p.pitch))
  const maxBank=Math.min(1.19-.53*approach,Math.acos(clamp(horizontal/Math.max(1,scale*1.14),0,1)))
  const lateral=clamp(heading*horizontal*p.v*.85/g,-2.5,2.5)
  const bound=Math.min(3.4,Math.max(0,scale*1.2-horizontal))
  vertical=horizontal+clamp(elevation*p.v*1.15/g,Math.abs(heading)>.04?-.55:-1.7,bound)
  desired=clamp(Math.atan2(lateral,Math.max(.55,vertical)),-maxBank,maxBank)
  p.aligned=Math.abs(heading)<.004&&Math.abs(elevation)<.004&&Math.abs(Math.sin(p.bank))<.035&&Math.cos(p.bank)>0
  p.x=-desired/1.24
  p.y=clamp(elevation*4,-1,1)
 }
 const error=Math.atan2(Math.sin(desired-p.bank),Math.cos(desired-p.bank))
 const rate=p.manual&&!leveling? -p.manual*1.85:clamp(error*2.55,-1.33,1.33)
 p.roll+=(rate-p.roll)*(1-Math.exp(-dt*10))
 p.bank+=p.roll*dt
 const c=Math.cos(p.bank),s=Math.sin(p.bank)
 const demand=p.manual&&!leveling?1:(Math.abs(turn)>.08?Math.max(.18,vertical):vertical)/Math.max(.38,c)
 const target=clamp(demand,-3,approach>.98?Math.min(9,Math.max(1,1.28*scale)):9)
 // Approximate lift curve with reduced lift and increased drag beyond break.
 const liftBias=.23+.09*(p.flap||0)
 const alphaCmd=clamp((target/scale-liftBias)/4.3,-.23,.49)
 p.alpha+=(alphaCmd-p.alpha)*(1-Math.exp(-dt*8))
 const stall=clamp((p.alpha-.31)/.17,0,1)
 const cl=(liftBias+4.3*p.alpha)*(1-.58*stall)
 p.load=clamp(cl*scale,-3,9)
 const pitchRate=g*(p.load*c-up.y)/p.v
 const yawRate=g*(p.load*s+right.y-.55*(p.rudder||0))/p.v
 const axis=new Vector3(pitchRate,yawRate,0),angle=axis.length()*dt
 if(angle)frame.multiply(new Quaternion().setFromAxisAngle(axis.normalize(),angle)).normalize()
 forward.set(0,0,-1).applyQuaternion(frame)
 p.pitch=Math.asin(clamp(forward.y,-1,1));p.yaw=Math.atan2(-forward.x,-forward.z)
 p.horizon=Math.atan2(right.set(1,0,0).applyQuaternion(frame).y,up.set(0,1,0).applyQuaternion(frame).y)
 p.attitude=frame.clone().multiply(new Quaternion().setFromAxisAngle(rollAxis,p.bank)).toArray()
 p.gear=clamp((p.gear??0)+(p.gearDown?1:-1)*dt/3.2,0,1)
 const drag=pressureArea*(.023+.018*(p.flap||0)+.027*p.gear+.105*cl*cl+.18*stall+.03*clamp((p.v-290)/65,0,1))
 const thrust=density*(2200+72000*Math.min(1,p.power/.85)+50000*Math.max(0,(p.power-.85)/.15))
 p.v=clamp(p.v+dt*((thrust-drag)/mass-g*forward.y),30,600)
 p.slow=scale*1.52<1.18
 p.stall=stall
}
