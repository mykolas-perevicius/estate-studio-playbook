// A navigable cell is already inset from the architecture. Chairs and tables
// are applied separately so a removed piece gives its floor space back.
export class Navigation {
  constructor({offset,shape,cell},floor) {
    this.offset=offset;[this.w,this.h]=shape;this.cell=cell;
    if(floor.length!==this.w*this.h||!(cell>0))throw Error('Invalid walk surface');
    this.base=floor;this.clear=floor.slice();
  }
  point(index){return [this.offset[0]+(index%this.w+.5)*this.cell,this.offset[1]+(Math.floor(index/this.w)+.5)*this.cell];}
  index(x,z){
    const a=Math.floor((x-this.offset[0])/this.cell), b=Math.floor((z-this.offset[1])/this.cell);
    return a>=0&&b>=0&&a<this.w&&b<this.h?b*this.w+a:-1;
  }
  free(x,z){return this.clear[this.index(x,z)]===1;}
  block(items){
    this.clear.set(this.base);
    for(const [x,z,width,depth] of items){
      const ax=x-width/2-.14,bx=x+width/2+.14,az=z-depth/2-.14,bz=z+depth/2+.14;
      for(let j=Math.max(0,Math.floor((az-this.offset[1])/this.cell));j<this.h&&(j+.5)*this.cell+this.offset[1]<bz;j++){
        const left=Math.max(0,Math.floor((ax-this.offset[0])/this.cell)),right=Math.min(this.w,Math.ceil((bx-this.offset[0])/this.cell));
        if(right>left)this.clear.fill(0,j*this.w+left,j*this.w+right);
      }
    }
  }
  near(x,z,distance=1.1){
    if(this.free(x,z))return [x,z];
    const a=Math.floor((x-this.offset[0])/this.cell),b=Math.floor((z-this.offset[1])/this.cell);
    let bound=Math.ceil(distance/this.cell),pick=null,best=distance;
    for(let j=Math.max(0,b-bound);j<=Math.min(this.h-1,b+bound);j++)for(let i=Math.max(0,a-bound);i<=Math.min(this.w-1,a+bound);i++){
      const k=j*this.w+i;if(!this.clear[k])continue;
      const p=this.point(k),d=Math.hypot(p[0]-x,p[1]-z);
      if(d<best){best=d;pick=p;}
    }
    return pick;
  }
  line(p,q){
    const n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/(this.cell*.33)));
    for(let i=0;i<=n;i++)if(!this.free(p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n))return false;
    return true;
  }
  step(x,z,dx,dz){
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/(.45*this.cell)));
    dx/=n;dz/=n;
    for(let i=0;i<n;i++){
      if(this.free(x+dx,z))x+=dx;
      if(this.free(x,z+dz))z+=dz;
    }
    return [x,z];
  }
  route(p,destination){
    const q=this.near(...destination,.87);
    if(!q||!this.free(...p))return [];
    if(this.line(p,q))return [q];
    const a=this.index(...p),b=this.index(...q),next=new Int32Array(this.clear.length),from=new Int32Array(this.clear.length).fill(-1);
    let head=0,tail=1;
    next[0]=a;from[a]=a;
    while(head<tail&&from[b]<0){
      const i=next[head++],x=i%this.w;
      for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
        if(x+dx<0||x+dx>=this.w||(!dx&&!dz))continue;
        const j=i+dz*this.w+dx;
        if(!this.clear[j]||from[j]>=0)continue;
        if(dx&&dz&&(!this.clear[i+dx]||!this.clear[i+dz*this.w]))continue;
        next[tail++]=j;from[j]=i;
      }
    }
    if(from[b]<0)return [];
    const path=[q];
    for(let t=b;t!==a;t=from[t])path.push(this.point(t));
    path.push(p);path.reverse();
    const result=[];
    let i=0;
    while(i<path.length-1){
      let j=path.length-1;
      while(j>i+1&&!this.line(path[i],path[j]))j--;
      result.push(path[j]);i=j;
    }
    return result;
  }
}
export function plan(bounds,obstacles){
  const [x0,z0,x1,z1]=bounds,step=.04;
  const w=Math.floor((x1-x0)/step),h=Math.floor((z1-z0)/step);
  const nav=new Navigation({offset:[x0,z0],shape:[w,h],cell:step},new Uint8Array(w*h).fill(1));
  nav.block(obstacles);nav.base.set(nav.clear);
  return nav;
}
