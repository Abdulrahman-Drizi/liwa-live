import {project} from './geometry.mjs';
import {places} from './overview.mjs';
export function mount(canvas,mesh,mode,onPick,labels=[]){
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 let angle=-.47,zoom=1,dx=0,dy=0,hits=[],frame=0;
 const points=new Map();let moved=false,last=null,start=null;
 function draw(){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 const dpr=Math.min(devicePixelRatio,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 const map=mode==='map',scale=zoom*(map?Math.min(w/32,h/21):Math.min(w/(mode==='product'?3.6:8),h/(mode==='product'?3.2:5.7)));
 const settings={angle,scale,cx:w*.52+dx,cy:h*(map?.55:.78)+dy,tilt:map?.62:.42};hits=[];
 for(const f of project(mesh,settings)){const path=new Path2D();f.p.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();ctx.fillStyle=f.color;ctx.fill(path);ctx.lineWidth=.32;ctx.strokeStyle=f.color;ctx.stroke(path);if(f.tag)hits.push([path,f.tag])}
 labels.forEach((l,i)=>{const [x,z]=places[i],y=[3.8,3.7,3.8,4.4,8.2][i],p=project([{points:[[x,y,z],[x+.01,y,z],[x,y,z+.01]],color:'#ffffff'}],settings)[0].p[0];l.style.left=p[0]+'px';l.style.top=p[1]+'px'})
 }
 const paint=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)};
 function dist(){const [a,b]=[...points.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
 const magnify=s=>{zoom=Math.max(.55,Math.min(3.5,zoom*s));paint()};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});start={x:e.clientX,y:e.clientY};moved=points.size>1;last=points.size===2?dist():null};
 canvas.onpointermove=e=>{const prev=points.get(e.pointerId);if(!prev)return;points.set(e.pointerId,{x:e.clientX,y:e.clientY});if(points.size===2){const d=dist();if(last>0)magnify(d/last);last=d;moved=true;return}const x=e.clientX-prev.x,y=e.clientY-prev.y;if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>4)moved=true;if(mode==='map'){dx+=x;dy+=y}else angle+=x*.012;paint()};
 canvas.onpointercancel=e=>{points.delete(e.pointerId);moved=true};
 canvas.onpointerup=e=>{points.delete(e.pointerId);if(moved)return;const r=canvas.getBoundingClientRect();for(let i=hits.length-1;i>=0;i--){const [p,tag]=hits[i];if(ctx.isPointInPath(p,(e.clientX-r.left)*Math.min(devicePixelRatio,2),(e.clientY-r.top)*Math.min(devicePixelRatio,2))){onPick(tag);break}}};
 canvas.onwheel=e=>{e.preventDefault();magnify(e.deltaY<0?1.1:.91)};
 const ro=new ResizeObserver(paint);ro.observe(canvas);draw();
 return {zoom:magnify,turn:()=>{angle+=.5;paint()},reset:()=>{angle=-.47;zoom=1;dx=dy=0;paint()},destroy:()=>{ro.disconnect();cancelAnimationFrame(frame)}}
}
