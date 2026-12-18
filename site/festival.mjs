import {trail} from './trail.mjs';
import {renderMap} from './map-draw.mjs';

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const smooth=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
const anchors=[[0,5,0],[-30,4,-9],[30,5,-9],[0,9,-32],[-42,20,-34],[24,33,-116]];
// Each standalone view starts from the actual node in the overview.
const views={
  atlas:[0,0,0],loom:[2,1.4,11],souk:[813,1.5,14],coffee:[1302,1.7,10],
  stage:[4320,3,18],wheel:[4643,9,24],product:[137,.74,2.6]
};
let loaded,played=false;
async function load(){
  if(!loaded)loaded=(async()=>{
    const path='assets/full-map/';
    const parts=await (await fetch(path+'manifest.json')).json();
    const blobs=await Promise.all(parts.map(async file=>{
      const response=await fetch(path+file);
      if(!response.ok)throw Error('Missing model data');
      return response.blob();
    }));
    const bytes=await new Response(new Blob(blobs).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n=new DataView(bytes).getUint32(12,true);
    const model=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,n)));
    return {bytes,model,start:n+28};
  })().catch(error=>{loaded=null;throw error});
  return loaded;
}

// The pin positions and the WebGL vertex shader share this world-to-clip transform.
function camera(eye,yaw,pitch,aspect,fov,ortho=0){
  const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch);
  const right=[a,0,-b],up=[-b*d,c,-a*d],back=[b*c,d,a*c];
  const y=ortho?2/ortho:1/Math.tan(fov/2),x=y/aspect;
  const m=new Float32Array(16);
  for(let i=0;i<3;i++){
    m[i*4]=right[i]*x;
    m[i*4+1]=up[i]*y;
    m[i*4+2]=back[i]*(ortho?-.004:-1.00032);
    m[i*4+3]=ortho?0:-back[i];
  }
  for(let k=0;k<4;k++)m[12+k]=-eye[0]*m[k]-eye[1]*m[k+4]-eye[2]*m[k+8];
  if(ortho)m[15]=1;
  else m[14]-=.16;
  return m;
}
function project(m,[x,y,z],w,h){
  const wClip=x*m[3]+y*m[7]+z*m[11]+m[15];
  return [(1+(x*m[0]+y*m[4]+z*m[8]+m[12])/wClip)*w/2,
    (1-(x*m[1]+y*m[5]+z*m[9]+m[13])/wClip)*h/2,wClip];
}
function blocked(x,z,objects){
  if(Math.abs(x)>63||z< -43||z>57)return true;
  for(const obj of objects){
    const dx=x-obj.x,dz=z-obj.z,m=obj.matrix;
    if(obj.name==='datePalm'){if(dx*dx+dz*dz<.3)return true;continue}
    const [w,d]=bounds[obj.name];
    if(Math.abs(dx*m[0]+dz*m[2])<w&&Math.abs(dx*m[8]+dz*m[10])<d)return true;
  }
  return false;
}
const bounds={AlSaduWeavingBooth:[3.8,3.3],CoffeePerfumeStall:[3.25,2.95],CraftSouk:[5.45,2.9],PerformanceStage:[8.6,5.4],LiwaFerrisWheel:[7,3.6]};

export function festival(canvas,key,pins=[],failed=()=>{},select=()=>{}){
  const world=canvas.parentElement,map=key==='atlas', [root,focus,span]=views[key];
  const prefs=matchMedia('(prefers-reduced-motion: reduce)');
  const listeners=new AbortController();
  const on=(el,event,fn,options={})=>el?.addEventListener(event,fn,{...options,signal:listeners.signal});
  const pointers=new Map(),keys=new Set();
  let renderer,gl,frame,closed=false,dirty=true,walking=false,tour=false;
  let time=0,previous=0,started=0,yaw=0,pitch=0,angle=-.33,elevation=.32;
  let dx=0,dy=0,zoom=1,x=0,z=12.8,stride=0,stickX=0,stickY=0;
  let lastPinch=0,changeAt=0,fromPose,lastPose;
  const $=id=>world.querySelector('#'+id);
  const resetWalk=()=>{x=0;z=12.8;yaw=0;pitch=.015;stride=0};
  const motion=()=>!prefs.matches&&!world.classList.contains('paused');
  function finishTour(){
    tour=false;
    world.classList.remove('tour');
    dirty=true;
  }
  let selected=null,orbit=0,tapStart,restUntil=0;
  function focusPlace(index){
    finishTour();
    if(selected===index)return;
    selected=index;
    dirty=true;
    if(walking)return;
    fromPose=lastPose;
    changeAt=motion()&&lastPose?performance.now():0;
    dx=dy=0;zoom=1;
    restUntil=performance.now()+2200;
  }
  // Intersect the screen ray with the five venue bounds, nearest surface first.
  function hitVenue(cx,cy){
    if(!lastPose)return null;
    const [ex,ey,ez,heading,tilt,fov]=lastPose;
    const w=canvas.clientWidth,h=canvas.clientHeight,t=Math.tan(fov/2);
    const u=(2*(cx-(walking?0:dx))-w)*t/h,v=(h-2*(cy-(walking?0:dy)))*t/h;
    const a=Math.cos(heading),b=Math.sin(heading),c=Math.cos(tilt),d=Math.sin(tilt);
    const ray=[a*u-b*(c+d*v),c*v-d,-b*u-a*(c+d*v)];
    const eye=[ex,ey,ez];
    let best=walking?31:Infinity,hit=null;
    hitOrder.forEach(([rx,rz],i)=>{
      const [ax,ay,az]=anchors[i];
      const center=[ax,ay/2,az],radius=[rx,ay/2,rz];
      let start=0,end=best;
      for(let k=0;k<3;k++){
        const offset=center[k]-eye[k];
        if(Math.abs(ray[k])<.000001){if(Math.abs(offset)>radius[k])return;continue}
        const near=(offset-radius[k])/ray[k],far=(offset+radius[k])/ray[k];
        start=Math.max(start,Math.min(near,far));
        end=Math.min(end,Math.max(near,far));
      }
      if(start<end){hit=i;best=start}
    });
    return hit;
  }
  const hitOrder=[bounds.AlSaduWeavingBooth,bounds.CraftSouk,bounds.CoffeePerfumeStall,bounds.PerformanceStage,bounds.LiwaFerrisWheel];
  if(map){
    on(canvas,'pointerup',e=>{
      if(tapStart&&tapStart.id===e.pointerId&&Math.hypot(tapStart.x-e.clientX,tapStart.y-e.clientY)<7){
        const r=canvas.getBoundingClientRect();
        select(hitVenue(e.clientX-r.left,e.clientY-r.top));
      }
      tapStart=null;
    });
    on(canvas,'contextmenu',e=>e.preventDefault());
    on(world,'pointerover',()=>{restUntil=performance.now()+1800});
    on(world,'focusin',()=>{restUntil=performance.now()+2500});
  }
  function mode(next){
    finishTour();
    if(next===walking)return;
    selected=null;walking=next;
    if(walking){dx=dy=0;zoom=1}
    keys.clear();
    stickX=stickY=0;
    fromPose=lastPose;
    changeAt=motion()?performance.now():0;
    world.classList.toggle('walking',walking);
    $('walk')?.setAttribute('aria-pressed',String(walking));
    $('overview')?.setAttribute('aria-pressed',String(!walking));
    if(walking)canvas.focus({preventScroll:true});
    dirty=true;
  }
  function reset(){
    finishTour();
    resetWalk();orbit=0;changeAt=0;
    dx=dy=0;zoom=1;angle=-.33;elevation=.32;
    dirty=true;
  }
  function magnify(factor){
    finishTour();
    zoom=clamp(zoom*factor,.65,3.5);
    dirty=true;
  }
  function spacing(){
    const [a,b]=pointers.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  }
  on(canvas,'pointerdown',e=>{
    const wasTour=tour;
    finishTour();
    restUntil=performance.now()+3000;
    tapStart=pointers.size||wasTour||e.button!==0?null:{id:e.pointerId,x:e.clientX,y:e.clientY};
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===2)lastPinch=spacing();
  });
  on(canvas,'pointermove',e=>{
    const prev=pointers.get(e.pointerId);
    if(!prev)return;
    if(tapStart&&Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y)>7)tapStart=null;
    const mx=e.clientX-prev.x,my=e.clientY-prev.y;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===2&&!walking){
      const dist=spacing();
      if(lastPinch)magnify(dist/lastPinch);
      lastPinch=dist;
    }else if(walking){
      yaw-=mx*.005;
      pitch=clamp(pitch+my*.005,-.85,1.05);
    }else if(map&&(e.buttons===2||e.shiftKey)){
      orbit-=mx*.006;
    }else if(map){
      dx=clamp(dx+mx,-canvas.clientWidth*zoom,canvas.clientWidth*zoom);
      dy=clamp(dy+my,-canvas.clientHeight*zoom,canvas.clientHeight*zoom);
    }else{
      angle-=mx*.011;
      elevation=clamp(elevation+my*.008,key==='product'?-.94:.04,1.3);
    }
    dirty=true;
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(canvas,event,e=>pointers.delete(e.pointerId));
  on(canvas,'wheel',e=>{
    if(walking)return;
    e.preventDefault();
    magnify(Math.exp(clamp(-e.deltaY*.002,-.3,.3)));
  },{passive:false});
  if(map){
    on(window,'keydown',e=>{
      if(!walking&&!document.querySelector('dialog[open]')&&['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();orbit+=e.key==='ArrowLeft'?-.09:.09;dirty=true;
      }
    });
    on($('walk'),'click',()=>mode(true));
    on($('overview'),'click',()=>mode(false));
    on($('skip'),'click',finishTour);
    on($('motion'),'click',()=>{
      finishTour();
      const paused=world.classList.toggle('paused');
      $('motion').setAttribute('aria-label',paused?'Resume animation':'Pause animation');
      $('motion').setAttribute('aria-pressed',String(paused));
    });
    on(window,'keydown',e=>{
      if(!walking||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;
      if(e.key==='Escape'){mode(false);return}
      if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.code)){
        e.preventDefault();keys.add(e.code);
      }
    });
    on(window,'keyup',e=>keys.delete(e.code));
    const joystick=$('stick');
    function stick(e){
      const r=joystick.getBoundingClientRect();
      const vx=e.clientX-r.left-r.width/2,vy=e.clientY-r.top-r.height/2;
      const radius=Math.max(33,Math.hypot(vx,vy));
      stickX=vx/radius;stickY=vy/radius;
      joystick.firstElementChild.style.transform='translate('+stickX*30+'px,'+stickY*30+'px)';
    }
    on(joystick,'pointerdown',e=>{joystick.setPointerCapture(e.pointerId);stick(e)});
    on(joystick,'pointermove',e=>{if(joystick.hasPointerCapture(e.pointerId))stick(e)});
    function release(){stickX=stickY=0;joystick.firstElementChild.style.transform=''}
    on(joystick,'lostpointercapture',release);
    on(window,'blur',()=>{keys.clear();release()});
  }

  function move(dt){
    const held=code=>Number(keys.has(code));
    const forward=held('KeyW')+held('ArrowUp')-held('KeyS')-held('ArrowDown')-stickY;
    const side=held('KeyD')-held('KeyA')+stickX;
    const turn=held('ArrowLeft')-held('ArrowRight');
    yaw+=turn*dt*1.65;
    const speed=dt*5.6/Math.max(1,Math.hypot(forward,side));
    const mx=(side*Math.cos(yaw)-forward*Math.sin(yaw))*speed;
    const mz=(-side*Math.sin(yaw)-forward*Math.cos(yaw))*speed;
    if(!blocked(x+mx,z,renderer.objects))x+=mx;
    if(!blocked(x,z+mz,renderer.objects))z+=mz;
    stride+=Math.hypot(mx,mz)*1.9;
    if(mx||mz||turn)dirty=true;
  }

  let stops=[],grid,route=[],lastCell='',firstLeg=0;
  function plan(ids){
    stops=[...ids];lastCell='';dirty=true;
    $('trail').hidden=!stops.length;
    $('directions').hidden=!stops.length;
    world.classList.toggle('routing',!!stops.length);
    if(stops.length){
      finishTour();
      if(!walking){dx=dy=0;zoom=1;orbit=0}
    }
  }
  function drawTrail(matrix,w,h){
    if(!stops.length)return;
    const cell=[Math.round(x),Math.round(z),...stops].join();
    if(cell!==lastCell){
      lastCell=cell;
      grid||=trail((a,b)=>blocked(a,b,renderer.objects));
      route=[];
      let a=x,b=z;
      for(const i of stops){
        const [tx,,tz]=anchors[i];
        const part=grid(a,b,tx,tz+[5,5,5,7,6][i]);
        if(!route.length)firstLeg=part.length-1;
        route.push(...part);
        [a,b]=part.at(-1);
      }
    }
    const [nx,nz]=route[Math.min(3,firstLeg)];
    const turn=Math.atan2(nx-x,z-nz)+yaw;
    $('pointer').style.transform='rotate('+(walking?turn:0)+'rad)';
    const arrived=firstLeg<=2;
    $('waypoint').textContent=pins[stops[0]].querySelector('span').textContent;
    const ar=document.documentElement.lang==='ar';
    $('remaining').textContent=arrived?(ar?'وصلت':'Arrived'):(ar?'تقريباً ':'~')+Math.ceil(route.length/1.35)+(ar?' ث · مسار افتراضي':' sec · virtual route');
    $('nextStop').hidden=stops.length<2;
    let line='',pen=false;
    for(const [a,b] of route){
      const [u,v,d]=project(matrix,[a,.24,b],w,h);
      if(d<.4){pen=false;continue}
      line+=(pen?'L':'M')+u.toFixed(1)+' '+v.toFixed(1);pen=true;
    }
    $('ribbon').setAttribute('d',line);
    $('waypoint').onclick=()=>select(stops[0]);
  }
  if(map){
    on($('nextStop'),'click',()=>{if(selected!==null)select(null);plan(stops.slice(1))});
    on($('stopTrail'),'click',()=>plan([]));
  }
  function labelPositions(matrix,w,h){
    const used=[];
    const panel=$('place');
    if(panel)panel.style.visibility='hidden';
    const sorted=pins.map((pin,i)=>({pin,i,point:project(matrix,map?anchors[i]:[1.45,1.74,1.35],w,h)}));
    if(walking)sorted.sort((a,b)=>a.point[2]-b.point[2]);
    if(selected!==null)sorted.sort((a,b)=>Number(b.i===selected)-Number(a.i===selected));
    for(const {pin,i,point:[px,py,depth]} of sorted){
      const width=pin.offsetWidth/2+3,height=pin.offsetHeight+7;
      const left=clamp(px,width,w-width);
      let top=py;
      if(walking)top=clamp(py,146,h*.55);
      else if(map&&i===4&&py>-45)top=Math.max(py,128);
      let visible=depth>.1&&px>0&&px<w&&top>height&&top<h-8;
      if(walking&&(depth>30||i===5||used.length>=3))visible=false;
      if(map&&visible){
        if(w<640&&top<139)top=140;
        for(const prev of used){
          if(Math.abs(left-prev.left)<prev.width+width&&Math.abs(top-prev.top)<height)
            top=prev.top-height;
        }
        if(top<58||top>h-69)visible=false;
      }
      if(i===selected&&visible&&panel&&!panel.hidden){
        const side=w<731?58:82;
        const pw=panel.offsetWidth,ph=panel.offsetHeight;
        // Lift the entire label stack so the selected canopy remains visible.
        const safeTop=h<560?114:w<731?151:128;
        top=Math.max(safeTop,top-ph-16);
        const px=clamp(left-pw/2,8,w-pw-side);
        const below=top+12,above=top-height-ph-8;
        const py=below+ph<h-80||above<70?Math.min(below,h-ph-78):above;
        panel.style.left=px+'px';
        panel.style.top=py+'px';
        panel.style.visibility='visible';
      }
      pin.style.visibility=visible?'visible':'hidden';
      if(!visible)continue;
      used.push({left,width,top});
      pin.style.left=left+'px';
      pin.style.top=top+'px';
    }
  }

  function draw(now){
    if(closed)return;
    frame=requestAnimationFrame(draw);
    if(!renderer||document.hidden)return;
    const active=motion()&&(map||key==='wheel');
    if(!active&&!dirty&&!tour&&!changeAt&&(!walking||(!keys.size&&!stickX&&!stickY)))return;
    if(!dirty&&now-previous<30)return;
    const dt=Math.min(.08,(now-previous)/1000);
    previous=now;
    if(active)time+=dt;
    if(walking)move(dt);
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const dpr=Math.min(devicePixelRatio,map?1.45:2);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      dirty=true;
    }
    const aspect=w/h,small=aspect<.95;
    // Orbit around the village centre. Freeze the drift while aiming at a pin.
    if(map&&!walking&&!tour&&active&&selected===null&&!pointers.size&&now>restUntil&&
      !world.querySelector('.pin:hover,.pin:focus-visible')&&!document.querySelector('dialog[open]'))
      orbit+=.012*dt*Math.cos(time*.14);
    const heading=.075+orbit,radius=small?65:50;
    const overview=[radius*Math.sin(heading),small?59:42,radius*Math.cos(heading),heading,small?.79:.67,small?1.56:.97];
    let pose=overview;
    if(tour){
      if(!started)started=now;
      const t=clamp((now-started)/4200,0,1);
      // Travel down the open lane before lifting above the roofs.
      const rise=smooth(clamp((t-.23)/.77,0,1));
      const lane=[-12+12*smooth(t*1.22>1?1:t*1.22),2.25+3*t,14.2-4.5*t,-1.15*(1-smooth(t)),.024,1.19];
      pose=overview.map((v,i)=>mix(lane[i],v,rise));
      if(t>=1||!motion())finishTour();
    }else if(walking){
      pose=[x,1.72+(motion()?.035*Math.sin(stride):0),z,yaw,pitch,small?1.4:1.12];
    }else if(!map){
      const dist=span*Math.max(.97,.9/aspect)/zoom;
      pose=[dist*Math.sin(angle)*Math.cos(elevation),focus+dist*Math.sin(elevation),dist*Math.cos(angle)*Math.cos(elevation),angle,elevation,.92];
    }else{
      if(selected!==null){
        const [ax,ay,az]=anchors[selected];
        const distance=(small?27:24)+(selected===4?16:0);
        const rise=distance*.58;
        const view=small?1.32:1;
        const pitch=Math.atan2(rise,distance)+Math.atan(-.13*Math.tan(view/2));
        pose=[ax+distance*Math.sin(heading),ay+rise,az+distance*Math.cos(heading),heading,pitch,view];
      }else pose=[...overview];
      pose[5]=2*Math.atan(Math.tan(pose[5]/2)/zoom);
    }
    if(changeAt&&fromPose){
      const progress=clamp((now-changeAt)/850,0,1);
      pose=pose.map((v,i)=>mix(fromPose[i],v,smooth(progress)));
      if(progress===1)changeAt=0;
    }
    lastPose=pose;
    const eye=pose.slice(0,3),matrix=camera(eye,pose[3],pose[4],aspect,pose[5]);
    if(map&&!walking&&!tour){
      for(let k=0;k<4;k++){
        matrix[4*k]+=matrix[4*k+3]*2*dx/w;
        matrix[4*k+1]-=matrix[4*k+3]*2*dy/h;
      }
    }
    const tangent=Math.tan(pose[5]/2);
    renderer.draw(matrix,eye,[tangent,-Math.tan(pose[4]),aspect,-.53+Math.sin(pose[3])],time,active);
    if(map)drawTrail(matrix,w,h);
    if(dirty||map)labelPositions(matrix,w,h);
    if(!changeAt)fromPose=null;
    dirty=false;
    world.classList.add('model-ready');
  }
  const resize=new ResizeObserver(()=>{dirty=true});
  resize.observe(canvas);
  async function init(){
    gl=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:false});
    if(!gl)throw Error('WebGL 2 unavailable');
    const data=await load();
    if(closed)return;
    const sun=camera([0,0,5],-2.146,.754,1,1,151);
    renderer=await renderMap(gl,data,root,sun);
    if(closed)return;
    tour=map&&!stops.length&&!played&&motion()&&!location.search&&!world.classList.contains('interacted');
    if(map)played=true;
    world.classList.toggle('tour',tour);
    dirty=true;
    frame=requestAnimationFrame(draw);
  }
  init().catch(error=>{
    if(closed)return;
    console.warn(error.message);
    world.classList.add('model-fallback');
    failed();
  });
  return {
    plan,zoom:magnify,reset,finishTour,focusPlace,
    turn(){angle+=.65;dirty=true},
    destroy(){
      closed=true;
      listeners.abort();
      resize.disconnect();
      cancelAnimationFrame(frame);
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    }
  };
}
