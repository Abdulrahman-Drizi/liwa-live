// The same orthographic camera projects both the imported geometry and its labels.
const assets=new Map();
async function loadModel(key){
 if(!assets.has(key))assets.set(key,(async()=>{
  const full=key==='full-map',count=full?(await (await fetch('assets/full-map/manifest.json')).json()).length:key==='atlas'?17:9;
  const chunks=await Promise.all(Array.from({length:count},async(_,i)=>{
   const res=await fetch('assets/'+(full?'full-map/part':key)+'-'+String(i).padStart(2,'0')+'.bin');
   if(!res.ok)throw Error('Model unavailable');return res.arrayBuffer()
  }));
  const bytes=await new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n=new DataView(bytes).getUint32(12,true),model=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,n)));
  return {model,bytes,start:n+28}
 })().catch(e=>{assets.delete(key);throw e}));
 return assets.get(key)
}
const vert=`attribute vec3 a;attribute vec3 normal;attribute vec2 uv;uniform mat4 model;uniform vec4 camera;uniform vec4 frame;uniform vec3 center;varying vec2 tex;varying float light;
void main(){vec3 p=(model*vec4(a,1.)).xyz-center;float x=p.x*camera.x-p.z*camera.y;float d=p.x*camera.y+p.z*camera.x;float y=p.y*camera.z-d*camera.w;gl_Position=vec4(x*frame.x+frame.z,y*frame.y+frame.w,-(d*camera.z+p.y*camera.w)/500.,1.);tex=uv;light=.77+.23*abs(dot(normalize(mat3(model)*normal),normalize(vec3(-.45,.9,.4))));}`;
const frag=`precision mediump float;uniform vec3 color;uniform sampler2D image;uniform vec2 repeatUV;varying vec2 tex;varying float light;void main(){gl_FragColor=vec4(color*texture2D(image,fract(tex*repeatUV)).rgb*light,1.);}`;
const anchors=[[0,5,0],[-30,3.2,-9],[30,4,-9],[0,7,-32],[-42,17,-34],[24,22,-116]];
export function festival(canvas,key,pins=[],failed=()=>{}){
 const venues={souk:[559,621,[-30,1.55,-9],10],coffee:[910,1014,[30,2,-9],10],stage:[1385,1431,[0,3,-32],26],wheel:[1431,1513,[-42,8,-34],25]},venue=venues[key];
 const map=key==='atlas',startAngle=map?.16:-.35,tilt=map?.72:.41,center=map?[0,2,-8]:venue?venue[2]:[0,1.45,0];
 let angle=startAngle,dx=0,dy=0,zoom=1,closed=false,raf=0,gl,clean=[],last=0,ready=false;
 const pointers=new Map(),scale=()=>zoom*(map?Math.min(canvas.clientWidth/126,canvas.clientHeight/103):Math.min(canvas.clientWidth/(venue?venue[3]*1.45:12),canvas.clientHeight/(venue?venue[3]:7.6)));
 function position(){const w=canvas.clientWidth,h=canvas.clientHeight,s=scale(),a=Math.cos(angle),b=Math.sin(angle),c=Math.cos(tilt),d=Math.sin(tilt);
 pins.forEach((pin,i)=>{const xyz=map?anchors[i]:[1.45,2.6,1.35],x=xyz[0]-center[0],y=xyz[1]-center[1],z=xyz[2]-center[2];const px=w/2+dx+(a*x-b*z)*s,margin=pin.offsetWidth/2+3;pin.style.left=((px>=0&&px<=w)?Math.max(margin,Math.min(w-margin,px)):px)+'px';pin.style.top=(h*.5+dy+((b*x+a*z)*d-y*c)*s)+'px'})}
 let draw=()=>{};function repaint(){if(closed)return;position();cancelAnimationFrame(raf);raf=requestAnimationFrame(draw)}
 const resize=new ResizeObserver(repaint);resize.observe(canvas);
 function magnify(f){zoom=Math.max(.58,Math.min(5,zoom*f));repaint()}
 const dist=()=>{const [a,b]=pointers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size===2)last=dist()};
 canvas.onpointermove=e=>{const prev=pointers.get(e.pointerId);if(!prev)return;pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size===2){const d=dist();if(last)magnify(d/last);last=d}else if(map){dx+=e.clientX-prev[0];dy+=e.clientY-prev[1]}else angle+=(e.clientX-prev[0])*.012;repaint()};
 canvas.onpointercancel=canvas.onpointerup=e=>pointers.delete(e.pointerId);canvas.onwheel=e=>{e.preventDefault();magnify(e.deltaY<0?1.12:.89)};
 (async()=>{
 gl=canvas.getContext('webgl',{alpha:true,antialias:true});if(!gl)throw Error('WebGL unavailable');gl.getExtension('OES_element_index_uint');
 const {model:j,bytes,start}=await loadModel(map?'full-map':venue?'atlas':key);if(closed)return;
 if(map){const {renderMap}=await import('./map-draw.mjs');if(closed)return;const renderer=await renderMap(gl,j,bytes,start);if(closed){renderer.destroy();return}clean.push(renderer.destroy);draw=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||closed)return;const ratio=Math.min(devicePixelRatio,1.5);if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)}renderer.draw(center,[Math.cos(angle),Math.sin(angle),Math.cos(tilt),Math.sin(tilt)],[2*scale()/w,2*scale()/h,2*dx/w,-2*dy/h]);canvas.parentElement.classList.add('model-ready')};repaint();return}
 const program=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error('Shader unavailable');gl.attachShader(program,sh);gl.deleteShader(sh)}
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Shaders unavailable');gl.useProgram(program);clean.push(()=>gl.deleteProgram(program));
 const ul=n=>gl.getUniformLocation(program,n),cam=ul('camera'),fr=ul('frame'),matrix=ul('model'),color=ul('color'),rep=ul('repeatUV');
 gl.uniform3fv(ul('center'),center);
 const buf=(target)=>{const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,new Uint8Array(bytes,start),gl.STATIC_DRAW);clean.push(()=>gl.deleteBuffer(b))};buf(gl.ARRAY_BUFFER);buf(gl.ELEMENT_ARRAY_BUFFER);
 const attrs=['a','normal','uv'].map(n=>gl.getAttribLocation(program,n));
 const texture=(bitmap)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);if(bitmap)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,bitmap);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255]));for(const a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.LINEAR);for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE);clean.push(()=>gl.deleteTexture(t));return t};
 const white=texture(),textures=await Promise.all(j.images.map(async im=>{const b=j.bufferViews[im.bufferView];const bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes,start+b.byteOffset,b.byteLength)],{type:im.mimeType}));const t=closed?null:texture(bitmap);bitmap.close();return t}));if(closed)return;
 const commands=(venue?j.nodes.slice(venue[0],venue[1]):j.nodes).flatMap(n=>j.meshes[n.mesh].primitives.map(p=>({m:n.matrix,p,mat:j.materials[p.material].pbrMetallicRoughness||{}})));
 gl.enable(gl.DEPTH_TEST);
 draw=()=>{if(closed)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const dpr=Math.min(devicePixelRatio,1.7);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform4f(cam,Math.cos(angle),Math.sin(angle),Math.cos(tilt),Math.sin(tilt));gl.uniform4f(fr,2*scale()/w,2*scale()/h,2*dx/w,-2*dy/h);
 for(const {m,p,mat} of commands){gl.uniformMatrix4fv(matrix,false,m);const factor=mat.baseColorFactor||[1,1,1];gl.uniform3f(color,...factor.slice(0,3).map(x=>Math.pow(x,.45)));const tx=mat.baseColorTexture;gl.bindTexture(gl.TEXTURE_2D,tx?textures[j.textures[tx.index].source]:white);gl.uniform2fv(rep,tx?.extensions?.KHR_texture_transform?.scale||[1,1]);
 ['POSITION','NORMAL','TEXCOORD_0'].forEach((k,i)=>{const a=j.accessors[p.attributes[k]],loc=attrs[i];if(!a){gl.disableVertexAttribArray(loc);return}gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,i===2?2:3,a.componentType,false,0,(j.bufferViews[a.bufferView].byteOffset||0)+(a.byteOffset||0))});
 const idx=j.accessors[p.indices];if(idx)gl.drawElements(gl.TRIANGLES,idx.count,idx.componentType,(j.bufferViews[idx.bufferView].byteOffset||0)+(idx.byteOffset||0));else gl.drawArrays(gl.TRIANGLES,0,j.accessors[p.attributes.POSITION].count)}
 canvas.parentElement.classList.add('model-ready');ready=true};repaint()
 })().catch(()=>{if(!closed){canvas.parentElement.classList.add('model-fallback');failed()}});
 repaint();return {zoom:magnify,turn:()=>{angle+=.34;repaint()},reset:()=>{angle=startAngle;zoom=1;dx=dy=0;repaint()},destroy:()=>{closed=true;resize.disconnect();cancelAnimationFrame(raf);for(const f of clean)f();gl?.getExtension('WEBGL_lose_context')?.loseContext()}}
}
