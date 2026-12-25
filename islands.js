export const islands=[]
for(let i=0;i<65;i++){
 const a=i*2.4,d=1800+4700*((i*37)%65)/65
 islands.push([Math.cos(a)*d,Math.sin(a)*d,420+350*Math.sin(i)**2,130+490*Math.cos(i*4)**2])
}
export function ground({x,z}){
 let h=0
 for(const [a,b,r,y] of islands)h=Math.max(h,y*(1-Math.hypot(x-a,z-b)/r))
 return h
}

// Clear both runway approaches. Keep the collision and scenery lists identical.
for(let i=islands.length-1;i>=0;i--){
 const [x,,r]=islands[i]
 if(Math.abs(x)<r+480)islands.splice(i,1)
}
export const deck=5
export const buildings=[...[-900,-600,-300,0,300,600,900,1180,1280].map(z=>[-244,z,64,72,19]),[-163,1020,16,16,36],[-115,1110,42,23,9]]
export function surface({x,z}){
 if(x< -320||x>160||Math.abs(z)>1600)return 'outside'
 if(Math.abs(x)<=32&&Math.abs(z)<=1500)return 'runway'
 if((Math.abs(x+91)<=15&&Math.abs(z)<1395)||
    (x>=-208&&x<=-80&&Math.abs(z)<1400)||
    (x>=-100&&x<=0&&[0,700,1200,1370].some(d=>Math.abs(Math.abs(z)-d)<=22)))return 'taxi'
 return 'grass'
}

// Symmetric soft center, still reaching full command at the screen edge.
export function mouseAxis(raw){
 const t=Math.min(1,Math.max(0,(Math.abs(raw)-.055)/.945))
 return Math.sign(raw)*(.26*t+.74*t*t*t)
}

// Keep normal mouse-follow during motion. An idle pointer releases the
// virtual stick even when it is parked against the edge of the screen.
export function stickWeight(ms,hold){
 if(hold||ms<=450)return 1
 const t=Math.min(1,(ms-450)/450)
 return 1-t*t*(3-2*t)
}

// Allow enough time for the wheels to lift or a flare to settle.
export function pitchWeight(ms,hold,p){
 const nearRunway=p.gearDown&&p.pos.y<deck+16&&Math.abs(p.pos.x)<40
 return stickWeight(ms-(nearRunway?1350:0),hold)
}

// Intersect the camera ray with the same 500 m sphere used by the gun pip.
// The direction stays fixed in world space until the next pointer movement.
export function sightDirection(camera,origin,ndcX,ndcY){
 const offset=camera.position.clone().sub(origin)
 const ray=offset.clone().set(ndcX,ndcY,.5).unproject(camera).sub(camera.position).normalize()
 const along=offset.dot(ray)
 return offset.addScaledVector(ray,Math.sqrt(500**2-offset.lengthSq()+along**2)-along).normalize()
}
