import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3,Quaternion} from 'three'
import {spawn,advance} from './operations.js'
import {sightDirection} from './islands.js'

test('chase and cockpit crosshairs select the exact projected flight direction',()=>{
 for(const offset of [[0,6.8,20],[0,1.06,-3.6]]){
  const camera=new PerspectiveCamera(60,1.6,.15,22000)
  const origin=new Vector3(500,600,300)
  camera.position.set(...offset).add(origin)
  camera.rotation.set(-.115,.7,.43,'YXZ')
  camera.updateMatrixWorld()
  for(const [x,y] of [[-.6,.55],[.3,-.2],[0,0]]){
   const point=sightDirection(camera,origin,x,y).multiplyScalar(500).add(origin).project(camera)
   assert.ok(Math.hypot(x-point.x,y-point.y)<1e-8)
  }
 }
})
test('roll out and hold direction including across the heading wrap',()=>{
 for(const id of [1,2])for(const [azimuth,elevation] of [[.45,0],[-.35,.16],[.4,-.12],[0,.2]]){
  const p={id,t:0}
  spawn(p,'duel')
  const h=p.yaw+azimuth
  const target=new Vector3(-Math.sin(h)*Math.cos(elevation),Math.sin(elevation),-Math.cos(h)*Math.cos(elevation))
  p.course=target.toArray()
  for(let i=0;i<650;i++){
   advance(p,.02)
   assert.ok(!p.dead)
   if(i>=450){
    const q=new Quaternion().fromArray(p.attitude)
    assert.ok(p.aligned)
    assert.ok(new Vector3(0,0,-1).applyQuaternion(q).angleTo(target)<.002)
    assert.ok(Math.abs(new Vector3(1,0,0).applyQuaternion(q).y)<.008)
   }
  }
  p.level=true;p.course=null
  for(let i=0;i<240;i++)advance(p,.02)
  assert.ok(Math.abs(p.pitch)<.005)
 }
})
