import {builder} from './geometry.mjs';
export function basket(){
 const g=builder(),tau=Math.PI*2,pt=(i,y,r)=>[r*Math.cos(i*tau/40),y,r*Math.sin(i*tau/40)];
 for(let j=0;j<12;j++)for(let i=0;i<40;i++){const y=j*.1,r=.65+j*.025,r2=r+.025;
 g.face([pt(i,y,r),pt(i+1,y,r),pt(i+1,y+.095,r2),pt(i,y+.095,r2)],(i+j)%10<3&&j>2&&j<9?'#853e33':(i+j)%2?'#d9aa69':'#bb824e','product')}
 for(let i=0;i<40;i++)g.tube(pt(i,1.2,.95),pt(i+1,1.2,.95),.045,'#9e663c','product');
 for(let i=0;i<20;i++){const p=t=>[.91*Math.cos(t),1.05+1.18*Math.sin(t),0];g.tube(p(i*Math.PI/20),p((i+1)*Math.PI/20),.075,'#a16d43','product')}
 for(const x of [-.92,.92])for(let j=0;j<3;j++)g.box(x-.055,.88+j*.085,-.12,.11,.045,.24,'#712d2d','product');return g.faces
}
export function interior(){
 const g=builder(),{box,tube}=g;box(-3,0,-2,6,.1,4,'#c99362');box(-3,.1,-2,6,2.8,.08,'#c58765');
 for(let i=0;i<28;i++)box(-2.9+i*.21,.16,-1.93,.11,2.68,.02,i%4?'#9d4839':'#eed0a1');
 for(const x of [-2.3,-.6])box(x,.1,-.8,.13,2,.14,'#754f39');for(const y of [.5,1.9])box(-2.3,y,-.8,1.82,.13,.16,'#875c3d');
 for(let i=0;i<20;i++)tube([-2.17+i*.077,.55,-.65],[-2.17+i*.077,1.95,-.65],.016,'#ebcf9e');
 box(-.15,.82,-.6,2.45,.16,1.6,'#91623e');for(const x of [0,1.98])for(const z of [-.49,.78])box(x,.1,z,.13,.73,.13,'#775038');
 for(const f of basket())g.face(f.points.map(([x,y,z])=>[1+x*.49,.98+y*.49,.22+z*.49]),f.color,'product');return g.faces
}
