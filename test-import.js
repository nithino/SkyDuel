// A small synthetic GLB to exercise local loading without a third-party file.
export function fixture(){
 const data=Buffer.from(new Float32Array([-1,0,1,1,0,1,0,.3,-2]).buffer)
 const json=JSON.stringify({asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0}}]}],buffers:[{byteLength:data.length}],bufferViews:[{buffer:0,byteLength:data.length}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3',min:[-1,0,-2],max:[1,.3,1]}]})
 const text=Buffer.from(json.padEnd(Math.ceil(json.length/4)*4))
 const header=Buffer.from(new Uint32Array([0x46546c67,2,28+text.length+data.length,text.length,0x4e4f534a]).buffer)
 const chunk=Buffer.from(new Uint32Array([data.length,0x004e4942]).buffer)
 return Buffer.concat([header,text,chunk,data])
}
