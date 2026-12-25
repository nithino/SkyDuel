import assert from 'node:assert/strict'
import {spawn,advance,parkedHeight} from './operations.js'
import {mouseAxis} from './islands.js'
const pilot=mode=>{const p={id:1,t:0};spawn(p,mode);return p}
function run(p,n){
 for(let i=0;i<n&&!p.dead;i++)advance(p,.02)
 return p
}
assert.equal(mouseAxis(.04),0)
assert.ok(mouseAxis(.2)<.05&&mouseAxis(1)===1)
const taxi=pilot()
run(taxi,100);assert.equal(taxi.v,0)
taxi.throttle=.14;taxi.stickX=-.35;run(taxi,220)
assert.ok(taxi.yaw> -1.57&&taxi.v>1)
taxi.brake=true;run(taxi,100);assert.equal(taxi.v,0)
for(const pull of [.22,.4,1]){
 const p=pilot('runway')
 p.t=1
 run(p,475)
 assert.ok(p.onGround&&p.v>=75)
 p.stickY=pull
 run(p,175)
 console.log('rotation',pull,p.pos.y,p.reason)
 assert.ok(!p.dead&&!p.onGround&&p.pos.y>parkedHeight+4)
}
const final=pilot('approach')
run(final,965)
assert.ok(final.landed&&!final.dead)
final.brake=true;final.t=-1;run(final,1000)
assert.ok(!final.dead&&final.v===0)
for(const [params,reason] of [[{gear:0,gearDown:false},'GEAR NOT LOCKED'],[{v:130},'HARD LANDING']]){
 const p=Object.assign(pilot('approach'),params)
 p.pos.y=parkedHeight+.5;p.pos.z=1000;run(p,30);assert.equal(p.reason,reason)
}
const flare=pilot('approach')
run(flare,860)
flare.stickY=.13
run(flare,180)
assert.ok(flare.landed&&!flare.dead&&flare.hp===100)

// Follow the painted lead-out from the parking bay, turn onto 36 and depart.
const sortie=pilot()
sortie.throttle=.12
for(let i=0;i<2200&&!sortie.dead;i++){
 if(sortie.v>8)sortie.throttle=.029
 if(sortie.pos.x> -19){
  sortie.stickX=Math.max(-1,Math.min(1,sortie.yaw*2.8+sortie.pos.x*.013))
  if(Math.abs(sortie.yaw)<.03&&Math.abs(sortie.pos.x)<6)break
 }
 run(sortie,1)
}
assert.ok(!sortie.dead&&Math.abs(sortie.yaw)<.03)
sortie.t=1
for(let i=0;i<700&&sortie.onGround&&!sortie.dead;i++){
 sortie.stickX=Math.max(-1,Math.min(1,sortie.yaw*3+sortie.pos.x*.008))
 if(sortie.v>=75)sortie.stickY=.4
 run(sortie,1)
}
assert.ok(!sortie.onGround&&!sortie.dead)

import {stickWeight} from './islands.js'
import {Quaternion,Vector3} from 'three'
for(const sign of [-1,1]){
 const p=pilot('duel')
 for(let i=0;i<350;i++){
  p.stickX=sign*.7*stickWeight(i*20,false)
  p.stickY=.42*stickWeight(i*20,false)
  advance(p,.02)
  if(i===27)assert.ok(Math.abs(p.bank)>.2&&Math.abs(p.bank)<.65)
 }
 const up=new Vector3(0,1,0).applyQuaternion(new Quaternion().fromArray(p.attitude))
 assert.ok(p.autoLevel&&up.y>.9999&&Math.abs(p.pitch)<.003)
}
assert.equal(stickWeight(5000,true),1)
const small=pilot('duel')
small.stickX=mouseAxis(.3)
run(small,110)
assert.ok(Math.abs(small.bank)<.13)

import {pitchWeight} from './islands.js'
for(const mode of ['runway','approach']){
 const p=pilot(mode)
 p.t=mode==='runway'?1:0
 let n=0
 for(let i=0;i<1200&&!p.dead&&!p.landed;i++){
  if(n||(mode==='runway'?p.v>=75:p.pos.y<14.6)){
   p.stickY=mouseAxis(mode==='runway'?.72:.4)*pitchWeight(20*n++,false,p)
  }
  advance(p,.02)
 }
 assert.ok(!p.dead&&p.hp===100)
 assert.ok(mode==='runway'?(!p.onGround&&p.pos.y>20):p.landed)
}
