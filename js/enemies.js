// Vector Rift · Enemy roster, shields, damage and scoring
'use strict';

// ================= enemy types
// sk(): stroke the current path and give it a faint solid face
function sk(a=0.14){const g=ctx.globalAlpha;ctx.fillStyle=ctx.strokeStyle;ctx.globalAlpha=g*a;ctx.fill();ctx.globalAlpha=g;ctx.stroke()}
function rectP(x,y,w,h){ctx.beginPath();ctx.rect(x,y,w,h)}
const SHIELDABLE=['chaser','drifter','evader','splitter','phalanx'];
const ET={
 drifter:{r:16,hp:1,score:25,col:PU,shards:1,
  init(e){e.dir=rand(0,TAU);e.spin=rand(2,3.4)*(Math.random()<0.5?-1:1)},
  update(e,dt){e.dir+=Math.sin(e.t*1.3+e.seed)*dt*1.4;const s=80+dl*8;e.vx=Math.cos(e.dir)*s;e.vy=Math.sin(e.dir)*s;e.a+=e.spin*dt},
  onBounce(e){e.dir=Math.atan2(e.vy,e.vx)},
  draw(e){ctx.rotate(e.a);ctx.beginPath();for(let k=0;k<3;k++){const a=k*TAU/3;ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*16,Math.sin(a)*16);ctx.lineTo(Math.cos(a+1.05)*11,Math.sin(a+1.05)*11);ctx.closePath()}sk(0.2)}},
 chaser:{r:15,hp:1,score:50,col:CY,shards:2,
  update(e,dt){if(P.alive){const a=Math.atan2(P.y-e.y,P.x-e.x);e.vx+=Math.cos(a)*720*dt;e.vy+=Math.sin(a)*720*dt}
   const ms=165+dl*14,s=Math.hypot(e.vx,e.vy);if(s>ms){e.vx*=ms/s;e.vy*=ms/s}},
  draw(e){const w=15*(0.55+0.22*Math.sin(e.t*8+e.seed));ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(w,0);ctx.lineTo(0,17);ctx.lineTo(-w,0);ctx.closePath();sk(0.16);ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(w*0.45,0);ctx.lineTo(0,8);ctx.lineTo(-w*0.45,0);ctx.closePath();ctx.stroke()}},
 evader:{r:15,hp:1,score:100,col:GR,shards:2,
  update(e,dt){
   if(P.alive){const a=Math.atan2(P.y-e.y,P.x-e.x);e.vx+=Math.cos(a)*480*dt;e.vy+=Math.sin(a)*480*dt}
   for(const b of bullets){const dx=e.x-b.x,dy=e.y-b.y,dd=dx*dx+dy*dy;if(dd>170*170)continue;const bs=Math.hypot(b.vx,b.vy)||1,ux=b.vx/bs,uy=b.vy/bs;if(dx*ux+dy*uy<=0)continue;
    const perp=dx*-uy+dy*ux,side=perp>=0?1:-1,push=2700*(1-Math.sqrt(dd)/170);e.vx+=-uy*side*push*dt;e.vy+=ux*side*push*dt}
   const f=Math.exp(-1.6*dt);e.vx*=f;e.vy*=f;const ms=150+dl*10+260,s=Math.hypot(e.vx,e.vy);if(s>ms){e.vx*=ms/s;e.vy*=ms/s}e.a+=dt*2.2},
  draw(e){ctx.rotate(e.a);rectP(-14,-14,28,28);sk(0.14);ctx.rotate(-e.a*2);ctx.beginPath();ctx.moveTo(-8,-8);ctx.lineTo(8,8);ctx.moveTo(8,-8);ctx.lineTo(-8,8);ctx.stroke();ctx.strokeRect(-6,-6,12,12)}},
 splitter:{r:18,hp:2,score:75,col:MG,shards:2,
  update(e,dt){const a=Math.atan2(P.y-e.y,P.x-e.x)+Math.sin(e.t*1.7+e.seed)*0.8,s=70+dl*8;e.vx=lerp(e.vx,Math.cos(a)*s,dt*2);e.vy=lerp(e.vy,Math.sin(a)*s,dt*2);e.a+=dt*1.6},
  draw(e){ctx.rotate(e.a);rectP(-17,-17,34,34);sk(0.12);ctx.rotate(Math.PI/4);rectP(-9,-9,18,18);sk(0.25)},
  onDeath(e,sc){if(!sc)return;for(let k=0;k<3;k++)mkEnemy('mini',e.x+Math.cos(k*TAU/3)*14,e.y+Math.sin(k*TAU/3)*14,{spawn:0.12,oa:k*TAU/3,noShield:true})}},
 mini:{r:8,hp:1,score:30,col:PK,shards:1,
  init(e){if(e.oa==null)e.oa=rand(0,TAU)},
  update(e,dt){e.oa+=dt*5;const a=Math.atan2(P.y-e.y,P.x-e.x),s=200+dl*10;e.vx=Math.cos(a)*s+Math.cos(e.oa)*140;e.vy=Math.sin(a)*s+Math.sin(e.oa)*140;e.a+=dt*7},
  draw(e){ctx.rotate(e.a);rectP(-7,-7,14,14);sk(0.25)}},
 dart:{r:12,hp:1,score:50,col:OR,shards:1,
  init(e){const s=300+dl*14;if(e.dir==null)e.dir=rand(0,TAU);e.vx=Math.cos(e.dir)*s;e.vy=Math.sin(e.dir)*s;e.a=e.dir},
  update(e){e.a=Math.atan2(e.vy,e.vx)},
  draw(e){ctx.rotate(e.a);ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(-12,-9);ctx.lineTo(-5,0);ctx.lineTo(-12,9);ctx.closePath();sk(0.22)}},
 serpent:{r:13,hp:4,score:150,col:BL,shards:3,
  init(e){e.seg=[];for(let i=0;i<16;i++)e.seg.push({x:e.x,y:e.y});e.dir=rand(0,TAU)},
  update(e,dt){const want=Math.atan2(P.y-e.y,P.x-e.x)+Math.sin(e.t*2.2+e.seed)*0.9;e.dir+=clamp(angDiff(e.dir,want),-2.6*dt,2.6*dt);const s=150+dl*8;e.vx=Math.cos(e.dir)*s;e.vy=Math.sin(e.dir)*s;e.a=e.dir;if(Math.random()<dt*20)drop(e.x,e.y,0.8,22)},
  onBounce(e){e.dir=Math.atan2(e.vy,e.vx)},
  post(e){let qx=e.x,qy=e.y;for(const s of e.seg){const dx=s.x-qx,dy=s.y-qy,d=Math.hypot(dx,dy);if(d>14){s.x=qx+dx/d*14;s.y=qy+dy/d*14}qx=s.x;qy=s.y}},
  drawWorld(e){ctx.strokeStyle=COL[BL];ctx.lineWidth=2.2;ctx.beginPath();e.seg.forEach((s,i)=>{const r=8-i*0.3;ctx.moveTo(s.x+r,s.y);ctx.arc(s.x,s.y,r,0,TAU)});sk(0.12)},
  draw(e){ctx.rotate(e.a);ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(-6,-12);ctx.lineTo(-10,0);ctx.lineTo(-6,12);ctx.closePath();sk(0.2);ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(22,-6);ctx.moveTo(16,0);ctx.lineTo(22,6);ctx.stroke()}},
 singularity:{r:22,hp:14,score:150,col:RD,shards:5,
  init(e){e.abs=0;e.base=22},
  update(e,dt){
   e.vx*=Math.exp(-2*dt);e.vy*=Math.exp(-2*dt);e.r=e.base+e.abs*1.6;
   gridPull(e.x,e.y,520+e.abs*40,270);
   if(P.alive){const dx=e.x-P.x,dy=e.y-P.y,d=Math.hypot(dx,dy);if(d<360&&d>1){const f=(1-d/360)*170;P.x+=dx/d*f*dt;P.y+=dy/d*f*dt}}
   for(const o of enemies){if(o===e||o.dead||o.spawn>0||o.type==='singularity'||o.type==='prismlet'||o.type==='juggernaut')continue;const dx=e.x-o.x,dy=e.y-o.y,dd=dx*dx+dy*dy;if(dd>300*300)continue;const d=Math.sqrt(dd)||1;
    const f=(1-d/300)*240;o.x+=dx/d*f*dt;o.y+=dy/d*f*dt;
    if(d<e.r+o.r*0.4){o.dead=true;e.abs++;burst(o.x,o.y,ET[o.type].col,14,220,0.5);drop(e.x,e.y,-6,30);if(e.abs>=10){collapse(e);return}}}
   if(Math.random()<dt*30){const a=rand(0,TAU),R=rand(90,150);spark(e.x+Math.cos(a)*R,e.y+Math.sin(a)*R,Math.cos(a+1.9)*120,Math.sin(a+1.9)*120,0.7,Math.random()<0.5?RD:WH)}
  },
  draw(e){const p=0.5+0.5*Math.sin(e.t*(4+e.abs*0.8));ctx.beginPath();ctx.arc(0,0,e.r,0,TAU);sk(0.1);ctx.globalAlpha*=0.6+0.4*p;ctx.beginPath();ctx.arc(0,0,e.r*0.62,0,TAU);ctx.stroke();ctx.strokeStyle=COL[WH];ctx.beginPath();ctx.arc(0,0,e.r*0.28+p*3,0,TAU);ctx.stroke()}},
 spark:{r:7,hp:1,score:20,col:OR,shards:1,
  update(e,dt){const a=Math.atan2(P.y-e.y,P.x-e.x)+Math.sin(e.t*9+e.seed)*0.5;e.vx=lerp(e.vx,Math.cos(a)*290,dt*4);e.vy=lerp(e.vy,Math.sin(a)*290,dt*4);e.a+=dt*9},
  draw(e){ctx.rotate(e.a);ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(8,0);ctx.moveTo(0,-8);ctx.lineTo(0,8);ctx.stroke()}},
 mine:{r:10,hp:1,score:20,col:YE,shards:1,
  update(e,dt){e.vx*=0.9;e.vy*=0.9;e.a+=dt*1.4},
  draw(e){ctx.rotate(e.a);ctx.beginPath();for(let k=0;k<8;k++){const a=k*TAU/8,r=k%2?5:11;k?ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r):ctx.moveTo(r,0)}ctx.closePath();sk(0.2);
   ctx.globalAlpha*=0.4+0.6*(Math.sin(e.t*6+e.seed)>0?1:0);ctx.fillStyle=COL[YE];ctx.fillRect(-2,-2,4,4)}},
 // armored front: bullets from the front arc are deflected, the rear is exposed
 phalanx:{r:17,hp:3,score:200,col:MT,shards:3,
  init(e){e.face=Math.atan2(P.y-e.y,P.x-e.x);e.df=0},
  update(e,dt){const want=Math.atan2(P.y-e.y,P.x-e.x);e.face+=clamp(angDiff(e.face,want),-1.35*dt,1.35*dt);const s=95+dl*8;
   e.vx=lerp(e.vx,Math.cos(e.face)*s,dt*2);e.vy=lerp(e.vy,Math.sin(e.face)*s,dt*2);e.a=e.face;if(e.df>0)e.df-=dt},
  deflect(e,b){const ang=Math.atan2(b.y-e.y,b.x-e.x);if(Math.abs(angDiff(e.face,ang))>1.75)return false;
   e.df=0.12;const nx=Math.cos(ang),ny=Math.sin(ang),dt_=b.vx*nx+b.vy*ny,rx=b.vx-2*dt_*nx,ry=b.vy-2*dt_*ny;
   burst(b.x,b.y,MT,7,380,0.3,Math.atan2(ry,rx),0.9);burst(b.x,b.y,WH,3,260,0.2,Math.atan2(ry,rx),0.5);drop(b.x,b.y,1.6,20);sfx.deflect();return true},
  draw(e){ctx.rotate(e.a);ctx.beginPath();ctx.moveTo(10,-12);ctx.lineTo(14,0);ctx.lineTo(10,12);ctx.lineTo(-12,9);ctx.lineTo(-16,0);ctx.lineTo(-12,-9);ctx.closePath();sk(0.18);
   const fs=ctx.strokeStyle;ctx.strokeStyle=e.df>0?COL[WH]:COL[MT];ctx.lineWidth=4.2;ctx.beginPath();ctx.arc(0,0,e.r+8,-1.75,1.75);ctx.stroke();
   ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,e.r+13,-1.4,1.4);ctx.stroke();
   ctx.strokeStyle=COL[RD];ctx.lineWidth=2.2;ctx.globalAlpha*=0.6+0.4*Math.sin(e.t*7);ctx.beginPath();ctx.arc(-13,0,4,0,TAU);ctx.stroke();ctx.strokeStyle=fs}},
 // heavy hull: sheds plates as it takes damage, barely moved by fire or waves
 juggernaut:{r:27,hp:16,score:350,col:EM,shards:6,heavy:true,
  init(e){e.plates=4},
  update(e,dt){if(P.alive){const a=Math.atan2(P.y-e.y,P.x-e.x);e.vx+=Math.cos(a)*130*dt;e.vy+=Math.sin(a)*130*dt}
   const ms=58+dl*6,s=Math.hypot(e.vx,e.vy);if(s>ms){e.vx*=ms/s;e.vy*=ms/s}e.a+=dt*0.45;
   const pl=Math.ceil(e.hp/16*4);if(pl<e.plates){e.plates=pl;const a=e.a+pl*TAU/4+Math.PI/4;burst(e.x+Math.cos(a)*22,e.y+Math.sin(a)*22,EM,40,460,0.9,a,1.4);burst(e.x,e.y,WH,10,300,0.5);drop(e.x,e.y,12,40);light(e.x,e.y,EM,180,0.9,0.3);sfx.armor_crack();shake=Math.max(shake,4)}
   if(Math.random()<dt*25)drop(e.x,e.y,1.1,32)},
  onHit(e,b){e.vx+=b.vx*0.012;e.vy+=b.vy*0.012},
  draw(e){ctx.rotate(e.a);poly(0,0,17,8,0.2);ctx.beginPath();ctx.arc(0,0,6+1.5*Math.sin(e.t*5),0,TAU);ctx.stroke();
   for(let p=0;p<e.plates;p++){ctx.save();ctx.rotate(p*TAU/4+Math.PI/4);ctx.beginPath();ctx.moveTo(19,-10);ctx.lineTo(29,-14);ctx.lineTo(29,14);ctx.lineTo(19,10);ctx.closePath();sk(0.26);ctx.restore()}}},
 prismlet:{r:18,hp:8,score:400,col:OR,shards:4,
  init(e){if(e.oa==null)e.oa=rand(0,TAU);e.fireT=rand(1,2.4)},
  update(e,dt){e.oa+=dt*0.8;let tx,ty;if(boss&&boss.kind==='prism'){tx=boss.x+Math.cos(e.oa)*240;ty=boss.y+Math.sin(e.oa)*240}else{tx=P.x+Math.cos(e.oa)*300;ty=P.y+Math.sin(e.oa)*300}
   e.vx=clamp((tx-e.x)*2,-260,260);e.vy=clamp((ty-e.y)*2,-260,260);e.a+=dt*2;e.fireT-=dt;
   if(e.fireT<=0&&bossPause<=0&&P.alive){e.fireT=2.3;shoot(e.x,e.y,Math.atan2(P.y-e.y,P.x-e.x),230,OR,6)}},
  draw(e){ctx.rotate(e.a);ctx.beginPath();for(let k=0;k<3;k++){const a=k*TAU/3;k?ctx.lineTo(Math.cos(a)*19,Math.sin(a)*19):ctx.moveTo(19,0)}ctx.closePath();sk(0.2);ctx.beginPath();ctx.arc(0,0,5,0,TAU);ctx.stroke()}},
};
function mkEnemy(type,x,y,o){
  const d=ET[type];const e={type,x:clamp(x,20,W-20),y:clamp(y,20,H-20),vx:0,vy:0,r:d.r,hp:d.hp,maxHp:d.hp,a:rand(0,TAU),t:0,seed:rand(0,100),spawn:0.65,dead:false,hf:0,sh:0,shMax:0,shf:0,shRe:0};
  if(o)Object.assign(e,o);
  if(dirOn){e.q=true;spawned++}   // released by the director: counts towards the sector's quota
  if(!e.noShield&&mode!=='title'&&SHIELDABLE.includes(type)&&Math.random()<Math.min(0.6,stage().shieldP+loop*0.08)){e.shMax=e.sh=3+(dl>=4?1:0)}
  d.init&&d.init(e); enemies.push(e);
  if(e.spawn>=0.3)drop(e.x,e.y,-3.5,26);
  return e;
}
function collapse(e){
  e.dead=true; const n=8+e.abs;
  for(let k=0;k<n;k++){const a=k*TAU/n;mkEnemy('spark',e.x+Math.cos(a)*20,e.y+Math.sin(a)*20,{spawn:0.05,vx:Math.cos(a)*400,vy:Math.sin(a)*400})}
  burst(e.x,e.y,RD,90,700,1.1);burst(e.x,e.y,WH,40,500,0.8);drop(e.x,e.y,-40,90);splashRing(e.x,e.y,160,8,12,0.15);light(e.x,e.y,RD,420,1,0.6);shake=Math.max(shake,10);sfx.singularity_collapse();
}
function shieldHit(e,b){
  e.sh--;e.shf=0.14;e.shRe=3.2;const a=Math.atan2(b.y-e.y,b.x-e.x);
  burst(e.x+Math.cos(a)*(e.r+10),e.y+Math.sin(a)*(e.r+10),BL,6,300,0.3,a,1.2);drop(b.x,b.y,2,20);sfx.enemy_shield_hit();
  if(e.sh<=0){burst(e.x,e.y,BL,50,520,0.8);burst(e.x,e.y,WH,24,420,0.5);addRing(e.x,e.y,BL,e.r+50,0.35,3);drop(e.x,e.y,10,40);light(e.x,e.y,BL,220,1.2,0.35);sfx.enemy_shield_break()}
}
function killEnemy(e,scoring,quiet){
  if(e.dead)return; e.dead=true; const d=ET[e.type];
  const heft=e.r*0.35+(d.hp-1)*0.6+(e.shMax?3:0);
  burst(e.x,e.y,d.col,quiet?10:24+e.r*1.2,360+e.r*9,0.85); if(!quiet)burst(e.x,e.y,WH,6,240,0.4);
  drop(e.x,e.y,quiet?5:8+heft,clamp(24+e.r*1.1,22,90));
  if(!quiet){light(e.x,e.y,d.col,150+e.r*6+heft*8,0.8,0.42);splashRing(e.x,e.y,50+e.r*2,2+(d.hp>2?3:0),3+heft*0.4,0.12)}
  if(scoring){achKill();
    let base=d.score; if(e.type==='singularity')base+=e.abs*50; if(e.shMax)base*=2;
    addScore(base);
    econDrop(e);
    if(Math.random()<(d.heavy?0.14:0.016))spawnPowerup(e.x,e.y);
  }
  if(e.type==='serpent')e.seg.forEach((s,i)=>{if(i%2===0){burst(s.x,s.y,BL,6,200,0.5);if(!quiet)pend.push({t:i*0.03,x:s.x,y:s.y,amp:4,r:22})}});
  d.onDeath&&d.onDeath(e,scoring);
  if(!quiet)sfx.kill(e.r>15||d.hp>2);
}
function addScore(base){
  score+=base*mult*RUN.scoreMul;
  while(score>=nextLife){nextLife*=2;if(RUN.noExtra)continue;lives++;bombs++;addRing(P.x,P.y,GR,220,0.7,4);burst(P.x,P.y,GR,60,520,0.8);sfx.extra_life()}
}
function addRing(x,y,c,maxR,life,w=3){rings.push({x,y,c,r:4,maxR,life,ml:life,w})}
function shoot(x,y,a,s,c=PK,r=7){ebullets.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r,c});sfx.enemy_shot()}

