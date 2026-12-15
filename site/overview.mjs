import {builder} from './geometry.mjs';
export const places=[[-7,3],[4,5],[8,-3],[-8,-7],[2,-11]];
export function overview(){
 const g=builder(),{box,face,tube}=g;
 const timber='#885638',sand='#e9ba80',cream='#f6ddad',wine='#924634';
 function tent(x,z,w,d,c,id){
 box(x-w/2,0,z-d/2,w,.22,d,sand,id);
 for(const i of [-1,1])for(const j of [-1,1])box(x+i*w*.47,.2,z+j*d*.46,.16,2.5,.16,timber,id);
 for(let i=0;i<12;i++){const a=x-w/2+w*i/12,b=a+w/12;for(const j of [-1,1])face([[a,2.5,z+j*d/2],[b,2.5,z+j*d/2],[b,3.7,z],[a,3.7,z]],i%3?c:cream,id)}
 box(x-w*.4,.4,z+d*.25,w*.8,.78,.65,timber,id);
 }
 tent(-7,3,6,4,wine,'0');tent(4,5,4,3,'#ae8344','1');tent(8,-3,4,4,'#39746a','2');
 for(let i=0;i<3;i++)tent(-15+i*3.8,-3,3.4,2.8,'#c28753','souq');
 box(-11,0,-9,6,.9,4,'#6e4e47','3');box(-11,.9,-9,6,3,.22,'#344c59','3');box(-11,4,-9,6,.28,4,cream,'3');
 for(let i=0;i<12;i++){const pt=t=>[2+3.6*Math.cos(t),4.5+3.6*Math.sin(t),-11],p=pt(i*Math.PI/6),q=pt((i+1)*Math.PI/6);
 tube(p,q,.12,cream,'4');tube([2,4.5,-11],p,.06,cream,'4');box(p[0]-.42,p[1]-.5,-11.45,.84,.53,.85,i%2?wine:'#39746a','4')}
 for(const x of [-1,5])tube([x,0,-10],[2,4.5,-11],.2,timber,'4');
 for(let i=0;i<32;i++){const x=-42+i*2.8,h=t=>2+8*Math.exp(-((t+11)**2)/105)+3*Math.sin(t/11);
 face([[x,0,-16],[x+2.8,0,-16],[x+2.8,h(x+2.8),-24],[x,h(x),-24]],'#d39a68')}
 for(let i=0;i<18;i++){const x=-14+i*1.55;box(x,0,0,1.45,.025,1.4,'#f8dbae')}

 // Lanterns line the route from the market to the stage.
 for(let i=0;i<8;i++){const x=-14+i*3.8;box(x,0,-.9,.11,1.45,.11,timber);box(x-.12,1.45,-1.04,.36,.46,.36,'#ffdc8c')}
 for(const [x,z] of [[-12,6],[11,3],[7,-12],[-4,-8],[10,7],[-14,-9]]){
 tube([x,0,z],[x+.25,2.8,z],.18,timber);
 for(let j=0;j<8;j++){const t=j*Math.PI/4,c=Math.cos(t),s=Math.sin(t);
 face([[x+.25,2.8,z],[x+c*.95-s*.28,3.13,z+s*.95+c*.28],[x+c*1.75,2.4,z+s*1.75],[x+c*.95+s*.28,3.13,z+s*.95-c*.28]],j%2?'#728658':'#839364')}
 }
 // A freestanding woven sign and a hanging textile identify the artisan tent.
 box(-9.5,0,5.35,.14,2,.14,timber,'0');box(-9.55,1.1,5.25,1.25,.82,.12,wine,'0');
 for(let j=0;j<5;j++)box(-9.45+j*.21,1.25,5.38,.09,.48,.04,cream,'0');
 return g.faces
}
