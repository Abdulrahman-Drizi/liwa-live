// Unit grid over the same collision map as Walk. Route to the nearest reachable entrance.
export function trail(blocked){
  const width=127,count=width*101,open=new Uint8Array(count);
  const point=id=>[id%width-63,Math.floor(id/width)-43];
  const id=(x,z)=>Math.round(x)+63+(Math.round(z)+43)*width;
  for(let k=0;k<count;k++)open[k]=+!blocked(...point(k));
  return (x,z,tx,tz)=>{
    const queue=[id(x,z)],prev=new Int32Array(count).fill(-1);
    let best=queue[0],dist=Infinity;
    prev[best]=best;
    for(let n=0;n<queue.length;n++){
      const k=queue[n],[a,b]=point(k),d=Math.hypot(a-tx,b-tz);
      if(d<dist){best=k;dist=d}
      if(!d)break;
      for(const step of [1,-1,width,-width]){
        const j=k+step;
        if(!open[j]||prev[j]!==-1)continue;
        const [u,v]=point(j);
        if(Math.abs(u-a)>1||blocked((a+u)/2,(b+v)/2))continue;
        prev[j]=k;queue.push(j);
      }
    }
    const line=[];
    for(let p=best;;p=prev[p]){
      line.push(point(p));
      if(p===prev[p])break;
    }
    return line.reverse();
  };
}
