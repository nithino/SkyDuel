import {fixture} from './test-import.js'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import WebSocket from 'ws'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1200,height:750}})
const errors=[];p.on('pageerror',e=>{errors.push(e);console.error(e)})
p.on('console',m=>console.log(m.text().slice(0,150)))
const url=process.env.URL||'http://localhost:3000';await p.goto(url)
await p.waitForFunction(()=>/CAD|Built-in/.test(document.querySelector('#asset').textContent),null,{timeout:12000})
await p.waitForSelector('#stats:not(:empty)',{timeout:6000})
await p.screenshot({path:'apron.png'})
await p.keyboard.press('r')
await p.waitForFunction(()=>document.querySelector('#field').textContent.includes('RUNWAY'))
await p.waitForTimeout(650)
await p.screenshot({path:'runway.png'})
await p.keyboard.press('f')
const rival=new WebSocket(url.replace('http','ws'))
rival.on('open',()=>rival.send(JSON.stringify('duel')))
await p.mouse.down()
await p.waitForTimeout(600)
await p.screenshot({path:'preview.png'})
await p.waitForFunction(()=>document.querySelector('#score').textContent.includes('YOU  1'),null,{timeout:7000})
console.log('kill verified')
let observedDown=false,observedUp=false
rival.on('message',buf=>{
 const snapshot=JSON.parse(buf)
 if(snapshot.some(p=>p.kills===1&&p.gear===1))observedDown=true
 if(observedDown&&snapshot.some(p=>p.kills===1&&p.gear===0))observedUp=true
})
await p.mouse.up()
await p.mouse.move(705,290)
await p.waitForFunction(()=>document.querySelector('#assist').textContent.includes('TRACKING'))
await p.waitForFunction(()=>document.querySelector('#assist').textContent.includes('COURSE HOLD'),null,{timeout:12000})
const [aim,gun]=await Promise.all(['#aim','#gun'].map(s=>p.locator(s).boundingBox()))
assert.ok(Math.hypot(aim.x+aim.width/2-gun.x-gun.width/2,aim.y+aim.height/2-gun.y-gun.height/2)<5)
await p.keyboard.press('v');await p.waitForTimeout(450);await p.screenshot({path:'falcon.png'})
await p.keyboard.press('g')
await p.waitForFunction(()=>document.querySelector('#gear').textContent.includes('DOWN'),null,{timeout:8000})
await p.screenshot({path:'gear.png'})
await p.keyboard.press('g')
await p.waitForFunction(()=>document.querySelector('#gear').textContent==='GEAR UP',null,{timeout:8000})
await p.waitForTimeout(180)
assert.ok(observedDown&&observedUp)
rival.close()
console.log('remote gear cycle verified')
await p.keyboard.press('v');await p.waitForTimeout(400);await p.screenshot({path:'cockpit.png'})
await p.keyboard.down("Shift");await p.waitForTimeout(650);await p.screenshot({path:"panel.png"})
for(const [x,y,key,value] of [[310,524,'range',2],[370,524,'range',4],[430,524,'nav',true],[600,348,'metric',true],[770,524,'engine',false],[830,524,'bright',false],[890,524,'hud',false]]){
 await p.mouse.click(x,y)
 const settings=await p.locator('#help').getAttribute('data-settings')
 assert.equal(JSON.parse(settings)?.[key],value,key)
}
console.log('all panel controls verified')
await p.keyboard.up('Shift')
await p.keyboard.press('v')
await p.setInputFiles('#model',{name:'test.glb',mimeType:'model/gltf-binary',buffer:fixture()})
await p.waitForFunction(()=>document.querySelector('#asset').textContent==='test.glb',null,{timeout:4500})
assert.deepEqual(errors,[]);console.log('GLB loaded')
}finally{await b.close()}
