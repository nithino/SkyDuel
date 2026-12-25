import * as T from 'three'

// Mix sustained stick deflection with the roll transient and automatic trim.
export function deflection(p){
 const limit=T.MathUtils.clamp
 const stick=limit((p.x||0)+(p.manual||0),-1,1)
 const roll=limit(.48*p.roll-.69*stick,-1,1)
 const pitch=limit(.28*(p.y||0)+.75*p.alpha+.024*(p.load-1),-.35,.39)
 const flap=Math.max(p.flap||0,.62*T.MathUtils.smoothstep(p.gear||0,.2,1))
 return {
  yaw:limit(.34*stick+.47*(p.rudder||0)-.06*p.roll,-.48,.48),
  leading:-limit(p.alpha*.9+.20*flap,0,.4),
  flap:s=>limit(.48*flap+.39*s*roll,-.4,.61),
  tail:s=>limit(-pitch+.21*s*roll,-.46,.46)
 }
}

// Pivot in original CAD coordinates. Each player owns separate joints but
// shares the underlying buffer geometry and paint maps.
export function rigAircraft(scene){
 function hinge(name,origin,axis){
  const mesh=scene.getObjectByName(name)
  if(!mesh)throw Error('Missing CAD group '+name)
  const joint=new T.Group()
  joint.position.fromArray(origin)
  mesh.parent.add(joint)
  joint.add(mesh)
  mesh.position.sub(joint.position)
  const direction=new T.Vector3(...axis).normalize()
  return (angle,visible=true,steer=0)=>{
   joint.visible=visible
   joint.quaternion.setFromAxisAngle(direction,angle)
   if(steer)joint.rotateY(-steer)
  }
 }
 const rudder=hinge('rudder',[0,1.16,5.67],[0,1,.66])
 const nose=hinge('nose',[0,-.81,-2.25],[1,0,0])
 const cover=hinge('noseDoor',[.29,-.96,-2.25],[0,0,1])
 const wings=[-1,1].map(s=>{
  const side=s<0?'L':'R'
  return {
   s,
   flap:hinge('flap'+side,[s*1.38,.04,2.55],[s,-.029,.175]),
   leading:hinge('slat'+side,[s*1.38,-.05,.235],[s,-.009,.71]),
   tail:hinge('tail'+side,[s*1.08,0,5.82],[s,-.18,.15]),
   door:hinge('door'+side,[s*.705,-.59,.06],[0,0,1]),
   wheel:hinge('main'+side,[s*.58,-.62,1.55],[1,s*.17,-s*.58])
  }
 })
 return p=>{
  const gear=p.gear||0
  const opening=T.MathUtils.smoothstep(gear,0,.27)
  const down=T.MathUtils.smoothstep(gear,.2,1)
  const surface=deflection(p)
  rudder(surface.yaw)
  nose(-1.64*(1-down),down>.015,p.onGround?p.steer:0)
  cover(-1.53*(1-opening))
  for(const {s,flap,leading,tail,door,wheel} of wings){
   flap(s*surface.flap(s))
   leading(s*surface.leading)
   tail(s*surface.tail(s))
   door(-s*2.11*(1-opening))
   wheel(1.68*(1-down),down>.015)
  }
 }
}
