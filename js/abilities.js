// Vector Rift · Guardian powers: abilities drafted from the cards a guardian drops.
// Taking a power's card unlocks it (tier 1); later cards raise its tier. Numbers live in POWERS.
'use strict';

const POWERS={
  shield:{id:'aegis',   recharge:[12,9,6.5,6.5], layers:[1,1,1,2]},
  missiles:{id:'missiles',count:[2,3,3,4], every:[3.2,3.2,2.4,2.4], dmg:[4,4,5,6], speed:720},
  dash:{id:'dash',      cooldown:[2.2,1.7,1.3,1.0], time:[0.16,0.16,0.2,0.2], speed:1500},   // final tier: dash through small enemies
  rear:{id:'rear',      every:[0.42,0.36,0.3,0.24], shots:[1,2,2,3], dmg:[1.6,1.6,2.2,2.6], range:650},
};
const hasPower=k=>tier(POWERS[k].id)>0;
const ptier=k=>Math.max(0,tier(POWERS[k].id)-1);
const pval=(k,f)=>POWERS[k][f][ptier(k)];
function powersReset(){missiles.length=0;dashGhosts.length=0;P.dashT=0;P.dashCd=0;P.aegisT=0;P.missileT=1.5;P.rearT=0}

// ---------------------------------------------------------------- abilities in play
const missiles=[], dashGhosts=[];
let dashReq=false;
const fighting=()=>mode==='play'||mode==='boss'||mode==='warn'||mode==='intro';
function nearestTarget(x,y,range,filter){
  let best=null,bd=range*range;
  for(const e of enemies){if(e.dead||e.spawn>0)continue;if(filter&&!filter(e.x,e.y))continue;const dd=(e.x-x)**2+(e.y-y)**2;if(dd<bd){bd=dd;best=e}}
  for(const B of bossList())if(B.enter<=0&&!B.dying&&(!filter||filter(B.x,B.y))){const dd=(B.x-x)**2+(B.y-y)**2;if(dd<bd*1.3){bd=dd/1.3;best=B}}
  return best;
}
function updateAbilities(dt,inp){
  // Aegis: rebuild the shield after a delay
  if(hasPower('shield')&&P.alive){
    const layers=pval('shield','layers');
    if(P.shieldT<layers){P.aegisT-=dt;if(P.aegisT<=0){P.shieldT=Math.min(layers,P.shieldT+1);P.aegisT=pval('shield','recharge');addRing(P.x,P.y,BL,60,0.35,2);sfx.shield_up()}}
    else P.aegisT=pval('shield','recharge');
  }
  // Dash
  if(P.dashCd>0)P.dashCd-=dt;
  if(dashReq){dashReq=false;
    if(hasPower('dash')&&P.alive&&P.dashCd<=0&&fighting()){
      let dx=inp.mx,dy=inp.my;if(Math.hypot(dx,dy)<0.2){dx=Math.cos(P.a);dy=Math.sin(P.a)}
      const l=Math.hypot(dx,dy)||1,sp=POWERS.dash.speed;
      P.dashT=pval('dash','time');P.dashVx=dx/l*sp;P.dashVy=dy/l*sp;P.dashCd=pval('dash','cooldown');
      P.inv=Math.max(P.inv,P.dashT+0.08);
      burst(P.x,P.y,MG,22,360,0.4,Math.atan2(-dy,-dx),1.2);drop(P.x,P.y,8,40);
      playKey('dash',()=>{nz(0.22,0.18,900,4500,'bandpass',1.5);osc('sine',300,900,0.16,0.06)});
    }
  }
  if(P.dashT>0&&P.alive){
    P.dashT-=dt;
    P.x=clamp(P.x+P.dashVx*dt,P.r,W-P.r);P.y=clamp(P.y+P.dashVy*dt,P.r,H-P.r);
    dashGhosts.push({x:P.x,y:P.y,a:Math.atan2(P.dashVy,P.dashVx),life:0.28});
    if(ptier('dash')>=3)for(const e of enemies){if(e.dead||e.spawn>0)continue;if(d2(e.x,e.y,P.x,P.y)<(e.r+P.r+8)**2){if(ET[e.type].heavy)hitEnemy(e,{x:e.x,y:e.y,vx:P.dashVx,vy:P.dashVy},6);else killEnemy(e,true)}}
  }
  for(let i=dashGhosts.length-1;i>=0;i--){dashGhosts[i].life-=dt;if(dashGhosts[i].life<=0)dashGhosts.splice(i,1)}
  // Hive missiles
  if(hasPower('missiles')&&P.alive&&fighting()){
    P.missileT-=dt;
    if(P.missileT<=0){
      const t0=nearestTarget(P.x,P.y,900);
      if(t0){
        P.missileT=pval('missiles','every');
        const n=pval('missiles','count'),dmg=pval('missiles','dmg')*dmgMul(tier('damage'));
        for(let i=0;i<n;i++){const side=(i%2?1:-1),a=P.a+side*(Math.PI/2+0.3*Math.floor(i/2));
          missiles.push({x:P.x,y:P.y,vx:Math.cos(a)*260,vy:Math.sin(a)*260,life:3,dmg,target:null,t:0,trail:[]})}
        playKey('missile_launch',()=>{nz(0.3,0.12,2500,600,'bandpass',1);osc('sawtooth',180,420,0.25,0.04)});
      }else P.missileT=0.4;
    }
  }
  for(let i=missiles.length-1;i>=0;i--){
    const m=missiles[i];m.t+=dt;m.life-=dt;
    if(!m.target||m.target.dead||(m.target.tiers&&(m.target.dying||m.target.gone)))m.target=nearestTarget(m.x,m.y,1100);
    const sp=Math.min(POWERS.missiles.speed,260+m.t*900);
    if(m.target){const dx=m.target.x-m.x,dy=m.target.y-m.y,d=Math.hypot(dx,dy)||1,k=1-Math.exp(-dt*(m.t<0.2?2:7));m.vx+=(dx/d*sp-m.vx)*k;m.vy+=(dy/d*sp-m.vy)*k}
    m.x+=m.vx*dt;m.y+=m.vy*dt;
    m.trail.push(m.x,m.y);if(m.trail.length>16)m.trail.splice(0,2);
    if(Math.random()<0.6)spark(m.x,m.y,-m.vx*0.15+rand(-40,40),-m.vy*0.15+rand(-40,40),0.25,Math.random()<0.5?OR:YE);
    let hit=false;
    for(const B of bossList())if(!hit&&B.enter<=0&&!B.dying){curDmg=m.dmg;hit=hitBoss(B,m);curDmg=1}
    if(!hit)for(const e of enemies){if(e.dead||e.spawn>0)continue;if(d2(m.x,m.y,e.x,e.y)<(e.r+6+(e.sh>0?10:0))**2){
      if(!(ET[e.type].deflect&&ET[e.type].deflect(e,m)))dmgEnemy(e,m.dmg,m);
      hit=true;break}}
    if(hit){
      // small blast that also clips nearby enemies
      for(const e of enemies){if(e.dead||e.spawn>0)continue;if(d2(m.x,m.y,e.x,e.y)<55*55)hitEnemy(e,m,m.dmg*0.4)}
      burst(m.x,m.y,GR,26,380,0.5);burst(m.x,m.y,WH,8,260,0.3);addRing(m.x,m.y,GR,55,0.3,2);drop(m.x,m.y,6,36);
      if(can('missile_hit',0.06))playKey('missile_hit',()=>{nz(0.25,0.16,2600,200);osc('sine',160,50,0.2,0.12)});
    }
    if(hit||m.life<=0||m.x<-50||m.x>W+50||m.y<-50||m.y>H+50)missiles.splice(i,1);
  }
  // Prism rear gun: fires at enemies behind the direction you're aiming
  if(hasPower('rear')&&P.alive&&fighting()){
    P.rearT-=dt;
    if(P.rearT<=0){
      const ax=lastAim.x,ay=lastAim.y,t=nearestTarget(P.x,P.y,POWERS.rear.range,(x,y)=>(x-P.x)*ax+(y-P.y)*ay<0);
      if(t){
        P.rearT=pval('rear','every')*fireMul(tier('firerate'));
        const n=pval('rear','shots'),a=Math.atan2(t.y-P.y,t.x-P.x),dmg=pval('rear','dmg')*dmgMul(tier('damage'));
        for(let s=0;s<n;s++){const o=(s-(n-1)/2)*0.1;bullets.push({x:P.x-ax*10,y:P.y-ay*10,vx:Math.cos(a+o)*1050,vy:Math.sin(a+o)*1050,life:0.9,pierce:0,bounce:0,r:3.5,dmg,kind:'rear',last:null,bcd:0})}
        if(can('rear_shot',0.08))playKey('rear_shot',()=>osc('square',900,600,0.04,0.012));
      }else P.rearT=0.15;
    }
  }
}
// ---------------------------------------------------------------- drawing
function drawAbilities(){
  // dash afterimages
  for(const g of dashGhosts){ctx.save();ctx.translate(g.x,g.y);ctx.rotate(g.a);ctx.globalAlpha=g.life/0.28*0.45;ctx.strokeStyle=COL[MG];ctx.lineWidth=2;shipPath();ctx.stroke();ctx.restore()}
  ctx.globalAlpha=1;
  // missiles: exhaust trail and a small arrow body
  for(const m of missiles){
    ctx.strokeStyle=COL[OR];ctx.lineWidth=2;ctx.globalAlpha=0.5;ctx.beginPath();for(let i=0;i<m.trail.length;i+=2)i?ctx.lineTo(m.trail[i],m.trail[i+1]):ctx.moveTo(m.trail[i],m.trail[i+1]);ctx.stroke();ctx.globalAlpha=1;
    ctx.save();ctx.translate(m.x,m.y);ctx.rotate(Math.atan2(m.vy,m.vx));ctx.strokeStyle=COL[GR];ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-5,-4);ctx.lineTo(-3,0);ctx.lineTo(-5,4);ctx.closePath();sk(0.4);ctx.restore();
  }
}
// tells on the ship itself (drawn in ship space by drawPlayer)
function drawPowerTells(){
  if(hasPower('rear')){ctx.strokeStyle=COL[OR];ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(-16,0);ctx.moveTo(-13,-3);ctx.lineTo(-13,3);ctx.stroke()}
  if(hasPower('missiles')){ctx.strokeStyle=COL[GR];ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(-2,-9);ctx.lineTo(3,-9);ctx.moveTo(-2,9);ctx.lineTo(3,9);ctx.stroke()}
}
// shield layers and the Aegis recharge arc (world space, around the ship)
function drawAegis(){
  if(!P.alive)return;
  if(P.shieldT>=2){ctx.strokeStyle=COL[BL];ctx.lineWidth=1.6;ctx.globalAlpha=0.7;ctx.save();ctx.translate(P.x,P.y);ctx.rotate(-uiTime*1.5);poly(0,0,34,6,0);ctx.restore();ctx.globalAlpha=1}
  if(hasPower('shield')&&P.shieldT<pval('shield','layers')){
    const f=1-P.aegisT/pval('shield','recharge'),R=P.shieldT>=1?34:28;
    ctx.strokeStyle=COL[BL];ctx.globalAlpha=0.35;ctx.lineWidth=2;ctx.beginPath();ctx.arc(P.x,P.y,R,-Math.PI/2,-Math.PI/2+TAU*clamp(f,0,1));ctx.stroke();ctx.globalAlpha=1;
  }
}
// status lines in the HUD
function powerHudItems(items){
  if(hasPower('shield')&&P.shieldT<pval('shield','layers'))items.push(['AEGIS',BL,1-P.aegisT/pval('shield','recharge')]);
  if(hasPower('dash')&&P.dashCd>0)items.push(['DASH',MG,1-P.dashCd/pval('dash','cooldown')]);
}
