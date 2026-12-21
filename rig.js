import * as T from 'three'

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
  const roll=T.MathUtils.clamp(p.roll/3.45,-1,1)
  const pitch=T.MathUtils.clamp(p.alpha*1.25+(p.load-1)*.019,-.29,.37)
  rudder(.16*p.x-.11*roll)
  nose(-1.64*(1-down),down>.015,p.onGround?p.steer:0)
  cover(-1.53*(1-opening))
  for(const {s,flap,leading,tail,door,wheel} of wings){
   flap(s*(.31*down+.33*s*roll))
   leading(-s*T.MathUtils.clamp(p.alpha*.85+.115*down,0,.34))
   tail(s*(-pitch+.145*s*roll))
   door(-s*2.11*(1-opening))
   wheel(1.68*(1-down),down>.015)
  }
 }
}
