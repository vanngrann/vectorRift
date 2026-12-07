// Vector Rift · Ally: a wingman ship sold by the merchant. It flies beside you, picks its own
// targets, and soaks hits. Each tier makes it tougher, harder-hitting and visibly bigger.
'use strict';

const ALLY={
  orbit:58,             // distance from your ship
  spin:1.4,             // how fast it circles you (radians per second)
  range:600,            // how far away it will pick a target
  bulletSpeed:980,
  rebuild:[0,12,11,10,9,8],   // seconds to rebuild after it's destroyed, by tier
  hitGrace:0.7,         // seconds of invulnerability after taking a hit
  // per tier: hit points, seconds between shots, damage per shot, shots per volley, hull size
  tiers:[null,
    {hp:2,rate:0.34,dmg:1.6,shots:1,size:1.00},
    {hp:3,rate:0.30,dmg:2.0,shots:1,size:1.12},
    {hp:4,rate:0.27,dmg:2.4,shots:2,size:1.24},
    {hp:6,rate:0.24,dmg:2.8,shots:2,size:1.36},
    {hp:8,rate:0.20,dmg:3.2,shots:3,size:1.5}],
};
// rebuilt whenever its tier changes or it's destroyed. allyB is a second wingman that only flies
// once the hidden Wing Pair reward is earned; the functions below act on whichever `ally` points at.
const allyA={on:false,x:0,y:0,a:0,aim:0,cd:0,flash:0,hp:0,maxHp:0,dead:false,rebuildT:0,grace:0,t:0,builtTier:0};
const allyB=Object.assign({},allyA); let ally=allyA;
function allyTier(){return ALLY.tiers[tier('ally')]||null}
function allyReset(){for(const a of [allyA,allyB]){a.on=false;a.builtTier=0;a.dead=false;a.rebuildT=0}}
function allySpawn(fresh){
  const T=allyTier(); if(!T)return;
  Object.assign(ally,{on:true,dead:false,hp:T.hp,maxHp:T.hp,grace:1,builtTier:tier('ally')});
  if(fresh){ally.x=P.x;ally.y=P.y}
  burst(ally.x,ally.y,CY,30,320,0.5);addRing(ally.x,ally.y,CY,60,0.35,2);
}
function allyTarget(){
  let best=null,bd=ALLY.range*ALLY.range;
  for(const e of enemies){if(e.dead||e.spawn>0)continue;const dd=(e.x-ally.x)**2+(e.y-ally.y)**2;if(dd<bd){bd=dd;best=e}}
  for(const B of bossList())if(B.enter<=0&&!B.dying){const dd=(B.x-ally.x)**2+(B.y-ally.y)**2;if(dd<bd*1.2){bd=dd/1.2;best=B}}
  return best;
}
function allyHit(){
  if(ally.grace>0||ally.dead)return;
  ally.hp--;ally.grace=ALLY.hitGrace;ally.flash=0.12;
  burst(ally.x,ally.y,CY,14,300,0.4);shake=Math.max(shake,3);
  playKey('ally_hit',()=>{osc('square',520,260,0.08,0.04);nz(0.12,0.08,3000,800)});
  if(ally.hp<=0){
    ally.dead=true;ally.rebuildT=ALLY.rebuild[tier('ally')]||10;
    burst(ally.x,ally.y,CY,70,520,0.9);burst(ally.x,ally.y,WH,24,380,0.6);addRing(ally.x,ally.y,CY,120,0.45,3);drop(ally.x,ally.y,14,50);
    playKey('ally_down',()=>{nz(0.5,0.25,3000,200);osc('sawtooth',300,60,0.4,0.08)});
  }
}
function updateAlly(dt){
  if(!allyA.on)allyB.on=false;          // a fresh sector repairs both
  updateAllyOne(dt);
  if(perk('wingpair')){ally=allyB;updateAllyOne(dt);ally=allyA}else allyB.on=false;
}
function drawAlly(){drawAllyOne();if(allyB.on){ally=allyB;drawAllyOne();ally=allyA}}
function updateAllyOne(dt){
  const T=allyTier();
  if(!T){ally.on=false;return}
  if(!ally.on||ally.builtTier!==tier('ally'))allySpawn(!ally.on);
  ally.t+=dt;
  if(!P.alive)return;
  if(ally.dead){
    ally.rebuildT-=dt;
    if(ally.rebuildT<=0){ally.x=P.x;ally.y=P.y;allySpawn(false)}
    return;
  }
  // fly a slow orbit just off your wing
  const ang=allyA.t*ALLY.spin+(ally===allyB?Math.PI:0),tx=P.x+Math.cos(ang)*ALLY.orbit,ty=P.y+Math.sin(ang)*ALLY.orbit;
  const k=1-Math.exp(-dt*9);ally.x+=(tx-ally.x)*k;ally.y+=(ty-ally.y)*k;
  if(ally.flash>0)ally.flash-=dt; if(ally.grace>0)ally.grace-=dt;
  const fight=mode==='play'||mode==='boss'||mode==='warn'||mode==='intro';
  const t=fight?allyTarget():null;
  if(t)ally.aim+=angDiff(ally.aim,Math.atan2(t.y-ally.y,t.x-ally.x))*Math.min(1,dt*14);
  else ally.aim+=angDiff(ally.aim,ang+Math.PI/2)*Math.min(1,dt*4);
  ally.cd-=dt;
  if(t&&ally.cd<=0){
    ally.cd=T.rate*fireMul(tier('firerate'));
    // lead moving targets so its shots land
    const tl=Math.hypot(t.x-ally.x,t.y-ally.y)/ALLY.bulletSpeed,lx=t.x+(t.vx||0)*tl,ly=t.y+(t.vy||0)*tl;
    const a=Math.atan2(ly-ally.y,lx-ally.x),dmg=T.dmg*dmgMul(tier('damage'));
    for(let s=0;s<T.shots;s++){const o=(s-(T.shots-1)/2)*0.09;
      bullets.push({x:ally.x+Math.cos(a)*10,y:ally.y+Math.sin(a)*10,vx:Math.cos(a+o)*ALLY.bulletSpeed,vy:Math.sin(a+o)*ALLY.bulletSpeed,life:0.8,pierce:0,bounce:0,r:3+T.size,dmg,kind:'ally',last:null,bcd:0})}
    ally.flash=0.06;
    if(can('ally_shot',0.09))playKey('ally_shot',()=>osc('triangle',1760,1100,0.04,0.012));
  }
  // it takes hits from enemy fire, enemy bodies and guardians; small enemies that ram it die
  if(ally.grace<=0&&fight){
    const r=9*T.size;
    for(let i=ebullets.length-1;i>=0;i--){const b=ebullets[i];if(d2(b.x,b.y,ally.x,ally.y)<(b.r+r)**2){ebullets.splice(i,1);allyHit();return}}
    for(const e of enemies){if(e.dead||e.spawn>0)continue;if(d2(e.x,e.y,ally.x,ally.y)<(e.r*0.8+r)**2){
      if(!ET[e.type].heavy&&e.hp<=2*T.dmg)killEnemy(e,true);allyHit();return}}
    for(const B of bossList())if(B.enter<=0&&!B.dying&&BOSSES[B.kind].touch(B,ally.x,ally.y,r)){allyHit();return}
  }
}
function drawAllyOne(){
  const T=allyTier(); if(!T||!ally.on||!P.alive)return;
  if(ally.dead){
    // rebuild progress: a ring around your ship that fills as the ally comes back
    const f=1-ally.rebuildT/(ALLY.rebuild[tier('ally')]||10);
    ctx.strokeStyle=COL[CY];ctx.globalAlpha=0.35;ctx.lineWidth=2;ctx.beginPath();ctx.arc(P.x,P.y,ally===allyB?41:34,-Math.PI/2,-Math.PI/2+TAU*clamp(f,0,1));ctx.stroke();ctx.globalAlpha=1;
    return;
  }
  if(ally.grace>0&&ally.hp<ally.maxHp&&Math.sin(uiTime*40)<0)return;
  const s=T.size,lv=tier('ally');
  ctx.save();ctx.translate(ally.x,ally.y);ctx.rotate(ally.aim);ctx.scale(s,s);
  const col=ally.flash>0?COL[WH]:COL[CY];
  // hull grows armour with each tier: base dart, side pods at 2, a second hull line at 3, wing blades at 4, crown fins at 5
  ctx.strokeStyle=col;ctx.lineWidth=1.8/s;
  ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(-6,-7);ctx.lineTo(-2,0);ctx.lineTo(-6,7);ctx.closePath();sk(0.3);
  if(lv>=2){ctx.beginPath();ctx.moveTo(2,-5);ctx.lineTo(-4,-10);ctx.lineTo(-8,-8);ctx.moveTo(2,5);ctx.lineTo(-4,10);ctx.lineTo(-8,8);ctx.stroke()}
  if(lv>=3){ctx.lineWidth=1.1/s;ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-3,-3.5);ctx.lineTo(-3,3.5);ctx.closePath();ctx.stroke()}
  if(lv>=4){ctx.strokeStyle=COL[MT];ctx.lineWidth=1.4/s;ctx.beginPath();ctx.moveTo(-2,-7);ctx.lineTo(-11,-13);ctx.moveTo(-2,7);ctx.lineTo(-11,13);ctx.stroke()}
  if(lv>=5){ctx.strokeStyle=COL[YE];ctx.lineWidth=1.2/s;ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(15,-3);ctx.moveTo(11,0);ctx.lineTo(15,3);ctx.stroke()}
  ctx.strokeStyle=COL[WH];ctx.lineWidth=1.2/s;ctx.beginPath();ctx.arc(0,0,2,0,TAU);ctx.stroke();
  if(ally.flash>0){ctx.strokeStyle=COL[CY];ctx.globalAlpha=0.8;ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(18,0);ctx.stroke();ctx.globalAlpha=1}
  ctx.strokeStyle=COL[OR];ctx.globalAlpha=0.6+0.3*Math.sin(uiTime*50);ctx.lineWidth=1.4/s;ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(-9-lv,0);ctx.stroke();ctx.globalAlpha=1;
  ctx.restore();
  // durability: one segment per hit point, lit for what's left
  const R=15*s,n=ally.maxHp,gap=0.18,seg=TAU/n;
  ctx.lineWidth=2;
  for(let i=0;i<n;i++){ctx.strokeStyle=i<ally.hp?COL[CY]:COL[RD];ctx.globalAlpha=i<ally.hp?0.55:0.25;ctx.beginPath();ctx.arc(ally.x,ally.y,R,-Math.PI/2+i*seg+gap/2,-Math.PI/2+(i+1)*seg-gap/2);ctx.stroke()}
  ctx.globalAlpha=1;
}
