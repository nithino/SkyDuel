import assert from 'node:assert/strict'
import test from 'node:test'
import {existsSync,readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {rigAircraft} from './rig.js'
test('CAD hinges and gear',{skip:!existsSync('F16-flight.glb')},async()=>{
const glb=readFileSync('F16-flight.glb')
const {scene}=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')
const other=scene.clone()
const update=rigAircraft(scene),remote=rigAircraft(other)
const neutral={gear:0,x:0,roll:0,alpha:0,load:1}
const joint=(name,root=scene)=>root.getObjectByName(name).parent
remote(neutral)
update({...neutral,roll:-3.45,x:1})
for(const [part,sign] of [['flapR',-1],['flapL',1],['tailR',-1],['tailL',1]]){
 assert.equal(Math.sign(joint(part).quaternion.x),sign)
 assert.equal(Math.abs(joint(part,other).quaternion.x),0)
}
assert.ok(joint('rudder').quaternion.y>0)
update({...neutral,alpha:.15,load:4})
for(const s of ['L','R']){
 assert.ok(joint('tail'+s).quaternion.x<0)
 assert.ok(joint('slat'+s).quaternion.x<0)
}
for(const gear of [0,.16,.6,1,.6,.16,0]){
 update({...neutral,gear})
 for(const part of ['nose','mainL','mainR']){
  assert.equal(joint(part).visible,gear>.2)
  assert.equal(joint(part,other).visible,false)
  if(gear===1)assert.equal(joint(part).quaternion.w,1)
 }
 for(const part of ['noseDoor','doorL','doorR'])assert.equal(joint(part).quaternion.w===1,gear>=.27)
}
})

import {deflection} from './rig.js'
test('surfaces remain deflected with steady input after the roll stops',()=>{
 const neutral={x:0,y:0,alpha:0,load:1,roll:0}
 for(const s of [-1,1]){
  const d=deflection({...neutral,x:s})
  assert.ok(d.yaw*s>.25&&d.flap(s)<-.2&&d.flap(-s)>.2)
  assert.ok(deflection({...neutral,rudder:s}).yaw*s>.4)
  assert.ok(deflection({...neutral,y:s}).tail(1)*s<-.2)
  assert.ok(deflection({...neutral,flap:1}).flap(s)>.4)
 }
})
