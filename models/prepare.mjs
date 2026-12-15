import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url), sharp=require(process.env.SHARP_PATH||'sharp');
const input=fs.readFileSync(process.argv[2]),size=input.readUInt32LE(12),j=JSON.parse(input.subarray(20,20+size)),bin=input.subarray(28+size);
const ident=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mult=(a,b)=>a.map((_,i)=>[0,1,2,3].reduce((v,k)=>v+a[k*4+i%4]*b[(i>>2)*4+k],0));
const pos=(m,x,y,z)=>[0,1,2].map(k=>m[k]*x+m[4+k]*y+m[8+k]*z+m[12+k]);
const buf=v=>bin.subarray(j.bufferViews[v].byteOffset||0,(j.bufferViews[v].byteOffset||0)+j.bufferViews[v].byteLength);
const pics=await Promise.all(j.images.map(async im=>await sharp(buf(im.bufferView)).resize({width:256,height:256,fit:'inside'}).removeAlpha().raw().toBuffer({resolveWithObject:true})));
const sets={atlas:[2,223,426,555,684,813,957,1173,1302,1431,1503,1575,2280,4320,4643,4835],loom:[2],souk:[223],coffee:[426],stage:[4320],wheel:[4643]};
const paths='site/assets/';
for(const [key,roots] of Object.entries(sets)){
 const parts=[],verts=[],out={asset:{version:'2.0'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[],textures:[],images:[]},cache=new Map(),access=new Map(),materials=new Map(),mcache=new Map(),textures=new Map();let offset=0;
 function view(data){const hash=createHash('sha256').update(data).digest('hex');if(cache.has(hash))return cache.get(hash);const i=out.bufferViews.push({buffer:0,byteOffset:offset,byteLength:data.length})-1;parts.push(data);offset+=data.length;const pad=(-offset)&3;parts.push(Buffer.alloc(pad));offset+=pad;cache.set(hash,i);return i}
 function accessor(i){const a=j.accessors[i],v={...a,bufferView:view(buf(a.bufferView))};const id=JSON.stringify(v);if(!access.has(id))access.set(id,out.accessors.push(v)-1);return access.get(id)}
 async function mat(i){if(materials.has(i))return materials.get(i);const m=structuredClone(j.materials[i]);const t=m.pbrMetallicRoughness?.baseColorTexture;if(t){const src=j.textures[t.index].source;if(!textures.has(src)){const im=pics[src];const jpg=await sharp(im.data,{raw:im.info}).jpeg({quality:73}).toBuffer();textures.set(src,out.textures.push({source:out.images.push({bufferView:view(jpg),mimeType:'image/jpeg'})-1})-1)}t.index=textures.get(src)}const idx=out.materials.push(m)-1;materials.set(i,idx);return idx}
 const tris=[];
 async function walk(i,parent,shade=true){const n=j.nodes[i];if(key==='loom'&&n.name==='canopyGroup')return;const world=mult(parent,n.matrix||ident);
 if(n.mesh!==undefined){const primitives=[];for(const p of j.meshes[n.mesh].primitives){if(p.mode!==4&&p.mode!==undefined)continue;const attrs=Object.fromEntries(Object.entries(p.attributes).filter(([k])=>['POSITION','NORMAL','TEXCOORD_0'].includes(k)).map(([k,v])=>[k,accessor(v)]));primitives.push({attributes:attrs,...(p.indices==null?{}:{indices:accessor(p.indices)}),material:await mat(p.material)});const P=buf(j.accessors[p.attributes.POSITION].bufferView),A=j.accessors[p.indices]||j.accessors[p.attributes.POSITION],I=p.indices==null?null:buf(A.bufferView),comp=A.componentType===5125?4:2,material=j.materials[p.material],factor=material.pbrMetallicRoughness?.baseColorFactor||[1,1,1];const texture=material.pbrMetallicRoughness?.baseColorTexture,im=texture&&pics[j.textures[texture.index].source],uv=p.attributes.TEXCOORD_0!=null&&buf(j.accessors[p.attributes.TEXCOORD_0].bufferView);
 for(let t=0;t<A.count;t+=3){const ids=[0,1,2].map(k=>I?I.readUIntLE((t+k)*comp,comp):t+k),v=ids.map(q=>pos(world,...[0,4,8].map(d=>P.readFloatLE(q*12+d))));let c=factor.slice(0,3).map(x=>255*x**.45);if(im&&uv){const q=ids[0],u=uv.readFloatLE(q*8),vv=uv.readFloatLE(q*8+4),ix=(Math.floor(((u%1+1)%1)*im.info.width)+Math.floor(((vv%1+1)%1)*im.info.height)*im.info.width)*3;c=c.map((x,k)=>x*im.data[ix+k]/255)}tris.push([v,c])}}
 if(primitives.length){const sig=JSON.stringify(primitives);if(!mcache.has(sig))mcache.set(sig,out.meshes.push({primitives})-1);out.scenes[0].nodes.push(out.nodes.push({mesh:mcache.get(sig),matrix:world})-1)}}
 for(const kid of n.children||[])await walk(kid,world)}
 for(const root of roots)await walk(root,ident);
 out.buffers=[{byteLength:offset}];out.extensionsUsed=['KHR_texture_transform'];const meta=Buffer.from(JSON.stringify(out));const ml=(meta.length+3)&~3,full=Buffer.alloc(28+ml+offset);full.write('glTF');full.writeUInt32LE(2,4);full.writeUInt32LE(full.length,8);full.writeUInt32LE(ml,12);full.write('JSON',16);full.fill(32,20,20+ml);meta.copy(full,20);full.writeUInt32LE(offset,20+ml);full.write('BIN\0',24+ml);Buffer.concat(parts).copy(full,28+ml);
 if(key==='atlas'||key==='loom'){const packed=gzipSync(full,{level:9});for(let off=0,i=0;off<packed.length;off+=96000,i++)fs.writeFileSync(paths+key+'-'+String(i).padStart(2,'0')+'.bin',packed.subarray(off,off+96000))}
 // Render reference perspectives from the exact triangles used above.
 const W=720,H=420,rgb=Buffer.alloc(W*H*3),depth=new Float32Array(W*H).fill(-Infinity);
 const ang=key==='atlas'?.22:-.36,tilt=key==='atlas'?.7:.38;
 const project=([x,y,z])=>{const a=x*Math.cos(ang)-z*Math.sin(ang),d=x*Math.sin(ang)+z*Math.cos(ang);return [a,-y*Math.cos(tilt)+d*Math.sin(tilt),d*Math.cos(tilt)+y*Math.sin(tilt)]};
 const flat=tris.map(([v,c])=>[v.map(project),c]);let lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];
 for(const [v] of flat)for(const p of v)for(let k=0;k<2;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k])}
 const scale=Math.min(W*.91/(hi[0]-lo[0]),H*.89/(hi[1]-lo[1]));for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=y/H;rgb.set([242-26*t,211-36*t,166-39*t],(y*W+x)*3)}
 for(const [v,c] of flat){const [[x0,y0,z0],[x1,y1,z1],[x2,y2,z2]]=v.map(([x,y,z])=>[(x-(lo[0]+hi[0])/2)*scale+W/2,(y-(lo[1]+hi[1])/2)*scale+H/2,z]);const det=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);if(Math.abs(det)<.03)continue;
 const normal=[(y1-y0)*(z2-z0)-(z1-z0)*(y2-y0),(z1-z0)*(x2-x0)-(x1-x0)*(z2-z0),det/scale],l=Math.hypot(...normal)||1,light=.66+.34*Math.abs((-.4*normal[0]-.75*normal[1]+.52*normal[2])/l),color=c.map(x=>Math.min(255,Math.max(0,x*light)));
 for(let y=Math.max(0,Math.floor(Math.min(y0,y1,y2)));y<=Math.min(H-1,Math.ceil(Math.max(y0,y1,y2)));y++)for(let x=Math.max(0,Math.floor(Math.min(x0,x1,x2)));x<=Math.min(W-1,Math.ceil(Math.max(x0,x1,x2)));x++){const a=((y1-y2)*(x-x2)+(x2-x1)*(y-y2))/det,b=((y2-y0)*(x-x2)+(x0-x2)*(y-y2))/det,d=1-a-b;if(a<0||b<0||d<0)continue;const z=a*z0+b*z1+d*z2,idx=y*W+x;if(z>depth[idx]){depth[idx]=z;rgb.set(color,idx*3)}}}
 await sharp(rgb,{raw:{width:W,height:H,channels:3}}).jpeg({quality:84}).toFile(paths+key+'.jpg');console.log(key,tris.length,full.length)
}
