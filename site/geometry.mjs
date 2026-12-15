// Mesh faces use x and z on the ground and y for elevation.
export function builder(){
 const faces=[];
 function face(points,color,tag=''){faces.push({points,color,tag})}
 function box(x,y,z,w,h,d,c,tag=''){
  const p=[[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]],q=p.map(([a,b,c])=>[a,b+h,c]);
  face(q,c,tag);for(let i=0;i<4;i++)face([p[i],p[(i+1)%4],q[(i+1)%4],q[i]],c,tag)
 }
 function tube(a,b,r,c,tag=''){
  const v=b.map((x,i)=>x-a[i]),len=Math.hypot(...v);if(!len)return;
  const n=v.map(x=>x/len),cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  let u=cross(n,Math.abs(n[1])>.9?[1,0,0]:[0,1,0]);const l=Math.hypot(...u);u=u.map(x=>x/l);const w=cross(n,u);
  const ring=(p,i)=>p.map((x,k)=>x+r*(u[k]*Math.cos(i*Math.PI/3)+w[k]*Math.sin(i*Math.PI/3)));
  for(let i=0;i<6;i++)face([ring(a,i),ring(a,i+1),ring(b,i+1),ring(b,i)],c,tag)
 }
 return {faces,face,box,tube}
}
export function project(faces,{angle=-.47,tilt=.58,scale=14,cx=480,cy=280}={}){
 const cs=Math.cos(angle),sn=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt);
 const point=([x,y,z])=>{const d=x*sn+z*cs;return [cx+(x*cs-z*sn)*scale,cy+(d*st-y*ct)*scale,d*ct+y*st]};
 return faces.map(({points,color,tag})=>{const p=points.map(point),[a,b,c]=points;
 const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
 const n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],shade=.70+.30*Math.abs((n[0]*.28+n[1]*.88+n[2]*.37)/(Math.hypot(...n)||1));
 const rgb=[1,3,5].map(i=>Math.round(parseInt(color.slice(i,i+2),16)*shade));return {p,color:'rgb('+rgb.join(',')+')',tag,depth:p.reduce((s,v)=>s+v[2],0)/p.length}}).sort((a,b)=>a.depth-b.depth)
}
