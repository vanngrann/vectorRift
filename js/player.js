// Vector Rift · Player weapons, beam, black holes, death, bombs
'use strict';

// ================= player
const beamProbe={x:0,y:0,vx:0,vy:0};   // reused sample point for beam-vs-guardian tests
function fire(){
  const a=Math.atan2(lastAim.y,lastAim.x),ca=Math.cos(a),sa=Math.sin(a),L=P.size,G=gunStats();
  const r0=4+L*2.4,d0=G.dmg*(1+L*0.3),pr=G.pierce,bo=G.bounce;
  const mk=(aa,spd,o)=>{const side=o.side||0;bullets.push(Object.assign({x:P.x+ca*14-sa*side,y:P.y+sa*14+ca*side,vx:Math.cos(aa)*spd+P.vx*0.3,vy:Math.sin(aa)*spd+P.vy*0.3,life:1.2,pierce:pr,bounce:bo,r:r0,dmg:d0,kind:'std',last:null,bcd:0,shieldPass:G.shieldPass,heat:tier('damage')},o))};
  const w=P.weapon;
  const n=G.n,sp=G.fan;
  for(let k=0;k<n;k++){const off=(k-(n-1)/2)*sp;mk(a+off+rand(-0.012,0.012),1150,{side:(k-(n-1)/2)*(4+L)})}
  P.fireT=G.rate; sfx.shoot();
}
// ---- beam: continuous laser, reflects off walls when Bounce is active
let beam=null;
function castBeam(x,y,dx,dy,bounces){
  const segs=[];
  for(let s=0;s<=bounces;s++){
    let t=1e9; if(dx>1e-6)t=Math.min(t,(W-x)/dx);else if(dx<-1e-6)t=Math.min(t,-x/dx); if(dy>1e-6)t=Math.min(t,(H-y)/dy);else if(dy<-1e-6)t=Math.min(t,-y/dy);
    const ex=x+dx*t,ey=y+dy*t; segs.push([x,y,ex,ey]);
    if(ex<=0.5||ex>=W-0.5)dx=-dx; if(ey<=0.5||ey>=H-0.5)dy=-dy;
    x=clamp(ex,0.6,W-0.6);y=clamp(ey,0.6,H-0.6);
  }
  return segs;
}
function beamDamage(bm,dmg){
  const half=bm.w/2,dir=bm.segs[0],dl=Math.hypot(dir[2]-dir[0],dir[3]-dir[1])||1;
  for(const e of enemies){if(e.dead||e.spawn>0)continue;const rr=e.r+half+(e.sh>0?8:0);
    for(const sg of bm.segs){if(segDist2(e.x,e.y,sg[0],sg[1],sg[2],sg[3])<rr*rr){const fb={x:e.x,y:e.y,vx:(sg[2]-sg[0])/dl*500,vy:(sg[3]-sg[1])/dl*500};dmgEnemy(e,dmg,fb);burst(e.x,e.y,MG,4,300,0.3);break}}}
  for(const B of guards){if(B.enter>0||B.dying)continue;let hits=0;curDmg=dmg;
    outer:for(const sg of bm.segs){const len=Math.hypot(sg[2]-sg[0],sg[3]-sg[1]),n=Math.ceil(len/14);
      for(let i=0;i<=n;i++){beamProbe.x=lerp(sg[0],sg[2],i/n);beamProbe.y=lerp(sg[1],sg[3],i/n);if(hitBoss(B,beamProbe)){hits++;i+=5;if(hits>=2||B.dying)break outer}}}
    curDmg=1}
  for(let i=ebullets.length-1;i>=0;i--){const b=ebullets[i];for(const sg of bm.segs)if(segDist2(b.x,b.y,sg[0],sg[1],sg[2],sg[3])<(half+b.r)**2){burst(b.x,b.y,b.c,4,200,0.3);ebullets.splice(i,1);break}}
}
function updateBeam(dt,inp){
  if(!(P.alive&&P.weapon==='beam'&&inp.fire)){beam=null;return}
  const L=P.size,w=16+L*5;
  beam={segs:castBeam(P.x+lastAim.x*14,P.y+lastAim.y*14,lastAim.x,lastAim.y,BOUNCE_N[tier('bounce')]+(P.bounceT>0?2:0)),w};
  P.beamTick-=dt; if(P.beamTick<=0){P.beamTick=0.05*fireMul(tier('firerate'));beamDamage(beam,(1+L*0.3)*dmgMul(tier('damage')))}
  for(const sg of beam.segs){const len=Math.hypot(sg[2]-sg[0],sg[3]-sg[1]);for(let d=60;d<len;d+=120)gridPull(lerp(sg[0],sg[2],d/len),lerp(sg[1],sg[3],d/len),240,130)}
  const e=beam.segs[beam.segs.length-1];burst(e[2],e[3],Math.random()<0.5?MG:WH,3,380,0.3);
  P.vx-=lastAim.x*900*dt;P.vy-=lastAim.y*900*dt;
  shake=Math.max(shake,2); sfx.beam();
}
function drawBeam(){
  if(!beam)return; const fl=1+Math.sin(uiTime*60)*0.08;
  for(const [c,wm,al] of [[MG,1,0.3],[MG,0.55,0.65],[WH,0.2,0.95]]){ctx.strokeStyle=COL[c];ctx.globalAlpha=al;ctx.lineWidth=beam.w*wm*fl;ctx.beginPath();for(const sg of beam.segs){ctx.moveTo(sg[0],sg[1]);ctx.lineTo(sg[2],sg[3])}ctx.stroke()}
  ctx.globalAlpha=1;
}
// ---- deployable black hole: pulls enemies and enemy fire, bends your bullets; you are immune
let holes=[],holeReq=false;
function deployHole(){
  holeReq=false; if(P.bh<=0||!P.alive||mode==='title'||mode==='bossdead')return;
  P.bh--; holes.push({x:P.x,y:P.y,life:6.5,ml:6.5,t:0});
  drop(P.x,P.y,24,70); burst(P.x,P.y,PU,60,500,0.8); burst(P.x,P.y,WH,20,300,0.5); sfx.black_hole();
}
function updateHoles(dt){
  for(let i=holes.length-1;i>=0;i--){const h=holes[i];h.life-=dt;h.t+=dt;const f=Math.min(1,h.t/0.4)*Math.min(1,Math.max(0,h.life)/0.6);
    gridPull(h.x,h.y,760*f,440);
    for(const e of enemies){if(e.dead||e.spawn>0)continue;const dx=h.x-e.x,dy=h.y-e.y,d=Math.hypot(dx,dy)||1;if(d>360)continue;
      const k=ET[e.type].heavy?0.35:1,pull=((1-d/360)*380+(d<120?140:0))*f*k,mv=Math.min(pull*dt,d);e.x+=dx/d*mv;e.y+=dy/d*mv;
      if(d<30){e.hp-=14*dt*(ET[e.type].heavy?0.6:1);e.hf=0.05;e.sh=0;if(e.hp<=0){killEnemy(e,true);if((h.kills=(h.kills||0)+1)>=15&&!RUSH.on)ach('spaghetti')}}}
    for(let j=ebullets.length-1;j>=0;j--){const b=ebullets[j],dx=h.x-b.x,dy=h.y-b.y,dd=dx*dx+dy*dy;if(dd<320*320){const d=Math.sqrt(dd)||1,g=900*(1-d/320)*f*dt;b.vx+=dx/d*g;b.vy+=dy/d*g;if(d<22){ebullets.splice(j,1);burst(h.x,h.y,PU,3,150,0.3)}}}
    for(const B of bossList())if(B.enter<=0&&!B.dying&&d2(B.x,B.y,h.x,h.y)<110*110)hurtBoss(B,10*dt*f);
    if(Math.random()<dt*60){const a=rand(0,TAU),R=rand(70,150);spark(h.x+Math.cos(a)*R,h.y+Math.sin(a)*R,Math.cos(a+2.0)*200,Math.sin(a+2.0)*200,0.7,Math.random()<0.6?PU:MG)}
    if(h.life<=0){holes.splice(i,1);burst(h.x,h.y,PU,80,600,0.9);burst(h.x,h.y,WH,30,400,0.6);drop(h.x,h.y,-18,80);sfx.black_hole_end()}
  }
}
function drawHoles(){
  for(const h of holes){const f=Math.min(1,h.t/0.4)*Math.min(1,Math.max(0,h.life)/0.6);
    ctx.save();ctx.translate(h.x,h.y);ctx.globalAlpha=f;
    ctx.strokeStyle=COL[WH];ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(0,0,23,0,TAU);ctx.stroke();
    ctx.strokeStyle=COL[PU];ctx.lineWidth=3;for(let k=0;k<3;k++){const a=h.t*(2.6+k*0.7)+k*2.1;ctx.beginPath();ctx.arc(0,0,30+k*9,a,a+1.9);ctx.stroke()}
    ctx.strokeStyle=COL[MG];ctx.lineWidth=1.2;ctx.globalAlpha=f*0.5;ctx.beginPath();ctx.arc(0,0,58+4*Math.sin(h.t*5),0,TAU);ctx.stroke();
    ctx.restore()}
  ctx.globalAlpha=1;
}
function updatePlayer(dt,inp){
  if(!P.alive)return;
  const sp=430*ENGINE_MUL[tier('engine')],k=1-Math.exp(-dt*14);
  P.vx=lerp(P.vx,inp.mx*sp,k);P.vy=lerp(P.vy,inp.my*sp,k);
  wavePush(P,110,dt);
  P.x=clamp(P.x+P.vx*dt,P.r,W-P.r);P.y=clamp(P.y+P.vy*dt,P.r,H-P.r);
  const s=Math.hypot(P.vx,P.vy);
  if(s>40){P.a+=angDiff(P.a,Math.atan2(P.vy,P.vx))*Math.min(1,dt*14);
    const bx=P.x-Math.cos(P.a)*12,by=P.y-Math.sin(P.a)*12;
    if(Math.random()<0.7)drop(bx,by,s/430*1.5,22);
    const et=tier('engine');for(let i=0;i<2+et;i++){const a=P.a+Math.PI+rand(-0.35,0.35)*(1-et*0.12),v=rand(160,320)*(1+et*0.18);spark(bx,by,Math.cos(a)*v,Math.sin(a)*v,rand(0.2,0.38)*(1+et*0.2),Math.random()<0.5?YE:OR)}}
  if(P.inv>0)P.inv-=dt;
  if(P.weaponT>0){P.weaponT-=dt;if(P.weaponT<=0){P.weapon=null;beam=null}}
  if(P.bounceT>0)P.bounceT-=dt; if(P.pierceT>0)P.pierceT-=dt; if(P.novaT>0)P.novaT-=dt;
  P.fireT-=dt; if(P.weapon==='beam')updateBeam(dt,inp); else {beam=null; if(inp.fire&&P.fireT<=0)fire();}
}
// by: what landed the hit (an enemy, a guardian or 'storm'); unattributed fire is credited to the guardian on the field
function killPlayer(by){
  if(!P.alive||P.inv>0||mode==='bossdead')return;
  if(P.shieldT>0){breakShield();return}
  killer=by||guards[0]||'shot';
  P.alive=false; lives--; SEC.deaths++; for(const B of bossList())B.deaths++; P.novaT=0; P.dashT=0; missiles.length=0; P.weapon=null; P.weaponT=0; P.size=0; P.bounceT=0; P.pierceT=0; beam=null;
  burst(P.x,P.y,WH,220,900,1.6); burst(P.x,P.y,YE,160,700,1.4); burst(P.x,P.y,CY,120,600,1.2);
  addRing(P.x,P.y,WH,500,0.8,5); addRing(P.x,P.y,YE,320,0.6,4);
  drop(P.x,P.y,46,140); splashRing(P.x,P.y,260,12,18,0.2); light(P.x,P.y,WH,600,1,0.9); shake=24; slowT=1.1; flash=0.5; sfx.player_death();
  mult=Math.max(1,Math.floor(mult/2));
  for(const e of enemies)killEnemy(e,false,true);
  ebullets.length=0; srings.length=0; bossPause=3.6;
  for(const B of bossList())if(B.kind==='prism'){B.st='idle';B.lt=3}
  if(lives<=0){gameOverT=1.5} else P.respawnT=2.0;
}
function breakShield(){
  P.shieldT=Math.max(0,P.shieldT-1); P.inv=1.2; if(hasPower('shield'))P.aegisT=pval('shield','recharge');
  burst(P.x,P.y,BL,90,620,0.9); burst(P.x,P.y,WH,40,480,0.6); addRing(P.x,P.y,BL,140,0.5,4);
  drop(P.x,P.y,18,70); shake=Math.max(shake,10); flash=Math.max(flash,0.2);
  sfx.shield_break();
}
function respawn(){
  P.alive=true; P.vx=P.vy=0;
  if(boss){P.x=boss.x<W/2?W*0.78:W*0.22;P.y=H/2}else{P.x=W/2;P.y=H/2}
  P.inv=2.6; addRing(P.x,P.y,CY,160,0.6); drop(P.x,P.y,-22,70); sfx.respawn();
}
function useBomb(){
  bombReq=false; if(bombs<=0||!P.alive||mode==='bossdead')return;
  bombs--; SEC.bombs++; const cnt=enemies.length; if(!RUSH.on&&enemies.filter(e=>!e.dead&&e.spawn<=0).length>=25)ach('carpet');
  for(const e of enemies)killEnemy(e,false,cnt>40);
  for(const b of ebullets)burst(b.x,b.y,b.c,3,200,0.4);
  ebullets.length=0; srings.length=0;
  for(const B of bossList())if(B.enter<=0&&!B.dying)hurtBoss(B,B.maxHp*0.05);
  addRing(P.x,P.y,WH,1500,1.0,8); addRing(P.x,P.y,OR,1100,0.8,5); addRing(P.x,P.y,YE,700,0.6,4);
  burst(P.x,P.y,WH,180,1200,1.2); drop(P.x,P.y,50,150); splashRing(P.x,P.y,320,10,16,0.18); light(P.x,P.y,WH,800,0.9,0.7);
  shake=Math.max(shake,16); flash=0.55; P.inv=Math.max(P.inv,0.6); sfx.bomb();
}
