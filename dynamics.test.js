import assert from 'node:assert/strict'
import {step} from './dynamics.js'
function run(input,frames=150){
 const p={v:175,pos:{y:610},pitch:0,bank:0,roll:0,yaw:0,x:0,y:0,t:0,load:1,alpha:0,power:.2,throttle:.2,...input}
 for(let i=0;i<frames;i++){
  step(p,.02)
  assert.ok(p.load<=9&&p.load>=-3&&Number.isFinite(p.yaw))
 }
 return p
}
assert.ok(Math.abs(run({}).pitch)<.01)
assert.ok(run({x:1}).yaw<0)
assert.ok(run({x:-1}).yaw>0)
assert.ok(run({x:1,y:-1}).yaw<0)
assert.ok(run({y:1}).pitch>0)
assert.ok(run({y:-1}).pitch<0)
assert.ok(run({t:1}).power>.85)
assert.ok(run({t:1}).v>run({}).v)
assert.ok(run({v:60},30).pitch<0)
assert.ok(Math.abs(run({bank:1}).bank)<.01)
const inverted=run({manual:1},90)
assert.ok(Math.abs(inverted.bank)>3)
assert.ok(run({v:65,y:1},50).stall>.5)
const loop=run({v:260,t:1,y:1},0)
let invertedFlight=false,completed=false
for(let i=0;i<1400;i++){
 step(loop,.02)
 loop.pos.y+=loop.v*Math.sin(loop.pitch)*.02
 if(Math.cos(loop.yaw)<-.95)invertedFlight=true
 if(invertedFlight&&Math.cos(loop.yaw)>.95&&loop.pitch>=0){completed=true;break}
}
assert.ok(completed)

const extended=run({gearDown:true},165)
assert.equal(extended.gear,1)
assert.ok(extended.v<run({},165).v)
assert.equal(run({gear:1,gearDown:false},165).gear,0)
assert.ok(Math.abs(run({gearDown:true},80).gear-.5)<1e-6)

// Measure the actual wing and canopy axes, not just bank relative to the
// flight-path frame. A level inverted jet also has horizontal wings.
import {Vector3,Quaternion} from 'three'
for(const direction of [-1,1]){
 for(const mode of ['mouse','manual','level']){
  const p=run({v:220,power:.65,throttle:.65,x:mode==='manual'?0:direction,manual:mode==='manual'?direction:0},mode==='manual'?90:150)
  const up=()=>new Vector3(0,1,0).applyQuaternion(new Quaternion().fromArray(p.attitude))
  assert.ok(up().y<.4)
  p.manual=0;p.level=mode==='level'
  if(!p.level)p.x=0
  for(let i=0;i<150;i++)step(p,.02)
  const right=new Vector3(1,0,0).applyQuaternion(new Quaternion().fromArray(p.attitude))
  assert.ok(up().y>.95&&Math.abs(right.y)<.01,mode+' failed recovery '+direction)
 }
}
