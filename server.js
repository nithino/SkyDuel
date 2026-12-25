import {spawn,advance} from './operations.js'

import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {WebSocketServer} from 'ws'
import {Vector3} from 'three'
const files={'/base.js':'base.js','/rig.js':'rig.js','/F16-flight.glb':'F16-flight.glb','/model.js':'model.js','/cockpit.js':'cockpit.js','/detail.js':'detail.js','/f16.js':'f16.js','/islands.js':'islands.js','/':'index.html','/flight.js':'flight.js'}
for(const name of ['three.module.js','three.core.js']) files['/'+name]='node_modules/three/build/'+name
for(const path of ['geometries/RoundedBoxGeometry.js','loaders/GLTFLoader.js','utils/BufferGeometryUtils.js','utils/SkeletonUtils.js']){
 files['/addons/'+path]='node_modules/three/examples/jsm/'+path
}
const server=http.createServer(async(req,res)=>{
 if(!Object.hasOwn(files,req.url))return res.writeHead(404).end()
 res.setHeader('Content-Type',req.url==='/'?'text/html':req.url.endsWith('.glb')?'model/gltf-binary':'text/javascript')
 try{res.end(await readFile(files[req.url]))}
 catch(error){
  if(error.code==='ENOENT'&&req.url==='/F16-flight.glb')return res.writeHead(204).end()
  res.writeHead(error.code==='ENOENT'?404:500).end()
 }
})
const sockets=new WebSocketServer({server,maxPayload:512}), players=new Map()
let next=0
sockets.on('connection',ws=>{
 if(players.size>=2)return ws.close(4000,'Full')
 const other=[...players.values()][0]
 if(other && (next+1)%2===other.id%2)next++
 const p={id:++next,kills:0,x:0,y:0,t:0,f:false}
 spawn(p)
 players.set(ws,p)
 ws.send(JSON.stringify({id:p.id}))
 ws.on('message',data=>{
  try{
   const input=JSON.parse(data)
   if(['runway','approach','duel'].includes(input)&&p.onGround&&p.v<1&&!p.dead){spawn(p,input);return}
   if(input==='flaps'){if(!p.dead)p.flaps=!p.flaps;return}
   if(input==='gear'){if(!p.dead&&!p.onGround)p.gearDown=!p.gearDown;return}
   const [x,y,t,f,manual=0,level=false,brake=false,pedal=0,course=null]=input
   if(course!==null&&(!Array.isArray(course)||course.length!==3||!course.every(Number.isFinite)||Math.abs(Math.hypot(...course)-1)>.001))return
   if([x,y,t,manual,pedal].every(n=>Number.isFinite(n)&&Math.abs(n)<=1))Object.assign(p,{course:p.onGround||p.dead||level||manual||pedal?null:course,stickX:x,stickY:y,pedal,brake:!!brake,t,f:!!f,manual,level:!!level})
  }catch{}
 })
 ws.on('close',()=>players.delete(ws))
})
const dt=1/50
setInterval(()=>{
 const all=[...players.values()]
 for(const p of all){
  if(p.dead){if(!--p.dead)spawn(p);continue}
  const dir=advance(p,dt)
  if(p.dead)continue
  p.shot=Math.max(0,p.shot-1)
  if(!p.onGround&&p.f&&!p.shot){
   p.shot=5
   for(const q of all)if(q!==p&&!q.dead&&!q.onGround){
    const r=q.pos.clone().sub(p.pos), d=r.dot(dir)
    if(d>0&&d<1200&&r.addScaledVector(dir,-d).length()<9){
     q.hp-=20
     if(!q.hp){q.dead=150;p.kills++}
    }
   }
  }
 }
 const data=JSON.stringify(all,(key,v)=>key==='frame'?undefined:v)
 for(const ws of players.keys())if(ws.bufferedAmount<65536)ws.send(data)
},20)
server.listen(Number(process.env.PORT||3000),'0.0.0.0')
