import fs from 'node:fs';
import {project} from '../site/geometry.mjs';
import {overview} from '../site/overview.mjs';
import {interior,basket} from '../site/interior.mjs';
for(const [name,model,scale,cy] of [['overview',overview,17,335],['interior',interior,95,400],['product',basket,155,450]]){
 const polys=project(model(),{scale,cy}).map(f=>'<polygon fill="'+f.color+'" points="'+f.p.map(p=>p.slice(0,2).map(n=>n.toFixed(1)).join(',')).join(' ')+'"/>');
 fs.writeFileSync('docs/previews/'+name+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 560"><rect width="960" height="560" fill="#ead1ae"/>'+polys.join('')+'</svg>')
}
