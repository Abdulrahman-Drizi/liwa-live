// Column-major transforms match the supplied glTF node matrices.
const identity = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
function multiply(a,b) {
  return a.map((_,i) => a[i%4]*b[i&12]+a[4+i%4]*b[(i&12)+1]+
    a[8+i%4]*b[(i&12)+2]+a[12+i%4]*b[(i&12)+3]);
}
function spin(t) {
  const c=Math.cos(t), s=Math.sin(t);
  return [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1];
}
function frond(index,seed) {
  const theta=index*2.4+seed, c=Math.cos(theta),s=Math.sin(theta);
  const length=.78+.28*Math.sin(index*8.1+seed);
  const lift=.55*Math.sin(index*4.7+seed);
  return [length*c,0,-length*s,0, 0,.9,0,0, length*s,lift,length*c,0, 0,.65,0,1];
}

const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in vec3 tint;
layout(location=4) in mat4 model;
uniform mat4 view, sunView;
uniform float time;
uniform highp int kind;
uniform bool shadowPass;
out vec3 N, world, pigment, shadowPos;
out vec2 st;
void main(){
  vec4 p=model*vec4(position,1.);
  if(kind==2){
    float weight=smoothstep(.12,3.2,length(position.xz));
    float gust=sin(time*1.48+model[3].x*.32+model[3].z*.17)+.38*sin(time*3.1+p.z);
    p.x+=weight*(.18+.27*gust);
    p.y+=weight*.16*gust;
    p.z+=weight*.1*sin(time*1.5+p.x);
  }
  world=p.xyz;
  shadowPos=(sunView*p).xyz*.5+.5;
  gl_Position=shadowPass?sunView*p:view*p;
  st=uv;
  N=normalize(mat3(model)*normal);
  pigment=tint;
}`;

const fragment=`#version 300 es
precision highp float;
in vec3 N,world,pigment,shadowPos;
in vec2 st;
uniform sampler2D tex;
uniform highp sampler2DShadow depthMap;
uniform vec4 albedo;
uniform vec3 eye;
uniform vec2 tile;
uniform highp int kind;
uniform bool shadowPass, isolated;
uniform float time, cutoff;
out vec4 outColor;

float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 q=vec4(0.,1.,57.,58.)+dot(i,vec2(1.,57.));
  vec4 h=fract(sin(q)*43758.5453);
  return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
}
float sunVisibility(){
  if(isolated || any(lessThan(shadowPos,vec3(0.))) || any(greaterThan(shadowPos,vec3(1.))))return 1.;
  vec3 q=shadowPos-vec3(0.,0.,.00055);
  float sum=0.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)
    sum+=texture(depthMap,vec3(q.xy+vec2(float(x),float(y))*.00052,q.z));
  return sum/9.;
}
void main(){
  vec4 sampleColor=texture(tex,st*tile);
  float alpha=sampleColor.a*albedo.a;
  if(alpha<cutoff)discard;
  if(shadowPass){outColor=vec4(1.);return;}
  vec3 n=normalize(N);
  if(!gl_FrontFacing)n=-n;
  float distanceToEye=distance(eye,world);
  float light=max(dot(n,normalize(vec3(-.74,.83,-.48))),0.);
  float visibility=sunVisibility();
  vec3 base=pow(max(albedo.rgb*pigment,vec3(0.)),vec3(.4545))*sampleColor.rgb;
  if(kind==1){
    // Break up the tiling in the exported terrain texture with broad wind ripples.
    float variation=noise(world.xz*.046);
    float ripples=sin(world.x*1.3+world.z*5.+3.*noise(world.xz*.18));
    base=mix(vec3(.86,.61,.37),vec3(1.,.83,.59),variation*.72+.14);
    base*=.91+.12*sampleColor.r+.025*ripples*(1.-smoothstep(8.,48.,distanceToEye));
    float haze=noise(vec2(world.x*.13-time*.36,world.z*.75+sin(world.x*.4)*.22));
    base+=vec3(.12,.09,.052)*smoothstep(.6,.98,haze);
  }
  if(kind==2)base=mix(vec3(.11,.28,.2),vec3(.47,.61,.29),.5+.48*sin(dot(world,vec3(1.2,2.,.65))));
  if(kind==3)base=mix(vec3(.76,.37,.19),vec3(1.,.75,.48),clamp(n.y*.8+world.y*.008,0.,1.));
  vec3 ambient=vec3(.63,.61,.65)+max(n.y,0.)*.13;
  vec3 col=base*(ambient+visibility*vec3(.52,.41,.26)*light);
  if(kind==4)col=vec3(1.,.85,.48);
  if(!isolated){
    float fog=smoothstep(34.,185.,distanceToEye);
    col=mix(col,vec3(1.,.804,.627),min(.78,fog*.72));
  }
  if(!isolated){
    float dusk=.5-.5*cos(time*.043);
    col=mix(col,col*vec3(.43,.51,.75)+vec3(.028,.02,.05),dusk);
    if(kind==4)col+=dusk*vec3(.61,.39,.09);
  }
  outColor=vec4(col,alpha);
}`;

const skyVertex=`#version 300 es
out vec2 xy;
void main(){
  vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  xy=v*2.-1.;gl_Position=vec4(xy,1.,1.);
}`;
const skyFragment=`#version 300 es
precision highp float;
in vec2 xy;
uniform vec4 horizon;
uniform float dusk;
out vec4 color;
void main(){
  float y=xy.y*horizon.x+horizon.y;
  vec3 sky=mix(vec3(1.,.81,.62),vec3(.96,.71,.58),smoothstep(-.1,.18,y));
  sky=mix(sky,vec3(.32,.59,.71),smoothstep(.06,.65,y));
  float r=length(vec2(xy.x*horizon.z*horizon.x-horizon.w,y-.225));
  sky+=vec3(.39,.32,.14)*exp(-r*5.);
  sky=mix(sky,vec3(1.,.98,.81),1.-smoothstep(.046,.05,r));
  sky=mix(sky,mix(vec3(.92,.46,.29),vec3(.09,.12,.29),smoothstep(-.1,.38,y)),dusk);
  color=vec4(sky,1.);
}`;

const sandVertex=`#version 300 es
precision highp float;
uniform mat4 view;
uniform vec3 eye;
uniform float time;
out float opacity;
float hash(float n){return fract(sin(n*37.25)*43758.54);}
void main(){
  float i=float(gl_VertexID)+1., seed=hash(i);
  float t=time*(1.8+seed*3.);
  vec2 ref=clamp(eye.xz,vec2(-46.,-32.),vec2(46.,32.));
  vec2 xz=mod(vec2(seed*110.+t,hash(i+451.)*94.+t*.21)-ref+50.,100.)-50.+ref;
  float gust=sin(xz.x*.13+xz.y*.4-time*.86);
  float h=.09+pow(hash(i+852.),3.)*(.4+1.45*(.5+.5*gust));
  gl_Position=view*vec4(xz.x,h,xz.y,1.);
  gl_PointSize=clamp(68./max(.2,gl_Position.w),1.,4.);
  opacity=(.12+.38*seed)*smoothstep(-.6,.7,gust);
}`;
const sandFragment=`#version 300 es
precision mediump float;
in float opacity;
out vec4 color;
void main(){color=vec4(1.,.91,.68,opacity*(1.-smoothstep(.06,.5,length(gl_PointCoord-.5))));}`;

function program(gl,vs,fs) {
  const p=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(p,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const uniforms={};
  for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
    const name=gl.getActiveUniform(p,i).name;
    uniforms[name]=gl.getUniformLocation(p,name);
  }
  return {p,u:uniforms};
}

function sceneGroups(j,root){
  const groups=new Map(),objects=[];
  function add(mesh,world,update){
    if(!groups.has(mesh))groups.set(mesh,[]);
    groups.get(mesh).push({world,update});
  }
  function visit(id,parent,motion=null){
    const node=j.nodes[id],name=node.name;
    if(root===2&&name==='canopyGroup')return;
    if(root===0&&name==='beaconRing')return;
    // The separate vessel is only a few pixels wide in the village view.
    if(root===0&&name==='WovenProduct')return;
    let local=id===root?identity:node.matrix||identity;
    // The exported handles rotate around the vessel origin. Pivot at each side stud.
    if(name==='handleLeft'||name==='handleRight'){
      const side=name==='handleLeft'?-1:1;
      local=spin(-side*1.08);
      const mount=local.slice();
      mount[12]=side*.68-(side*.79*local[0]+.86*local[4]);
      mount[13]=.86-(side*.79*local[1]+.86*local[5]);
      local=mount;
    }
    const world=multiply(parent,local);
    let update=motion?time=>multiply(motion(time),local):null;
    if(name==='wheelRotor')update=time=>multiply(world,spin(time*.12));
    if(name==='gondola'&&motion)update=time=>multiply(multiply(motion(time),local),spin(-time*.12));
    if(root===0&&['AlSaduWeavingBooth','CoffeePerfumeStall','CraftSouk','PerformanceStage','LiwaFerrisWheel','datePalm'].includes(name)){
      objects.push({name,x:world[12],z:world[14],matrix:world});
    }
    if(node.mesh!==undefined){
      const mat=j.materials[j.meshes[node.mesh].primitives[0].material];
      if(mat.name==='DateFrond'){
        for(let k=0;k<13;k++)add(node.mesh,multiply(world,frond(k,id*.7)),null);
      }else add(node.mesh,world,update);
    }
    for(const child of node.children||[])visit(child,world,update);
  }
  visit(root,identity);
  return {groups,objects};
}

export async function renderMap(gl,{model:j,bytes,start},root,sunMatrix) {
  const main=program(gl,vertex,fragment),sky=program(gl,skyVertex,skyFragment),sand=program(gl,sandVertex,sandFragment);
  const {groups,objects}=sceneGroups(j,root),isolated=root!==0;
  const u=main.u;
  const makeBuffer=(target,values,usage=gl.STATIC_DRAW)=>{
    const buffer=gl.createBuffer();
    gl.bindBuffer(target,buffer);
    gl.bufferData(target,values,usage);
    return buffer;
  };
  const data=new Uint8Array(bytes,start);
  const vertices=makeBuffer(gl.ARRAY_BUFFER,data),indices=makeBuffer(gl.ELEMENT_ARRAY_BUFFER,data);
  function texture(image){
    const t=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,t);
    if(image)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    return t;
  }
  const white=texture();
  const textures=await Promise.all(j.images.map(async image=>{
    const v=j.bufferViews[image.bufferView];
    const bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes,start+v.byteOffset,v.byteLength)],{type:image.mimeType}));
    const t=texture(bitmap);
    bitmap.close();
    return t;
  }));
  const batches=[],moving=[];
  const offset=a=>j.bufferViews[a.bufferView].byteOffset+(a.byteOffset||0);
  for(const [mesh,instances] of groups){
    const transforms=new Float32Array(instances.flatMap(obj=>obj.world));
    const dynamic=instances.some(obj=>obj.update);
    const buffer=makeBuffer(gl.ARRAY_BUFFER,transforms,dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
    if(dynamic)moving.push({instances,buffer,transforms});
    for(const p of j.meshes[mesh].primitives){
      const material=j.materials[p.material],mat=material.pbrMetallicRoughness||{};
      const vao=gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
      ['POSITION','NORMAL','TEXCOORD_0','COLOR_0'].forEach((attr,i)=>{
        const a=j.accessors[p.attributes[attr]];
        if(!a)return;
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,Number(a.type.slice(-1)),a.componentType,!!a.normalized,j.bufferViews[a.bufferView].byteStride||0,offset(a));
      });
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      for(let k=0;k<4;k++){
        gl.enableVertexAttribArray(4+k);
        gl.vertexAttribPointer(4+k,4,gl.FLOAT,false,64,k*16);
        gl.vertexAttribDivisor(4+k,1);
      }
      const kind=({DesertSand:1,DateFrond:2,DuneSand:3,LanternGlow:4,FestoonBulb:4})[material.name]||0;
      const idx=j.accessors[p.indices],tx=mat.baseColorTexture;
      batches.push({vao,kind,mode:p.mode??4,idx,count:idx?idx.count:j.accessors[p.attributes.POSITION].count,
        size:instances.length,texture:tx?textures[j.textures[tx.index].source]:white,
        rgba:mat.baseColorFactor||[1,1,1,1],tile:tx?.extensions?.KHR_texture_transform?.scale||[1,1],
        cutoff:material.alphaMode==='MASK'?(material.alphaCutoff??.5):0,blend:material.alphaMode==='BLEND'});
    }
  }
  batches.sort((a,b)=>Number(a.blend)-Number(b.blend));
  gl.bindVertexArray(null);
  gl.vertexAttrib3f(3,1,1,1);
  const depth=gl.createTexture(),frame=gl.createFramebuffer(),size=isolated?1:2048;
  gl.bindTexture(gl.TEXTURE_2D,depth);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,size,size);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  const blankDepth=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,blankDepth);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1,1);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.useProgram(main.p);
  gl.uniform1i(u.depthMap,1);
  gl.uniform1i(u.isolated,isolated);
  gl.uniformMatrix4fv(u.sunView,false,sunMatrix);
  gl.enable(gl.DEPTH_TEST);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  function geometry(shadow){
    gl.uniform1i(u.shadowPass,shadow);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,shadow?blankDepth:depth);
    gl.activeTexture(gl.TEXTURE0);
    let blended=false;
    for(const b of batches){
      if(shadow&&(b.kind===1||b.kind===3||b.blend))continue;
      if(b.blend&&!blended){
        gl.enable(gl.BLEND);
        gl.depthMask(false);
        blended=true;
      }
      gl.bindVertexArray(b.vao);
      gl.bindTexture(gl.TEXTURE_2D,b.texture);
      gl.uniform1i(u.kind,b.kind);
      gl.uniform4fv(u.albedo,b.rgba);
      gl.uniform2fv(u.tile,b.tile);
      gl.uniform1f(u.cutoff,b.cutoff);
      if(b.idx)gl.drawElementsInstanced(b.mode,b.count,b.idx.componentType,offset(b.idx),b.size);
      else gl.drawArraysInstanced(b.mode,0,b.count,b.size);
    }
    gl.bindVertexArray(null);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  // A fixed sun needs one depth pass. Keep the expensive pass out of the animation loop.
  if(!isolated){
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
    gl.viewport(0,0,size,size);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    geometry(true);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  return {objects,draw(view,eye,horizon,time,motion){
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    if(!isolated){
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(sky.p);
      gl.uniform4fv(sky.u.horizon,horizon);
      gl.uniform1f(sky.u.dusk,.5-.5*Math.cos(time*.043));
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.enable(gl.DEPTH_TEST);
    }
    for(const {instances,buffer,transforms} of moving){
      instances.forEach((obj,i)=>{if(obj.update)transforms.set(obj.update(time),16*i)});
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,transforms);
    }
    gl.useProgram(main.p);
    gl.uniformMatrix4fv(u.view,false,view);
    gl.uniform3fv(u.eye,eye);
    gl.uniform1f(u.time,time);
    geometry(false);
    if(!isolated&&motion){
      gl.useProgram(sand.p);
      gl.uniformMatrix4fv(sand.u.view,false,view);
      gl.uniform3fv(sand.u.eye,eye);
      gl.uniform1f(sand.u.time,time);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      gl.drawArrays(gl.POINTS,0,3600);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
  }};
}
