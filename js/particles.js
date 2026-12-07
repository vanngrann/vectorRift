// Vector Rift · Particle system and parallax stars
'use strict';

// ================= particles
const PMAX=3600;
const px=new Float32Array(PMAX),py=new Float32Array(PMAX),pvx=new Float32Array(PMAX),pvy=new Float32Array(PMAX),pl=new Float32Array(PMAX),pml=new Float32Array(PMAX),pc=new Uint8Array(PMAX);
let pn=0;
function spark(x,y,vx,vy,life,c){
  let i; if(pn<PMAX)i=pn++; else i=Math.random()*PMAX|0;
  px[i]=x;py[i]=y;pvx[i]=vx;pvy[i]=vy;pl[i]=life;pml[i]=life;pc[i]=c;
}
function burst(x,y,c,n,spd,life=0.85,dir=0,spread=TAU){
  for(let k=0;k<n;k++){const a=dir+(Math.random()-0.5)*spread,s=spd*(0.2+Math.pow(Math.random(),0.55)*0.8);spark(x,y,Math.cos(a)*s,Math.sin(a)*s,life*rand(0.55,1.15),c)}
}
let wells=[];
function updateParticles(dt){
  const f=Math.exp(-2.4*dt);
  for(let i=0;i<pn;i++){
    pl[i]-=dt; if(pl[i]<=0){pn--;px[i]=px[pn];py[i]=py[pn];pvx[i]=pvx[pn];pvy[i]=pvy[pn];pl[i]=pl[pn];pml[i]=pml[pn];pc[i]=pc[pn];i--;continue}
    pvx[i]*=f;pvy[i]*=f;
    for(let w=0;w<wells.length;w++){const W_=wells[w],dx=W_.x-px[i],dy=W_.y-py[i],dd=dx*dx+dy*dy;if(dd<W_.r2&&dd>16){const d=Math.sqrt(dd),g=W_.s*(1-d/W_.r)*dt;pvx[i]+=dx/d*g;pvy[i]+=dy/d*g}}
    px[i]+=pvx[i]*dt;py[i]+=pvy[i]*dt;
    if(px[i]<0){px[i]=0;pvx[i]=-pvx[i]*0.6}else if(px[i]>W){px[i]=W;pvx[i]=-pvx[i]*0.6}
    if(py[i]<0){py[i]=0;pvy[i]=-pvy[i]*0.6}else if(py[i]>H){py[i]=H;pvy[i]=-pvy[i]*0.6}
  }
}
function drawParticles(){
  ctx.lineWidth=1.7;
  for(let c=0;c<COL.length;c++){
    let any=false; ctx.beginPath();
    for(let i=0;i<pn;i++){ if(pc[i]!==c)continue; any=true;
      const k=Math.min(1,pl[i]/pml[i]*2.2),tl=0.034*k; ctx.moveTo(px[i],py[i]); ctx.lineTo(px[i]-pvx[i]*tl-0.7,py[i]-pvy[i]*tl); }
    if(any){ctx.strokeStyle=COL[c];ctx.stroke()}
  }
}

// ================= stars
const stars=[];for(let i=0;i<220;i++)stars.push({x:rand(-500,W+500),y:rand(-400,H+400),z:rand(0.15,0.6),b:rand(0.15,0.6)});
