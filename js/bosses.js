// Vector Rift · The five guardians
'use strict';

// ================= bosses
let curDmg=1;
function bossBase(o){return Object.assign({x:W/2,y:-220,sx:W/2,sy:-220,tx:W/2,ty:H*0.33,enter:2.6,enterMax:2.6,t:0,flash:0,vx:0,vy:0},o)}
function enterStep(b,dt){
  if(b.enter<=0)return false; b.enter-=dt; const k=clamp(1-b.enter/b.enterMax,0,1),e=1-Math.pow(1-k,3);
  b.x=lerp(b.sx,b.tx,e); b.y=lerp(b.sy,b.ty,e);
  if(b.enter<=0){drop(b.x,b.y,50,150);splashRing(b.x,b.y,280,14,18,0.15);light(b.x,b.y,WH,700,0.9,0.9);shake=Math.max(shake,16);sfx.boss_arrive();addRing(b.x,b.y,WH,420,0.6,5)}
  return true;
}
function keepRange(b,dt,spd,minD,maxD){
  const dx=P.x-b.x,dy=P.y-b.y,d=Math.hypot(dx,dy)||1; let w=d>maxD?1:d<minD?-1:0; if(!P.alive)w=0;
  b.vx=lerp(b.vx,dx/d*spd*w,dt*1.5); b.vy=lerp(b.vy,dy/d*spd*w,dt*1.5);
  b.x=clamp(b.x+b.vx*dt,150,W-150); b.y=clamp(b.y+b.vy*dt,150,H-150);
}
function damageBoss(n,x,y){
  if(!boss||boss.enter>0||boss.dying||boss.guard>0)return; boss.hp-=n; boss.flash=0.05;
  if(x!=null){burst(x,y,WH,3,260,0.3);drop(x,y,1.6,20)} sfx.boss_hit();
  if(boss.hp<=0){boss.hp=0;bossDie();return}
  const floor=boss.floors[boss.tier];
  if(boss.tier<boss.tiers-1&&boss.hp<=floor){boss.hp=floor;bossTierBreak()}
}
// Guardians have one health bar per sector number: the first has one, the fifth has five.
// Emptying a bar never spills into the next. The guardian then transforms: it is staggered,
// gathers itself while its body slowly reshapes into the next form, and lets go with a shockwave.
// Each form adds an attack to the old ones and is TIER_RAGE faster. Tier 0 is always the plain form.
const TIER_RAGE=0.06, HIVE_WIND=0.5;
// The hydra (third guardian, third form). neck: segments per neck · reach: how far heads stand off the wall
// laneY / laneX: gap between beams on the side walls / top and bottom · sway: how far the beams drift, as a
// share of that gap · drift: how fast · then the seconds spent charging, firing, spitting and moving
//   grace: seconds after the beams start before the ground outside them turns lethal
const HYDRA={neck:9,reach:230,laneY:250,laneX:330,sway:0.42,drift:1.05,charge:1.3,beam:4.4,spit:3,shift:1.7,grace:0.3};
// The twin serpents (third guardian, second form). flank: how far beyond you the second one aims · apart: how close they may come
const TWIN={flank:260,apart:300};
// Guardian health in the campaign. The first guardian's single bar is `first`. Each later guardian's
// bars are perBoss times tougher, each further bar of the same guardian is perBar times tougher than
// the one before it, and every completed loop of the five sectors adds perLoop on top.
// LOOP_RAGE: guardians also move and attack this much faster per completed loop (capped at LOOP_RAGE_MAX).
const BOSS_HP={first:300,perBoss:1.4,perBar:1.2,perLoop:0.7};
const LOOP_RAGE=0.08, LOOP_RAGE_MAX=0.4;
const bossPace=b=>1+TIER_RAGE*b.tier+Math.min(LOOP_RAGE_MAX,LOOP_RAGE*loop);
// the transformation, in real seconds: stagger, then the slow morph, release, and a beat to settle
const XF={morph0:0.7,release:3.3,end:4.0};
const bossBar=b=>b.xf?0:clamp((b.hp-b.floors[b.tier])/(b.barMax||b.bars[b.tier]),0,1);
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
// how far feature k (the thing form k adds) has grown in, 0..1. b.form is the tier as a float mid-morph.
const grow=(b,k)=>smooth((b.form||0)-(k-1));
// 0..1: how much the camera and letterbox commit to the transformation
const bossXfFocus=b=>b.xf?smooth(b.xf.t/0.6)*smooth((XF.end-b.xf.t)/0.6):0;
function bossTierBreak(){
  const b=boss; b.xf={t:0,from:b.tier,rel:false,hum:false}; b.guard=XF.end+0.3; ebullets.length=0; srings.length=0;
  for(const e of enemies)if(!ET[e.type].heavy)killEnemy(e,false,true);
  burst(b.x,b.y,WH,90,760,1); burst(b.x,b.y,RD,70,560,0.9); addRing(b.x,b.y,WH,300,0.5,3);
  gridImpulse(b.x,b.y,900,500); shake=Math.max(shake,14); flash=Math.max(flash,0.35); sfx.boss_part_destroyed();
}
function bossXfStep(b,rdt){
  const x=b.xf; x.t+=rdt; const t=x.t,p=clamp((t-XF.morph0)/(XF.release-XF.morph0),0,1);
  bossPause=Math.max(bossPause,0.6); slowT=Math.max(slowT,0.1); if(P.alive)P.inv=Math.max(P.inv,0.4); ebullets.length=0;
  if(t<XF.morph0){b.flash=Math.sin(t*70)>0?0.05:0;return}                    // staggered: flickering, inert
  if(!x.rel){
    // gathering: the body eases toward its next shape while everything nearby is drawn in
    if(!x.hum){x.hum=true;const d=XF.release-XF.morph0;playKey('boss_transform',()=>{osc('sawtooth',48,150,d,0.07);osc('sine',96,420,d,0.05);osc('triangle',180,960,d,0.02,null,d*0.35)})}
    b.form=x.from+smooth(p);
    gridPull(b.x,b.y,500+900*p,620,rdt); shake=Math.max(shake,1.5+7*p*p);
    const n=Math.random()<rdt*(40+140*p)?2:0;
    for(let i=0;i<n;i++){const a=rand(0,TAU),R=rand(240,420),s=260+420*p;spark(b.x+Math.cos(a)*R,b.y+Math.sin(a)*R,-Math.cos(a)*s+Math.cos(a+1.57)*90,-Math.sin(a)*s+Math.sin(a+1.57)*90,R/s*0.9,Math.random()<0.5?WH:RD)}
    b.flash=Math.sin(t*(18+60*p))>1-0.9*p*p?0.05:0;
    if(t>=XF.release){
      x.rel=true; b.tier++; b.form=b.tier; b.flash=0.25;
      burst(b.x,b.y,WH,150,900,1.1); burst(b.x,b.y,RD,110,620,1); addRing(b.x,b.y,WH,700,0.8,6); addRing(b.x,b.y,RD,460,0.65,4); addRing(b.x,b.y,WH,240,0.45,3);
      gridImpulse(b.x,b.y,1600,700); splashRing(b.x,b.y,300,12,16,0.22); shake=Math.max(shake,22); flash=Math.max(flash,0.6); slowT=Math.max(slowT,0.5); sfx.boss_arrive();
      if(P.alive){const dx=P.x-b.x,dy=P.y-b.y,d=Math.hypot(dx,dy)||1;if(d<420){const f=(1-d/420)*520;P.vx+=dx/d*f;P.vy+=dy/d*f}}   // the shockwave shoves you clear
      const def=BOSSES[b.kind]; if(def.tierUp)def.tierUp(b);
    }
    return;
  }
  if(t>=XF.end){b.xf=null;b.guard=0.3;bossPause=Math.max(bossPause,0.9)}
}
// drawn over a transforming guardian: rings closing in while it gathers, then nothing; its body swells and trembles
function bossXfDraw(b){
  const x=b.xf; if(x.rel||x.t<XF.morph0)return; const p=clamp((x.t-XF.morph0)/(XF.release-XF.morph0),0,1);
  ctx.lineWidth=2;
  for(let i=0;i<3;i++){const u=(p*2.6+i/3)%1;ctx.strokeStyle=COL[i===1?RD:WH];ga((0.15+0.6*p)*u);ctx.beginPath();ctx.arc(b.x,b.y,70+330*(1-u)*(1-u),0,TAU);ctx.stroke()}
  ga(1);
}

const BOSSES={
 warden:{
  create(){return bossBase({hp:300,maxHp:300,rot:0,plates:Array.from({length:6},()=>({hp:22,alive:true})),ringT:2,aimT:3,spT:5,spOn:0,spC:0,spawnT:6})},
  pp(b,i){const a=b.rot+i*TAU/6;return[b.x+Math.cos(a)*105,b.y+Math.sin(a)*105]},
  update(b,dt){
   b.rot+=(0.6+(1-b.hp/b.maxHp)*1.3)*dt; if(enterStep(b,dt))return;
   keepRange(b,dt,95,240,340); if(bossPause>0)return; const hpf=b.hp/b.maxHp;
   b.ringT-=dt;if(b.ringT<=0){b.ringT=hpf<0.5?1.9:2.5;const n=14;for(let i=0;i<n;i++)shoot(b.x,b.y,b.t*0.7+i*TAU/n,210,CY,7)}
   if(hpf<0.6){b.aimT-=dt;if(b.aimT<=0){b.aimT=1.5;const a=Math.atan2(P.y-b.y,P.x-b.x);for(let k=-1;k<=1;k++)shoot(b.x,b.y,a+k*0.16,300,PK,6)}}
   if(hpf<0.33){b.spT-=dt;if(b.spT<=0){b.spT=6;b.spOn=2.2}if(b.spOn>0){b.spOn-=dt;b.spC-=dt;if(b.spC<=0){b.spC=0.07;shoot(b.x,b.y,b.t*3.1,240,WH,6);shoot(b.x,b.y,b.t*3.1+Math.PI,240,WH,6)}}}
   b.spawnT-=dt;if(b.spawnT<=0){b.spawnT=7;for(let k=0;k<3;k++)mkEnemy('chaser',b.x+rand(-120,120),b.y+rand(-120,120))}
  },
  bullet(b,bl){
   for(let i=0;i<6;i++){const pl=b.plates[i];if(!pl.alive)continue;const [x,y]=this.pp(b,i);if(d2(bl.x,bl.y,x,y)<34*34){pl.hp-=curDmg;burst(bl.x,bl.y,CY,4,220,0.3);sfx.armor_block();
     if(pl.hp<=0){pl.alive=false;if(!b.plates.some(q=>q.alive)){addRing(b.x,b.y,WH,300,0.6,5);burst(b.x,b.y,WH,60,560,0.8);shake=Math.max(shake,14);flash=Math.max(flash,0.25)}burst(x,y,CY,70,600,1);burst(x,y,WH,20,400,0.6);gridImpulse(x,y,600,220);addRing(x,y,CY,140,0.4);addScore(500,x,y);sfx.boss_part_destroyed();shake=Math.max(shake,8)}return true}}
   // the core is sealed behind a field until every plate is gone
   if(this.sealed(b)){if(d2(bl.x,bl.y,b.x,b.y)<62*62){b.seal=0.12;return clank(bl,CY)}return false}
   if(d2(bl.x,bl.y,b.x,b.y)<52*52)return wound(bl);return false},
  sealed(b){for(const p of b.plates)if(p.alive)return true;return false},
  marks(b){
   if(this.sealed(b)){if(b.seal>0)b.seal-=0.016;ctx.strokeStyle=COL[b.seal>0?WH:CY];ctx.lineWidth=b.seal>0?4:2.2;ga(0.5+0.2*Math.sin(b.t*5));ctx.save();ctx.translate(b.x,b.y);ctx.rotate(-b.rot*0.6);poly(0,0,62,6,0.07);ctx.restore();ga(1);
    for(let i=0;i<6;i++)if(b.plates[i].alive){const q=this.pp(b,i);weakMark(q[0],q[1],38)}}
   else weakMark(b.x,b.y,44);
  },
  touch(b,x,y,r){if(d2(x,y,b.x,b.y)<(48+r)**2)return true;for(let i=0;i<6;i++){if(!b.plates[i].alive)continue;const [px_,py_]=this.pp(b,i);if(d2(x,y,px_,py_)<(28+r)**2)return true}return false},
  draw(b){
   const rage=b.hp<b.maxHp*0.33,fc=b.flash>0?COL[WH]:COL[CY];
   // armor: tower shields with an outward fang, chained to the core
   for(let i=0;i<6;i++){const pl=b.plates[i];if(!pl.alive)continue;const [x,y]=this.pp(b,i),a=b.rot+i*TAU/6;
    ctx.strokeStyle=COL[CY];ctx.lineWidth=1.6;ga(0.4);ctx.beginPath();for(const o of [-0.1,0.1]){ctx.moveTo(b.x+Math.cos(a+o)*70,b.y+Math.sin(a+o)*70);ctx.lineTo(x-Math.cos(a)*12,y-Math.sin(a)*12)}ctx.stroke();ga(1);
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.strokeStyle=pl.hp<8?COL[PK]:COL[CY];ctx.lineWidth=2.6;
    ctx.beginPath();ctx.moveTo(-16,-28);ctx.lineTo(10,-22);ctx.lineTo(18,-8);ctx.lineTo(36,0);ctx.lineTo(18,8);ctx.lineTo(10,22);ctx.lineTo(-16,28);ctx.lineTo(-9,0);ctx.closePath();sk(0.16);
    ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(-5,-15);ctx.lineTo(7,0);ctx.lineTo(-5,15);ctx.moveTo(4,-8);ctx.lineTo(11,0);ctx.lineTo(4,8);ctx.stroke();
    if(pl.hp<8){ctx.strokeStyle=COL[WH];ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-12,-20);ctx.lineTo(-2,-7);ctx.lineTo(-9,3);ctx.lineTo(3,17);ctx.stroke()}
    ctx.restore()}
   // core: a counter-rotating saw ring around a hex keep, teeth turned inward on the eye
   ctx.save();ctx.translate(b.x,b.y);ctx.strokeStyle=fc;
   ctx.save();ctx.rotate(-b.rot*1.5);ctx.lineWidth=2.2;thorns(54,72,12,0);sk(0.14);ctx.restore();
   ctx.save();ctx.rotate(b.rot);ctx.lineWidth=3;poly(0,0,52,6,0.1);ctx.restore();
   ctx.save();ctx.rotate(b.rot*2.4);ctx.strokeStyle=rage?COL[RD]:fc;ctx.lineWidth=2;thorns(44,31,6,0);ctx.stroke();ctx.restore();
   ctx.restore();
   bossEye(b,b.x,b.y,25,12,rage?RD:WH);
  }},
 hive:{
  // (HIVE_WIND seconds of wind-up before a thrown drone leaves its slot)
  create(){return bossBase({hp:420,maxHp:420,rot:0,mt:0,drones:Array.from({length:8},()=>({alive:true,hp:5,re:0,x:0,y:0})),ventT:3,fanT:2.5,ty:H*0.4})},
  update(b,dt){
   b.rot+=(0.9+b.tier*0.5)*dt;
   for(let i=0;i<8;i++){const d=b.drones[i],a=b.rot+i*TAU/8,R=125+Math.sin(b.t*2+i)*10,ox=b.x+Math.cos(a)*R,oy=b.y+Math.sin(a)*R,th=d.th;
    d.x=ox;d.y=oy; if(!th)continue;
    // thrown: a short wind-up in its slot, then out along a curve past where you were and back along the other side
    th.t+=dt; if(th.t<0)continue;
    if(th.t<HIVE_WIND){d.x+=rand(-3,3);d.y+=rand(-3,3);continue}
    const u=(th.t-HIVE_WIND)/th.dur; if(u>=1){d.th=null;burst(ox,oy,YE,8,180,0.3);continue}
    const dx=th.tx-ox,dy=th.ty-oy,L=Math.hypot(dx,dy)||1,k=Math.sin(Math.PI*u),c=Math.sin(TAU*u)*th.curve;
    d.x=ox+dx*k-dy/L*c; d.y=oy+dy*k+dx/L*c; if(Math.random()<0.5)spark(d.x,d.y,rand(-50,50),rand(-50,50),0.3,YE)}
   if(enterStep(b,dt))return;
   b.mt+=dt;const tx=W/2+Math.sin(b.mt*0.33)*470,ty=H/2+Math.sin(b.mt*0.52)*250;b.x=lerp(b.x,tx,1-Math.exp(-dt*1.2));b.y=lerp(b.y,ty,1-Math.exp(-dt*1.2));
   if(bossPause>0)return;
   b.ventT-=dt;if(b.ventT<=0){b.ventT=b.tier?2.6:3.2;for(let k=0;k<2;k++){const a=rand(0,TAU);mkEnemy(pick(['chaser','drifter','evader']),b.x+Math.cos(a)*70,b.y+Math.sin(a)*70,{spawn:0.4})}burst(b.x,b.y,GR,30,400,0.6)}
   b.fanT-=dt;if(b.fanT<=0){b.fanT=b.tier?1.9:2.2;const n=b.tier?7:5,a=Math.atan2(P.y-b.y,P.x-b.x);for(let k=0;k<n;k++)shoot(b.x,b.y,a+(k-(n-1)/2)*0.17,260,GR,7)}
   // second form: three shield drones at a time are thrown at you like boomerangs. While they are
   // away their slots in the ring stand open.
   if(b.tier>=1){b.thT=(b.thT==null?2:b.thT)-dt;if(b.thT<=0&&P.alive){b.thT=3.6;const k0=rint(0,7),dx=P.x-b.x,dy=P.y-b.y;sfx.boss_lunge();
     for(let j=0;j<3;j++){const d=b.drones[(k0+j*3)%8];if(!d.th)d.th={t:-j*0.3,dur:2.3,tx:b.x+dx*1.25+rand(-70,70),ty:b.y+dy*1.25+rand(-70,70),curve:(j%2?1:-1)*120}}}}
  },
  bullet(b,bl){
   // the drones cannot be destroyed: they are its shield, and only shots that slip between them reach the body
   for(const d of b.drones)if(d2(bl.x,bl.y,d.x,d.y)<19*19)return clank(bl,GR);
   if(b.tier>=1)for(let i=0;i<4;i++){const q=this.inner(b,i);if(d2(bl.x,bl.y,q[0],q[1])<21*21)return clank(bl,YE)}
   if(d2(bl.x,bl.y,b.x,b.y)<60*60)return wound(bl,b.tier>=1?1.6:1.15);return false},
  inner(b,i){const a=-b.rot*1.4+i*TAU/4;return[b.x+Math.cos(a)*88,b.y+Math.sin(a)*88,a]},
  marks(b){
   const g=grow(b,1);if(g>0)for(let i=0;i<4;i++){const q=this.inner(b,i);ctx.save();ctx.translate(b.x+(q[0]-b.x)*g,b.y+(q[1]-b.y)*g);ctx.rotate(q[2]);ctx.strokeStyle=COL[YE];ctx.lineWidth=2.6;
    ctx.beginPath();ctx.moveTo(8,-20);ctx.lineTo(14,0);ctx.lineTo(8,20);ctx.lineTo(-4,14);ctx.lineTo(-4,-14);ctx.closePath();sk(0.3);ctx.restore()}
   weakMark(b.x,b.y,30);
  },
  touch(b,x,y,r){if(d2(x,y,b.x,b.y)<(58+r)**2)return true;for(const d of b.drones)if(d2(x,y,d.x,d.y)<((d.th&&d.th.t>HIVE_WIND?20:13)+r)**2)return true;if(b.tier>=1)for(let i=0;i<4;i++){const q=this.inner(b,i);if(d2(x,y,q[0],q[1])<(15+r)**2)return true}return false},
  draw(b){
   const T=b.form||0,g1=grow(b,1),fc=b.flash>0?COL[WH]:COL[GR],charge=clamp(1-b.ventT/(b.tier?2.6:3.2),0,1);
   ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.t*0.3);ctx.strokeStyle=fc;
   // second form: a crown of stingers between the mandibles
   if(g1>0){ctx.lineWidth=2;ctx.strokeStyle=b.flash>0?COL[WH]:COL[YE];thorns(60,60+(32+6*Math.sin(b.t*4))*g1,6,Math.PI/6);sk(0.22);ctx.strokeStyle=fc}
   // six hooked mandibles that flex open as the next brood is about to hatch (longer once enraged)
   ctx.lineWidth=2.6;
   for(let i=0;i<6;i++){ctx.save();ctx.rotate(i*TAU/6);ctx.beginPath();ctx.moveTo(60,-12);ctx.quadraticCurveTo(94+12*T,-30-16*charge-10*T,102+8*charge+24*T,8);ctx.lineTo(86+16*T,-3);ctx.quadraticCurveTo(80+6*T,-14,62,6);ctx.closePath();sk(0.18);ctx.restore()}
   ctx.lineWidth=3;poly(0,0,62,6,0.1);
   ctx.lineWidth=2;const lit=Math.floor(b.t*(3+3*g1))%6;
   for(let i=0;i<6;i++){const a=i*TAU/6+Math.PI/6;poly(Math.cos(a)*30,Math.sin(a)*30,13,6,i===lit||g1>0.5&&i===(lit+3)%6?0.55:0.1)}
   poly(0,0,13,6,0.1);
   ctx.strokeStyle=g1>0.5?COL[RD]:COL[YE];ga(0.6+0.4*Math.sin(b.t*(5+5*g1)));poly(0,0,7+3*g1,6,0.6);ctx.restore();ga(1);
   // drones: wasps that keep their stingers on you
   for(const d of b.drones){const fly=d.th&&d.th.t>HIVE_WIND,wind=d.th&&d.th.t>0&&!fly;ctx.save();ctx.translate(d.x,d.y);
    if(fly){ctx.rotate(b.t*22);ctx.scale(1.5,1.5)}else ctx.rotate(Math.atan2(P.y-d.y,P.x-d.x));ctx.strokeStyle=COL[fly||wind?WH:GR];ctx.lineWidth=2.2;
    ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(-3,-7);ctx.lineTo(-10,0);ctx.lineTo(-3,7);ctx.closePath();sk(0.28);
    ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-1,-6);ctx.lineTo(-13,-16);ctx.lineTo(-6,-5);ctx.moveTo(-1,6);ctx.lineTo(-13,16);ctx.lineTo(-6,5);ctx.stroke();
    if(g1>0){ctx.strokeStyle=COL[YE];ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(16+11*g1,0);ctx.stroke()}
    ctx.restore()}
  }},
 // One serpent, then two, then a three-headed hydra. b itself is the first head; any others are in
 // b.kin, and b.all lists every head. Each head carries its own body in .segs.
 coil:{
  create(){const b=bossBase({hp:480,maxHp:480,sy:-120,ty:H*0.35,a:Math.PI/2,lungeT:6,lunge:0,tele:0,fireT:2.5,aimT:3,segs:[],kin:[],hy:null});b.all=[b];b.y=-120;for(let i=0;i<30;i++)b.segs.push({x:W/2,y:-120-i*26});return b},
  follow(s){let qx=s.x,qy=s.y;for(const g of s.segs){const dx=g.x-qx,dy=g.y-qy,d=Math.hypot(dx,dy)||1;if(d>26){g.x=qx+dx/d*26;g.y=qy+dy/d*26}qx=g.x;qy=g.y}},
  update(b,dt){
   if(enterStep(b,dt)){this.follow(b);return}
   if(b.hy){this.hydra(b,dt);return}
   const T=Math.min(b.tier,1);
   if(T&&!b.xf)this.twinSync(b);
   for(let i=0;i<b.all.length;i++)this.crawl(b,b.all[i],dt,T,i);
   if(bossPause>0)return;
   b.fireT-=dt;if(b.fireT<=0){b.fireT=T?2.4:2.6;for(const s of b.all)s.segs.forEach((g,i)=>{if(i%5!==4)return;const p=s.segs[i-1],a=Math.atan2(g.y-p.y,g.x-p.x)+Math.PI/2;shoot(g.x,g.y,a,170,MG,6);shoot(g.x,g.y,a+Math.PI,170,MG,6)})}
   if(T){b.aimT-=dt;if(b.aimT<=0){b.aimT=1.5;const s=b.all[(b.aimN=(b.aimN|0)+1)%b.all.length],a=Math.atan2(P.y-s.y,P.x-s.x);for(let k=-2;k<=2;k++)shoot(s.x,s.y,a+k*0.12,300,PK,6)}}
  },
  // Twins share the form's health bar but each has its own health. Damage that did not come through a
  // scale (bombs, singularities) is shared between them. When one runs out it dies, and the bar then
  // shows only the survivor's health.
  twinSync(b){
   const pool=b.hp-b.floors[b.tier];let tot=0;for(const s of b.all)tot+=s.thp;
   if(pool<tot-0.01&&tot>0){const k=Math.max(0,pool)/tot;for(const s of b.all)s.thp*=k}
   if(b.all.length>1)for(const s of b.all)if(s.thp<=0.01){this.twinDie(b,s);break}
  },
  twinDie(b,s){
   const live=b.all.find(q=>q!==s);
   for(let i=0;i<s.segs.length;i+=2){const g=s.segs[i];burst(g.x,g.y,i%4?MG:WH,26,460,0.8)}
   burst(s.x,s.y,WH,90,700,1);addRing(s.x,s.y,MG,320,0.6,5);gridImpulse(s.x,s.y,900,400);light(s.x,s.y,MG,420,0.8,0.8);shake=Math.max(shake,16);slowT=Math.max(slowT,0.35);sfx.boss_part_destroyed();addScore(5000);
   if(s===b)for(const k of ['x','y','a','segs','lungeT','lunge','tele','thp','tmax'])b[k]=live[k];   // b must stay the guardian: it takes over the survivor's body
   b.kin=[];b.all=[b];b.barMax=b.tmax;
  },
  // one serpent hunting. A twin does not follow the same line: the second aims for the far side of you
  // so they come in from opposite directions, and each steers away from the other's head and body.
  crawl(b,s,dt,T,i){
   let tx=P.x,ty=P.y;const o=b.all.length>1?b.all[1-i]:null;
   if(o&&i){const dx=P.x-o.x,dy=P.y-o.y,d=Math.hypot(dx,dy)||1;tx=P.x+dx/d*TWIN.flank;ty=P.y+dy/d*TWIN.flank}
   let vx=tx-s.x,vy=ty-s.y;const vd=Math.hypot(vx,vy)||1;vx/=vd;vy/=vd;
   if(o&&s.lunge<=0){const push=(qx,qy,w)=>{const dx=s.x-qx,dy=s.y-qy,d=Math.hypot(dx,dy)||1;if(d<TWIN.apart){const k=(1-d/TWIN.apart)*w;vx+=dx/d*k;vy+=dy/d*k}};
    push(o.x,o.y,2.4);for(let j=4;j<o.segs.length;j+=5)push(o.segs[j].x,o.segs[j].y,1.2)}
   let want=Math.atan2(vy,vx); const m=150;
   if(s.x<m||s.x>W-m||s.y<m||s.y>H-m)want=Math.atan2(H/2-s.y,W/2-s.x);
   if(!P.alive)want=s.a+0.6;
   let spd=170,turn=2.1;
   if(bossPause<=0){
    s.lungeT-=dt;if(s.lungeT<=0&&s.tele<=0&&s.lunge<=0){s.tele=0.9;s.lungeT=T?5.6:6.5}
    if(s.tele>0){s.tele-=dt;spd=50;turn=4;want=Math.atan2(P.y-s.y,P.x-s.x);if(s.tele<=0){s.lunge=1.1;sfx.boss_lunge();if(o&&o.lungeT<2)o.lungeT=2}}   // they never lunge together
    else if(s.lunge>0){s.lunge-=dt;spd=560;turn=0.7}
   }
   s.a+=clamp(angDiff(s.a,want),-turn*dt,turn*dt);
   s.x=clamp(s.x+Math.cos(s.a)*spd*dt,40,W-40);s.y=clamp(s.y+Math.sin(s.a)*spd*dt,40,H-40);
   this.follow(s);drop(s.x,s.y,s.lunge>0?4:1.4,34);
   if(s.lunge>0&&Math.random()<0.6)burst(s.x,s.y,MG,3,200,0.4,s.a+Math.PI,0.6);
  },
  // second form: it tears in half and the tail grows a head. third form: three heads on one root, a hydra.
  tierUp(b){
   if(b.tier===1){const tail=b.segs.splice(15),h=tail.shift(),n=tail[0]||h;
    const k={x:h.x,y:h.y,a:Math.atan2(h.y-n.y,h.x-n.x),segs:tail,lungeT:2.8,lunge:0,tele:0};b.kin=[k];b.all=[b,k];
    for(const q of b.all)q.thp=q.tmax=b.bars[1]/2;b.barMax=0;   // (thp/tmax: b is also the guardian, whose own hp is the total)   // the form's bar is split between them
    burst(h.x,h.y,MG,90,620,0.9);burst(h.x,h.y,WH,40,420,0.6);addRing(h.x,h.y,MG,260,0.6,4)}
   else if(b.tier>=2&&!b.hy){
    const k0=b.kin[0]||{x:b.x,y:b.y,a:b.a,segs:[]},k1={x:b.x,y:b.y,a:b.a,segs:[]};b.kin=[k0,k1];b.all=[b,k0,k1];b.barMax=0;
    for(const s of b.all){s.tele=0;s.lunge=0;s.segs=Array.from({length:HYDRA.neck},()=>({x:s.x,y:s.y}))}
    b.hy={side:P.x<W/2?0:1,ph:'shift',t:HYDRA.shift,dur:HYDRA.shift,bt:0,off:0,rx:b.x,ry:b.y,frx:b.x,fry:b.y,sc:0,sn:0};
    for(const s of b.all){s.fx=s.x;s.fy=s.y;s.fa=s.a}}
  },
  // where the hydra roots itself on each side (0 right, 1 left, 2 top, 3 bottom), and where head k sits
  root(side){return side===0?[W-30,H/2]:side===1?[30,H/2]:side===2?[W/2,30]:[W/2,H-30]},
  lane(side){return side<2?HYDRA.laneY:HYDRA.laneX},
  post(side,k,off){const l=(k-1)*this.lane(side)+off,r=HYDRA.reach;return side===0?[W-30-r,H/2+l]:side===1?[30+r,H/2+l]:side===2?[W/2+l,30+r]:[W/2+l,H-30-r]},
  face(side){return [Math.PI,0,Math.PI/2,-Math.PI/2][side]},
  // The hydra never chases. It roots on one side of the arena, charges three parallel beams that then
  // drift up and down together (stay in a lane between them), spits a few volleys, and moves to another side.
  hydra(b,dt){
   const hy=b.hy,face=this.face(hy.side),root=this.root(hy.side),order=[1,0,2];   // b is the middle head
   if(bossPause>0&&(hy.ph==='charge'||hy.ph==='beam')){hy.ph='spit';hy.t=1.5}    // you are down: the beams drop
   hy.t-=dt;
   if(hy.ph==='beam'){hy.bt+=dt;hy.off=Math.sin(hy.bt*HYDRA.drift)*this.lane(hy.side)*HYDRA.sway}else hy.off*=Math.exp(-dt*3);
   const e=hy.ph==='shift'?smooth(1-hy.t/hy.dur):1,ease=1-Math.exp(-dt*7);
   hy.rx=hy.ph==='shift'?lerp(hy.frx,root[0],e):lerp(hy.rx,root[0],ease); hy.ry=hy.ph==='shift'?lerp(hy.fry,root[1],e):lerp(hy.ry,root[1],ease);
   const cf=Math.cos(face),sf=Math.sin(face);
   b.all.forEach((s,i)=>{const q=this.post(hy.side,order[i],hy.off);
    if(hy.ph==='shift'){s.x=lerp(s.fx,q[0],e);s.y=lerp(s.fy,q[1],e);s.a=s.fa+angDiff(s.fa,face)*e}
    else{s.x=lerp(s.x,q[0],ease);s.y=lerp(s.y,q[1],ease);s.a=face}
    // the neck: a curve from the head back to the root, swaying a little
    const cx=s.x-cf*150,cy=s.y-sf*150,n=s.segs.length;
    for(let j=0;j<n;j++){const t=(j+1)/(n+1),u=1-t,w=Math.sin(b.t*2.2+j*0.7+i*2)*14*u*t*4;
     s.segs[j].x=u*u*s.x+2*u*t*cx+t*t*hy.rx-sf*w; s.segs[j].y=u*u*s.y+2*u*t*cy+t*t*hy.ry+cf*w}
    if(hy.ph==='beam'){const x2=s.x+cf*2600,y2=s.y+sf*2600;
     if(P.alive&&segDist2(P.x,P.y,s.x+cf*34,s.y+sf*34,x2,y2)<13*13)killPlayer(b);
     if(Math.random()<0.6){const t=Math.random()*0.5;spark(lerp(s.x,x2,t),lerp(s.y,y2,t),rand(-80,80),rand(-80,80),0.4,Math.random()<0.5?MG:WH)}}
   });
   // no blind spots: while the beams are on, the arena outside the two outer beams is electrified
   // all the way to the walls, so the only safe ground is the two lanes between the beams
   if(hy.ph==='beam'&&hy.bt>HYDRA.grace&&P.alive){const z=this.zone(b);if((hy.side<2?P.y:P.x)<z[0]-13||(hy.side<2?P.y:P.x)>z[1]+13)killPlayer(b)}
   if(hy.ph==='spit'&&bossPause<=0){hy.sc-=dt;if(hy.sc<=0){hy.sc=0.5;const s=b.all[hy.sn=(hy.sn+1)%3],a=Math.atan2(P.y-s.y,P.x-s.x);for(let k=-1;k<=1;k++)shoot(s.x+cf*30,s.y+sf*30,a+k*0.15,280,PK,6)}}
   if(hy.t>0)return;
   if(hy.ph==='shift'){hy.ph='settle';hy.t=0.7;shake=Math.max(shake,10);gridImpulse(hy.rx,hy.ry,900,400);sfx.boss_arrive()}
   else if(hy.ph==='settle'){hy.ph='charge';hy.t=HYDRA.charge}
   else if(hy.ph==='charge'){hy.ph='beam';hy.t=HYDRA.beam;hy.bt=0;sfx.boss_laser();shake=Math.max(shake,8)}
   else if(hy.ph==='beam'){hy.ph='spit';hy.t=HYDRA.spit;hy.sc=0.4}
   else{let ns=rint(0,3);if(ns===hy.side)ns=(ns+1+rint(0,2))%4;                   // move to a different side
    hy.frx=hy.rx;hy.fry=hy.ry;for(const s of b.all){s.fx=s.x;s.fy=s.y;s.fa=s.a}hy.side=ns;hy.ph='shift';hy.t=hy.dur=HYDRA.shift;sfx.boss_lunge()}
  },
  // the outermost beam positions along the wall the hydra is rooted on: [low, high]
  zone(b){let lo=1e9,hi=-1e9;for(const s of b.all){const v=b.hy.side<2?s.y:s.x;if(v<lo)lo=v;if(v>hi)hi=v}return[lo,hi]},
  // form 1: every glowing scale · form 2: on each twin, only the scale the pulse is passing through
  // form 3 (hydra): only down an open mouth, from the front, while it charges, fires or spits
  bullet(b,bl){
   for(const s of b.all){
    if(d2(bl.x,bl.y,s.x,s.y)<36*36)return b.hy&&this.gape(b)&&Math.abs(angDiff(s.a,Math.atan2(bl.y-s.y,bl.x-s.x)))<1.25?wound(bl,1.6):clank(bl,MG);
    for(let i=0;i<s.segs.length;i++){const g=s.segs[i];if(d2(bl.x,bl.y,g.x,g.y)<23*23){if(!this.soft(b,i))return clank(bl,MG);
      if(b.tier!==1||s.thp==null)return wound(bl,b.tier?2:1.1);
      const d=Math.min(curDmg*2,s.thp);s.thp-=d;damageBoss(d,bl.x,bl.y);return true}}}
   return false},
  gape(b){const p=b.hy&&b.hy.ph;return p==='charge'||p==='beam'||p==='spit'},
  soft(b,i){if(b.hy||i%5!==4)return false;if(b.tier<1)return true;return (i-4)/5===Math.floor(b.t/1.3)%3},
  marks(b){
   for(const s of b.all){
    for(let i=4;i<s.segs.length;i+=5)if(this.soft(b,i)){const g=s.segs[i];ctx.strokeStyle=COL[WH];ctx.lineWidth=2;ctx.beginPath();ctx.arc(g.x,g.y,9,0,TAU);sk(0.8);weakMark(g.x,g.y,24)}
    if(this.gape(b)){const x=s.x+Math.cos(s.a)*30,y=s.y+Math.sin(s.a)*30;ctx.strokeStyle=COL[WH];ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,8,0,TAU);sk(0.9);weakMark(x,y,26)}}
  },
  touch(b,x,y,r){
   for(const s of b.all){if(d2(x,y,s.x,s.y)<(32+r)**2)return true;for(const g of s.segs)if(d2(x,y,g.x,g.y)<(17+r)**2)return true}
   return !!b.hy&&d2(x,y,b.hy.rx,b.hy.ry)<(46+r)**2},
  draw(b){
   const T=Math.min(b.form||0,2),g2=grow(b,2),hy=b.hy;
   if(hy&&GA===1&&(hy.ph==='charge'||hy.ph==='beam')){
    // the electrified ground outside the outer beams: shaded as a warning, then crackling
    const z=this.zone(b),live=hy.ph==='beam',horiz=hy.side<2,L=horiz?W:H;
    ctx.fillStyle=COL[MG];ga(live?0.1+0.05*Math.sin(b.t*40):0.05+0.04*Math.sin(b.t*14));
    if(horiz){ctx.fillRect(0,0,W,Math.max(0,z[0]));ctx.fillRect(0,z[1],W,Math.max(0,H-z[1]))}else{ctx.fillRect(0,0,Math.max(0,z[0]),H);ctx.fillRect(z[1],0,Math.max(0,W-z[1]),H)}
    ga(1);
    if(live)for(let k=0;k<6;k++){const u=rand(60,L-60),lowSide=k%2===0,e0=lowSide?z[0]:z[1],e1=lowSide?0:(horiz?H:W);
     if(horiz)zap(u,e0,u+rand(-70,70),e1,MG);else zap(e0,u,e1,u+rand(-70,70),MG)}
   }
   if(hy&&GA===1){const cf=Math.cos(this.face(hy.side)),sf=Math.sin(this.face(hy.side));
    for(const s of b.all){const x1=s.x+cf*34,y1=s.y+sf*34,x2=s.x+cf*2600,y2=s.y+sf*2600;
     if(hy.ph==='charge'){dashLine(x1,y1,x2,y2,MG,b.t);const k=1-hy.t/HYDRA.charge;ctx.strokeStyle=COL[WH];ctx.lineWidth=2;ga(0.8*k);ctx.beginPath();ctx.arc(x1,y1,40*(1-k)+6,0,TAU);ctx.stroke();ga(1)}
     else if(hy.ph==='beam'){const w=1+Math.sin(b.t*60)*0.15;ctx.strokeStyle=COL[MG];ctx.lineWidth=20*w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.strokeStyle=COL[WH];ctx.lineWidth=6;ctx.stroke()}}}
   if(hy&&hy.ph==='shift'&&GA===1){const q=this.root(hy.side);ctx.strokeStyle=COL[RD];ctx.lineWidth=2;ga(0.4+0.4*Math.sin(b.t*20));ctx.beginPath();ctx.arc(q[0],q[1],70,0,TAU);ctx.stroke();ga(1)}   // where it is about to root
   if(hy){ctx.save();ctx.translate(hy.rx,hy.ry);ctx.rotate(b.t*0.5);ctx.strokeStyle=b.flash>0?COL[WH]:COL[MG];ctx.lineWidth=2.6;thorns(30,58+5*Math.sin(b.t*4),9,0);sk(0.22);poly(0,0,30,6,0.25);ctx.restore()}
   for(const s of b.all)this.drawBody(b,s,T,g2);
   for(const s of b.all)this.drawHead(b,s,T,g2);
  },
  // spine: vertebrae with swept-back ribs that lengthen each form, and a bladed tail on a free serpent
  drawBody(b,s,T,g2){
   const n=s.segs.length,rib=1+0.32*T;
   for(let i=n-1;i>=0;i--){const g=s.segs[i],q=i?s.segs[i-1]:s,node=i%5===4,r=Math.max(9,19-i*0.3);
    ctx.save();ctx.translate(g.x,g.y);ctx.rotate(Math.atan2(q.y-g.y,q.x-g.x));ctx.strokeStyle=node?COL[g2>0.5?RD:PK]:COL[MG];ctx.lineWidth=2.4;
    ctx.beginPath();ctx.moveTo(r,0);ctx.lineTo(0,-r*0.8);ctx.lineTo(-r*0.7,0);ctx.lineTo(0,r*0.8);ctx.closePath();sk(0.16);
    ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(0,-r*0.8);ctx.lineTo(-r*1.1*rib,-r*1.75*rib);ctx.lineTo(-r*0.5,-r*0.55);ctx.moveTo(0,r*0.8);ctx.lineTo(-r*1.1*rib,r*1.75*rib);ctx.lineTo(-r*0.5,r*0.55);ctx.stroke();
    if(g2>0&&i%2===0){const q2=0.4+1.5*g2;ctx.beginPath();ctx.moveTo(r*0.5,-r*0.4);ctx.lineTo(r*0.2,-r*q2);ctx.moveTo(r*0.5,r*0.4);ctx.lineTo(r*0.2,r*q2);ctx.stroke()}
    if(node){ga(this.soft(b,i)?1:0.3);ctx.beginPath();ctx.arc(0,0,5,0,TAU);sk(0.5);ga(1)}
    if(i===n-1&&!b.hy){ctx.beginPath();ctx.moveTo(-r*0.7,0);ctx.lineTo(-r*(3.2+T),-r*(1+0.4*T));ctx.lineTo(-r*2.2,0);ctx.lineTo(-r*(3.2+T),r*(1+0.4*T));ctx.closePath();sk(0.22)}
    ctx.restore()}
  },
  // head: horned skull; the jaws gape before a lunge, and whenever a hydra head is charging, firing or spitting
  drawHead(b,s,T,g2){
   const tele=s.tele>0&&Math.sin(b.t*40)>0,jaw=b.hy?(this.gape(b)?0.7:0.14):s.tele>0?0.2+0.5*(1-s.tele/0.9):s.lunge>0?0.75:0.16+0.07*Math.sin(b.t*3)+0.08*T;
   const hc=b.flash>0||tele?COL[WH]:COL[MG];
   ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.a);ctx.strokeStyle=hc;ctx.lineWidth=3;
   ctx.beginPath();ctx.moveTo(30,-7);ctx.lineTo(10,-30);ctx.lineTo(-26,-22);ctx.lineTo(-14,0);ctx.lineTo(-26,22);ctx.lineTo(10,30);ctx.lineTo(30,7);ctx.lineTo(19,0);ctx.closePath();sk(0.16);
   // horns: longer in the second form, a second pair and a crest blade in the third
   ctx.lineWidth=2.4;ctx.beginPath();const hx=-46-16*T,hy_=46+8*T;ctx.moveTo(-4,-27);ctx.lineTo(hx,-hy_);ctx.lineTo(-22,-23);ctx.moveTo(-4,27);ctx.lineTo(hx,hy_);ctx.lineTo(-22,23);ctx.stroke();
   if(g2>0){const tx=1-19*g2,ty=28+34*g2;ctx.beginPath();ctx.moveTo(8,-29);ctx.lineTo(tx,-ty);ctx.lineTo(-6,-27);ctx.moveTo(8,29);ctx.lineTo(tx,ty);ctx.lineTo(-6,27);ctx.stroke();
    ctx.beginPath();ctx.moveTo(-12,-8);ctx.lineTo(-14-50*g2,0);ctx.lineTo(-12,8);ctx.closePath();sk(0.25)}
   for(const g of [-1,1]){ctx.save();ctx.translate(24,g*9);ctx.rotate(g*jaw);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(28+5*T,g*11);ctx.lineTo(42+9*T,g*-1);ctx.lineTo(25,g*3);ctx.lineTo(3,g*-5);ctx.closePath();sk(0.24);
    ctx.lineWidth=1.4;ctx.beginPath();for(const tx of [12,20,28]){ctx.moveTo(tx,g*1);ctx.lineTo(tx+2,g*-5)}ctx.stroke();ctx.restore()}
   ctx.strokeStyle=b.flash>0?COL[WH]:COL[RD];ctx.lineWidth=2;const ez=1+0.25*T;
   for(const g of [-1,1]){ctx.beginPath();ctx.moveTo(15,g*9);ctx.lineTo(15-14*ez,g*(9+10*ez));ctx.lineTo(4,g*10);ctx.closePath();sk(0.8)}
   ctx.restore();
  }},
 // Beams and electricity. Its corner crystals (b.verts) and, from the third form, its inner points
 // (b.v2) can leave the body: b.dep and b.dep2 run 0..1 as they fly out and home again.
 //   laser    three beams out of the docked corners (six in the last form)
 //   sweep    the same beams, turning fast and reversing halfway
 //   field    the corner crystals are thrown to where you stand, charge, and string a live electric
 //            triangle between them that turns and creeps after you; the bare core keeps shooting
 //   spokes   the inner points fly out and lightning runs from the body to each as they wheel round it
 //   nova     the core charges and throws out shock rings, each with one gap
 prism:{
  ATTACKS:[['laser','field'],['sweep','field'],['laser','spokes','field'],['sweep','spokes','field','nova']],
  create(){return bossBase({hp:560,maxHp:560,rot:0,st:'idle',lt:4,volT:2.2,verts:[],v2:[],cv:[],dep:0,dep2:0,fx:0,fy:0,fr:0,fR:190,fdir:1,sr:0,sR:330,ai:-1,sweep:false,sdir:1})},
  update(b,dt){
   const T=Math.min(b.tier,3),beam=b.st==='fire';
   b.rot+=dt*(beam?(b.sweep?1.2*b.sdir:0.55):0.32)*(1+T*0.1);
   // sockets on the body, then where each crystal really is
   b.cv=[0,1,2].map(i=>{const a=b.rot+i*TAU/3;return[b.x+Math.cos(a)*92,b.y+Math.sin(a)*92,a]});
   const e=smooth(b.dep),e2=smooth(b.dep2);
   b.verts=b.cv.map((c,i)=>{if(e<=0)return[c[0],c[1],c[2],2400];const a=b.fr+i*TAU/3;return[lerp(c[0],b.fx+Math.cos(a)*b.fR,e),lerp(c[1],b.fy+Math.sin(a)*b.fR,e),a,2400]});
   b.v2=T>=2?[0,1,2].map(i=>{const a=b.rot+Math.PI/3+i*TAU/3,x=b.x+Math.cos(a)*92,y=b.y+Math.sin(a)*92;if(e2<=0)return[x,y,a,720];const o=b.sr+i*TAU/3;return[lerp(x,b.x+Math.cos(o)*b.sR,e2),lerp(y,b.y+Math.sin(o)*b.sR,e2),o,720]}):[];
   b.beams=T>=3?b.verts.concat(b.v2):b.verts;
   if(enterStep(b,dt))return;
   const st=b.st,out=st==='F0'||st==='F1'||st==='F2',out2=st==='S0'||st==='S1'||st==='S2';
   if(st==='idle'||st==='warn'||st==='fire')keepRange(b,dt,70,260,380);          // it holds still while crystals are away
   if(bossPause>0&&st!=='idle'){b.st='idle';b.lt=3}
   b.dep=clamp(b.dep+(out&&bossPause<=0?dt/0.6:-dt/0.5),0,1); b.dep2=clamp(b.dep2+(out2&&bossPause<=0?dt/0.6:-dt/0.5),0,1);   // crystals fly home whenever nothing holds them out
   if(bossPause>0)return;
   // volleys: from the corners while docked, aimed from the bare core while they are away
   b.volT-=dt;if(b.volT<=0&&st!=='warn'&&st!=='fire'&&st!=='N0'&&st!=='N1'){b.volT=[2.2,2.0,1.6,1.4][T];
    if(b.dep>0.5){const a=Math.atan2(P.y-b.y,P.x-b.x),w=T>=1?2:1;for(let k=-w;k<=w;k++)shoot(b.x,b.y,a+k*0.15,270,OR,6)}
    else if(b.dep<=0){b.volN=(b.volN|0)+1;const w=T>=1?2:1,src=T>=2&&b.dep2<=0&&b.volN%2?b.v2:b.verts;for(const v of src)for(let k=-w;k<=w;k++)shoot(v[0],v[1],v[2]+k*0.2,240,src===b.v2?YE:OR,6)}}
   b.lt-=dt;
   if(st==='idle'){if(b.lt<=0&&b.dep<=0&&b.dep2<=0)this.begin(b,T)}
   else if(st==='warn'){if(b.lt<=0){b.st='fire';b.lt=b.sweep?2.6:1.7;b.flip=false;sfx.boss_laser();shake=Math.max(shake,6)}}
   else if(st==='fire'){
    if(b.sweep&&!b.flip&&b.lt<1.3){b.flip=true;b.sdir=-b.sdir}
    for(const v of b.beams){const x2=v[0]+Math.cos(v[2])*v[3],y2=v[1]+Math.sin(v[2])*v[3];
     if(P.alive&&segDist2(P.x,P.y,v[0],v[1],x2,y2)<14*14)killPlayer(b);
     if(Math.random()<0.5){const t=Math.random()*0.6;drop(lerp(v[0],x2,t),lerp(v[1],y2,t),3,24)}
     if(Math.random()<0.5){const t=Math.random()*0.5;spark(lerp(v[0],x2,t),lerp(v[1],y2,t),rand(-80,80),rand(-80,80),0.4,Math.random()<0.5?OR:WH)}}
    gridPull(b.x,b.y,300,600,dt);
    if(b.lt<=0)this.rest(b,T)}
   else if(st==='F0'){if(b.dep>=1){b.st='F1';b.lt=1}}                             // thrown: landing round where you stood
   else if(st==='F1'){if(b.lt<=0){b.st='F2';b.lt=T>=1?4.6:3.6;sfx.boss_laser();shake=Math.max(shake,6)}}   // charging
   else if(st==='F2'){                                                            // live: it turns and creeps after you
    b.fr+=dt*(T>=1?0.5:0.34)*b.fdir;
    const dx=P.x-b.fx,dy=P.y-b.fy,d=Math.hypot(dx,dy);if(P.alive&&d>1){const sp=Math.min((T>=1?78:56)*dt,d);b.fx+=dx/d*sp;b.fy+=dy/d*sp}
    for(let i=0;i<3;i++){const p=b.verts[i],q=b.verts[(i+1)%3];if(P.alive&&segDist2(P.x,P.y,p[0],p[1],q[0],q[1])<11*11){killPlayer(b);break}
     if(Math.random()<0.4){const t=Math.random();spark(lerp(p[0],q[0],t),lerp(p[1],q[1],t),rand(-70,70),rand(-70,70),0.35,Math.random()<0.5?OR:WH)}}
    if(b.lt<=0)b.st='F3'}
   else if(st==='F3'){if(b.dep<=0)this.rest(b,T)}                                 // reconnecting
   else if(st==='S0'){if(b.dep2>=1){b.st='S1';b.lt=0.9}}
   else if(st==='S1'){if(b.lt<=0){b.st='S2';b.lt=3.2;sfx.boss_laser();shake=Math.max(shake,6)}}
   else if(st==='S2'){b.sr+=dt*(T>=3?0.55:0.4)*b.fdir;
    for(const v of b.v2){const a=Math.atan2(v[1]-b.y,v[0]-b.x),x1=b.x+Math.cos(a)*72,y1=b.y+Math.sin(a)*72;if(P.alive&&segDist2(P.x,P.y,x1,y1,v[0],v[1])<11*11){killPlayer(b);break}}
    if(b.lt<=0)b.st='S3'}
   else if(st==='S3'){if(b.dep2<=0)this.rest(b,T)}
   else if(st==='N0'){gridPull(b.x,b.y,500,700,dt);if(b.lt<=0){b.st='N1';b.lt=2.5;b.nc=0}}
   else if(st==='N1'){b.nc-=dt;if(b.nc<=0){b.nc=0.85;srings.push({x:b.x,y:b.y,R:75,spd:250,gapA:Math.atan2(P.y-b.y,P.x-b.x)+rand(-1.1,1.1),gapW:0.8,th:9});sfx.boss_pulse();gridImpulse(b.x,b.y,600,320);shake=Math.max(shake,7)}
    if(b.lt<=0)this.rest(b,T)}
  },
  rest(b,T){b.st='idle';b.lt=[3.4,3.0,2.6,2.2][T]},
  // start the next attack in this form's rotation
  begin(b,T){
   const list=this.ATTACKS[T],k=list[b.ai=(b.ai+1)%list.length];
   if(k==='laser'||k==='sweep'){b.st='warn';b.lt=1.1;b.sweep=k==='sweep';b.sdir=pick([-1,1])}
   else if(k==='field'){b.st='F0';b.fx=P.x;b.fy=P.y;b.fR=T>=1?170:190;b.fr=b.rot;b.fdir=pick([-1,1]);sfx.boss_lunge()}
   else if(k==='spokes'){b.st='S0';b.sr=b.rot+Math.PI/3;b.sR=330;b.fdir=pick([-1,1]);sfx.boss_lunge()}
   else{b.st='N0';b.lt=1.2}
  },
  tierUp(b){for(let k=0;k<2;k++){const v=b.verts[k];mkEnemy('prismlet',v[0],v[1],{spawn:0.3,oa:v[2]})}},
  // form 1: any corner crystal · form 2: only the corner that is lit, which moves round
  // form 3: the three new points · form 4: the core, and only during an attack (anything but resting)
  // Crystals and points count wherever they are, docked or thrown.
  bullet(b,bl){
   const T=Math.min(b.tier,3),at=(v,r)=>d2(bl.x,bl.y,v[0],v[1])<r*r;
   for(let i=0;i<b.verts.length;i++)if(at(b.verts[i],30))return T===0||(T===1&&i===this.lit(b))?wound(bl,T?2.2:1.2):clank(bl,OR);
   for(const v of b.v2||[])if(at(v,28))return T===2?wound(bl,1.5):clank(bl,YE);
   if(T===3&&this.open(b))return d2(bl.x,bl.y,b.x,b.y)<34*34?wound(bl,2.5):false;   // the shell lets shots through to the core
   if(d2(bl.x,bl.y,b.x,b.y)<70*70)return clank(bl,OR);return false},
  lit(b){return Math.floor(b.t/2.6)%3},
  open(b){return b.st!=='idle'},
  marks(b){
   const T=Math.min(b.tier,3);if(!b.verts.length)return;
   if(T===0)for(const v of b.verts)weakMark(v[0],v[1],32);
   else if(T===1){const v=b.verts[this.lit(b)];ctx.strokeStyle=COL[WH];ctx.lineWidth=2;ctx.beginPath();ctx.arc(v[0],v[1],10,0,TAU);sk(0.8);weakMark(v[0],v[1],32)}
   else if(T===2)for(const v of b.v2||[])weakMark(v[0],v[1],30);
   else if(this.open(b))weakMark(b.x,b.y,38);
  },
  touch(b,x,y,r){return d2(x,y,b.x,b.y)<(66+r)**2},
  draw(b){
   if(!b.verts.length)return;
   if(GA===1&&(b.st==='warn'||b.st==='fire')){for(const v of b.beams||b.verts){const x2=v[0]+Math.cos(v[2])*v[3],y2=v[1]+Math.sin(v[2])*v[3];
     if(b.st==='warn'){ctx.strokeStyle=COL[OR];ga(0.35+0.35*Math.sin(b.t*50));ctx.lineWidth=1.5;ctx.setLineDash([14,10]);ctx.beginPath();ctx.moveTo(v[0],v[1]);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([])}
     else{const w=1+Math.sin(b.t*60)*0.15;ga(1);ctx.strokeStyle=COL[OR];ctx.lineWidth=18*w;ctx.beginPath();ctx.moveTo(v[0],v[1]);ctx.lineTo(x2,y2);ctx.stroke();ctx.strokeStyle=COL[WH];ctx.lineWidth=5;ctx.stroke()}}
    ga(1)}
   const T=Math.min(b.form||0,3),g1=grow(b,1),g2=grow(b,2),g3=grow(b,3),oc=b.flash>0?COL[WH]:COL[OR],hot=b.st!=='idle',cv=b.cv.length?b.cv:b.verts,away=b.dep>0,away2=b.dep2>0;
   const v2=g2<=0?[]:g2>=1&&b.v2.length?b.v2:[0,1,2].map(i=>{const a=b.rot+Math.PI/3+i*TAU/3;return[b.x+Math.cos(a)*92*g2,b.y+Math.sin(a)*92*g2,a]});
   if(GA===1){
    // tethers back to the sockets while crystals are away
    ctx.strokeStyle=COL[OR];ctx.lineWidth=1.2;ga(0.3);ctx.beginPath();if(away)b.verts.forEach((v,i)=>{ctx.moveTo(cv[i][0],cv[i][1]);ctx.lineTo(v[0],v[1])});ctx.stroke();ga(1);
    if(b.st==='F1')for(let i=0;i<3;i++){const p=b.verts[i],q=b.verts[(i+1)%3];dashLine(p[0],p[1],q[0],q[1],OR,b.t)}
    if(b.st==='F2')for(let i=0;i<3;i++){const p=b.verts[i],q=b.verts[(i+1)%3];zap(p[0],p[1],q[0],q[1],OR)}
    if(b.st==='S1'||b.st==='S2')for(const v of b.v2){const a=Math.atan2(v[1]-b.y,v[0]-b.x),x1=b.x+Math.cos(a)*72,y1=b.y+Math.sin(a)*72;if(b.st==='S1')dashLine(x1,y1,v[0],v[1],YE,b.t);else zap(x1,y1,v[0],v[1],YE)}
    if(b.st==='N0'){const k=clamp(1-b.lt/1.2,0,1);ctx.strokeStyle=COL[WH];ctx.lineWidth=2;ga(0.3+0.6*k);ctx.beginPath();ctx.arc(b.x,b.y,70+260*(1-k),0,TAU);ctx.stroke();ga(1)}
   }
   const head=(v,len,c)=>{ctx.save();ctx.translate(v[0],v[1]);ctx.rotate(v[2]);ctx.strokeStyle=c;ctx.lineWidth=2.4;
    ctx.beginPath();ctx.moveTo(len,0);ctx.lineTo(4,-13);ctx.lineTo(11,0);ctx.lineTo(4,13);ctx.closePath();sk(0.3);
    ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(-3,-9);ctx.lineTo(-20,-24);ctx.moveTo(-3,9);ctx.lineTo(-20,24);
    if(g1>0){ctx.moveTo(-14,-7);ctx.lineTo(-14-20*g1,-7-19*g1);ctx.moveTo(-14,7);ctx.lineTo(-14-20*g1,7+19*g1)}ctx.stroke();ctx.restore()};
   // third form: a second, inverted triangle grows in (its points fire beams in the fourth)
   if(v2.length){ctx.strokeStyle=b.flash>0?COL[WH]:COL[YE];ctx.lineWidth=2.6;if(!away2){ctx.beginPath();v2.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.closePath();sk(0.06)}
    for(const v of v2)head(v,(22+8*g3)*g2,hot&&g3>=1?COL[WH]:COL[YE])}
   // barbed spearheads on each corner, pointing down the firing lines; they lengthen each form
   for(const v of b.verts)head(v,34+9*T,hot?COL[WH]:oc);
   ctx.strokeStyle=oc;ctx.lineWidth=3.2;ctx.beginPath();cv.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.closePath();sk(0.08);
   ctx.lineWidth=1.3;ga(0.5);ctx.beginPath();for(const v of cv){ctx.moveTo(b.x,b.y);ctx.lineTo(v[0],v[1])}ctx.stroke();
   if(!v2.length){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.rot+Math.PI);ctx.lineWidth=2;poly(0,0,46,3,0);ctx.restore()}ga(1);
   ctx.save();ctx.translate(b.x,b.y);ctx.rotate(-b.rot*1.6+Math.PI);ctx.strokeStyle=g3>0.5?COL[RD]:COL[YE];ctx.lineWidth=2.2;thorns(26,40+4*T,3,0);sk(0.2);if(g1>0){thorns(26,26+(14+4*T)*g1,3,Math.PI/3);sk(0.2)}ctx.restore();
   bossEye(b,b.x,b.y,19+2*T,9+T,(b.st==='warn'||b.st==='fire'||b.st==='F2'||b.st==='S2'||b.st==='N1')||g3>0.5?RD:WH);
   ctx.strokeStyle=COL[WH];ctx.lineWidth=2;for(const v of b.beams||b.verts){ctx.beginPath();ctx.arc(v[0],v[1],6+(b.st==='warn'?4*Math.sin(b.t*30):0),0,TAU);ctx.stroke();
    if(b.st==='warn'){const k=1-b.lt/1.1;ga(0.7*(1-k));ctx.beginPath();ctx.arc(v[0],v[1],46*(1-k)+8,0,TAU);ctx.stroke();ga(1)}}
  }},
 null:{
  create(){return bossBase({hp:760,maxHp:760,ty:H/2,phase:0,pt:7,spC:0,puC:0,summoned:false})},
  update(b,dt){
   gridPull(b.x,b.y,1100,560,dt);
   if(enterStep(b,dt))return;
   b.x=lerp(b.x,W/2+Math.sin(b.t*0.2)*260,1-Math.exp(-dt));b.y=lerp(b.y,H/2+Math.cos(b.t*0.27)*160,1-Math.exp(-dt));
   if(P.alive){const dx=b.x-P.x,dy=b.y-P.y,d=Math.hypot(dx,dy);if(d<800&&d>1){const f=(1-d/800)*(95+b.tier*11);P.x+=dx/d*f*dt;P.y+=dy/d*f*dt}}
   if(Math.random()<dt*60){const a=rand(0,TAU),R=rand(140,240);spark(b.x+Math.cos(a)*R,b.y+Math.sin(a)*R,Math.cos(a+2.2)*180,Math.sin(a+2.2)*180,0.8,Math.random()<0.6?PU:MG)}
   if(bossPause>0)return;
   const T=Math.min(b.tier,4);
   b.pt-=dt;if(b.pt<=0){b.phase=(b.phase+1)%(T>=1?3:2);b.pt=b.phase===2?5:7;b.summoned=false;b.puC=0.4}
   const spiral=b.phase===0||(T>=3&&b.phase===1);
   if(spiral){b.spC-=dt;if(b.spC<=0){b.spC=b.phase===0?0.09:0.16;const arms=T>=2?4:3;for(let k=0;k<arms;k++)shoot(b.x,b.y,b.t*1.5+k*TAU/arms,200,PU,7);
     if(T>=4&&(b.spN=(b.spN|0)+1)%3===0)for(let k=0;k<2;k++)shoot(b.x,b.y,-b.t*1.1+k*Math.PI,165,MG,6)}}
   if(b.phase===1){b.puC-=dt;if(b.puC<=0){b.puC=T>=4?1.0:1.35;srings.push({x:b.x,y:b.y,R:75,spd:230,gapA:Math.atan2(P.y-b.y,P.x-b.x)+rand(-1.2,1.2),gapW:0.85,th:9});sfx.boss_pulse();gridImpulse(b.x,b.y,500,300)}}
   if(b.phase===2&&!b.summoned){b.summoned=true;if(countType('singularity')<2){const p=spawnPos(380);mkEnemy('singularity',p[0],p[1])}const n=8+T*2;for(let k=0;k<n;k++){const a=k*TAU/n;mkEnemy('mini',b.x+Math.cos(a)*120,b.y+Math.sin(a)*120,{spawn:0.5})}sfx.enemy_spawn()}
  },
  // form 1: anywhere on the horizon · form 2: a shield covers half of it and turns · form 3: two shield arcs, turning faster
  // form 4: sealed, but each orbiting scythe is a weak spot (and still kills on touch) · form 5: only the eye, only while it is open
  bullet(b,bl){
   const T=Math.min(b.tier,4);
   if(T>=3){const n=T>=4?4:3;for(let i=0;i<n;i++){const a=b.t*1.15+i*TAU/n;if(d2(bl.x,bl.y,b.x+Math.cos(a)*172,b.y+Math.sin(a)*172)<22*22)return T===3?wound(bl,1.6):clank(bl,PU)}}
   if(d2(bl.x,bl.y,b.x,b.y)>=72*72)return false;
   if(T===0)return wound(bl);
   if(T<=2)return this.shielded(b,Math.atan2(bl.y-b.y,bl.x-b.x))?clank(bl,PU):wound(bl,T===2?1.7:1.3);
   if(T===4&&this.eyeOpen(b))return wound(bl,2.5);
   return clank(bl,PU)},
  arcs(b){return b.tier===1?[[b.t*0.5,1.57]]:b.tier===2?[[b.t*0.85,0.95],[b.t*0.85+Math.PI,0.95]]:[]},   // [centre angle, half width]
  shielded(b,a){for(const q of this.arcs(b))if(Math.abs(angDiff(q[0],a))<q[1])return true;return false},
  eyeOpen(b){return b.t%6<3.2},
  marks(b){
   const T=Math.min(b.tier,4);
   for(const q of this.arcs(b)){ctx.strokeStyle=COL[WH];ctx.lineWidth=5;ga(0.75+0.2*Math.sin(b.t*8));ctx.beginPath();ctx.arc(b.x,b.y,84,q[0]-q[1],q[0]+q[1]);ctx.stroke();
    ctx.strokeStyle=COL[PU];ctx.lineWidth=12;ga(0.3);ctx.beginPath();ctx.arc(b.x,b.y,84,q[0]-q[1],q[0]+q[1]);ctx.stroke();ga(1)}
   if(T===3){const n=3;for(let i=0;i<n;i++){const a=b.t*1.15+i*TAU/n;weakMark(b.x+Math.cos(a)*172,b.y+Math.sin(a)*172,26)}}
   if(T>=3&&!(T===4&&this.eyeOpen(b))){ctx.strokeStyle=COL[PU];ctx.lineWidth=3;ga(0.6);ctx.beginPath();ctx.arc(b.x,b.y,80,0,TAU);ctx.stroke();ga(1)}
   if(T===4&&this.eyeOpen(b))weakMark(b.x,b.y,52);
  },
  // fourth form on: scythes orbit the horizon and cut anything they touch
  blades(b,n=b.tier>=4?4:b.tier>=3?3:0){const out=[];for(let i=0;i<n;i++){const a=b.t*1.15+i*TAU/n;out.push([b.x+Math.cos(a)*172,b.y+Math.sin(a)*172,a])}return out},
  touch(b,x,y,r){if(d2(x,y,b.x,b.y)<(64+r)**2)return true;if(b.guard>0||b.tier<3)return false;const n=b.tier>=4?4:3;for(let i=0;i<n;i++){const a=b.t*1.15+i*TAU/n;if(d2(x,y,b.x+Math.cos(a)*172,b.y+Math.sin(a)*172)<(15+r)**2)return true}return false},
  draw(b){
   const T=Math.min(b.form||0,4),g1=grow(b,1),g2=grow(b,2),g3=grow(b,3),g4=grow(b,4),c1=b.flash>0?COL[WH]:COL[PU];
   ctx.save();ctx.translate(b.x,b.y);
   // the corona grows a ring at a time: thorns (2nd form), a second ring (3rd), a jagged outer halo (5th)
   if(g1>0){ctx.save();ctx.rotate(b.t*0.25);ctx.strokeStyle=c1;ctx.lineWidth=2.4;thorns(70,70+(20+5*T)*g1,18,0,i=>(10+3*T)*g1*Math.sin(b.t*5+i*1.7));sk(0.2);ctx.restore()}
   if(g2>0){ctx.save();ctx.rotate(-b.t*0.4);ctx.strokeStyle=g4>0.5?COL[RD]:COL[MG];ctx.lineWidth=1.6;ga(0.7);thorns(72,72+(14+4*T)*g2,9,0.2,i=>10*g2*Math.sin(b.t*3+i));ctx.stroke();ga(1);ctx.restore()}
   if(g4>0){ctx.save();ctx.rotate(b.t*0.6);ctx.strokeStyle=COL[RD];ctx.lineWidth=1.8;ga(0.6*g4);thorns(128,128+22*g4,24,0,i=>12*g4*Math.sin(b.t*7+i*2.3));ctx.stroke();ga(1);ctx.restore()}
   ctx.strokeStyle=c1;ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,68,0,TAU);ctx.stroke();
   ctx.strokeStyle=COL[WH];ctx.lineWidth=1.5;ga(0.7);ctx.beginPath();ctx.arc(0,0,62+3*Math.sin(b.t*7),0,TAU);ctx.stroke();ga(1);
   ctx.restore();
   // something looks back out of the void, and opens wider each form
   bossEye(b,b.x,b.y,34+3*T,b.tier>=4&&!b.xf&&!this.eyeOpen(b)?1.5:14+2*T,g4>0.5?RD:WH);
   for(let k=0;k<3;k++){const g=k?grow(b,k):1;if(g<=0)continue;ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.t*(0.5+k*0.3)*(k%2?-1:1)+k);ctx.scale(1,0.32+k*0.08);ctx.strokeStyle=k===1?COL[MG]:COL[PU];ctx.lineWidth=2.4;ga(g);ctx.beginPath();ctx.arc(0,0,(118+k*28)*(0.6+0.4*g),0,TAU);ctx.restore();ctx.stroke();ga(1)}
   const bz=T>3?0.65+0.35*g4:g3;
   for(const q of this.blades(b,T>3?4:T>2?3:0)){ctx.save();ctx.translate(q[0],q[1]);ctx.rotate(q[2]+Math.PI/2);ctx.scale(bz,bz);ctx.strokeStyle=b.guard>0?COL[PU]:COL[WH];ctx.lineWidth=2.4;ga(b.guard>0?0.25+0.45*bz:1);
    ctx.beginPath();ctx.moveTo(26,0);ctx.quadraticCurveTo(4,-16,-24,-6);ctx.quadraticCurveTo(-4,-2,-24,8);ctx.quadraticCurveTo(6,14,26,0);ctx.closePath();sk(0.4);ga(1);ctx.restore()}
  }},
};
// Weak spots. Every guardian can only be hurt in particular places, and those places change with
// each form. Armour (clank) swallows the shot for no damage; a weak spot (wound) passes it on,
// scaled up where the opening is small or brief. Weak spots carry a turning white reticle.
function clank(bl,c){burst(bl.x,bl.y,c,3,200,0.25);sfx.armor_block();return true}
function wound(bl,mul){damageBoss(curDmg*(mul||1),bl.x,bl.y);return true}
function weakMark(x,y,r){
  ctx.save();ctx.translate(x,y);ctx.rotate(uiTime*1.6);ctx.strokeStyle=COL[WH];ctx.lineWidth=1.8;ga(0.5+0.45*Math.sin(uiTime*9));
  ctx.setLineDash([r*0.55,r*0.5]);ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.restore();ga(1);
}
// a live arc of electricity between two points: a soft coloured core under a jagged white line
function zap(x1,y1,x2,y2,c){
  const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,k=Math.max(4,Math.round(len/44));
  for(let pass=0;pass<2;pass++){ctx.strokeStyle=COL[pass?WH:c];ctx.lineWidth=pass?2:6;ga(pass?1:0.55);ctx.beginPath();ctx.moveTo(x1,y1);
    for(let i=1;i<k;i++){const o=rand(-12,12);ctx.lineTo(x1+dx*i/k+nx*o,y1+dy*i/k+ny*o)}ctx.lineTo(x2,y2);ctx.stroke()}
  ga(1);
}
function dashLine(x1,y1,x2,y2,c,t){ctx.strokeStyle=COL[c];ga(0.35+0.35*Math.sin(t*50));ctx.lineWidth=1.6;ctx.setLineDash([14,10]);ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([]);ga(1)}
// a ring of spikes around the current origin: base radius r0, tips at r1 (+ jit(i) per spike)
function thorns(r0,r1,n,rot,jit){
  ctx.beginPath();const h=TAU/n*0.3;
  for(let i=0;i<n;i++){const a=rot+i*TAU/n,r=r1+(jit?jit(i):0);ctx.moveTo(Math.cos(a-h)*r0,Math.sin(a-h)*r0);ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);ctx.lineTo(Math.cos(a+h)*r0,Math.sin(a+h)*r0)}
}
// a slit-pupil eye that tracks the player and narrows with each hit it takes
function bossEye(b,x,y,w,h,c){
  const a=Math.atan2(P.y-y,P.x-x),open=h*(b.flash>0?0.45:0.85+0.15*Math.sin(b.t*1.3)),px=Math.cos(a)*w*0.36,py=Math.sin(a)*open*0.35;
  ctx.save();ctx.translate(x,y);ctx.strokeStyle=COL[c];ctx.lineWidth=2.4;
  ctx.beginPath();ctx.moveTo(-w,0);ctx.quadraticCurveTo(0,-open*1.7,w,0);ctx.quadraticCurveTo(0,open*1.7,-w,0);ctx.closePath();sk(0.12);
  ctx.strokeStyle=COL[WH];ctx.lineWidth=1.8;
  ctx.beginPath();ctx.moveTo(px,py-open*0.62);ctx.quadraticCurveTo(px+w*0.2,py,px,py+open*0.62);ctx.quadraticCurveTo(px-w*0.2,py,px,py-open*0.62);ctx.closePath();sk(0.75);
  ctx.restore();
}
// a transforming guardian trembles and swells as it gathers, and snaps back on release
for(const k in BOSSES){const draw=BOSSES[k].draw;BOSSES[k].draw=function(b){
  const x=b.xf; if(!x){draw.call(this,b);if(GA===1&&this.marks&&b.enter<=0&&!b.dying)this.marks(b);return}
  const p=clamp((x.t-XF.morph0)/(XF.release-XF.morph0),0,1),after=x.rel?clamp((x.t-XF.release)/(XF.end-XF.release),0,1):0;
  const z=x.rel?1+0.22*(1-after)*(1-after):1+0.1*p*p,j=x.rel?0:1+5*p;
  ctx.save();ctx.translate(b.x+rand(-j,j),b.y+rand(-j,j));ctx.scale(z,z);ctx.translate(-b.x,-b.y);draw.call(this,b);ctx.restore();
  if(GA===1)bossXfDraw(b);
}}
function poly(x,y,r,n,f=0.12){ctx.beginPath();for(let i=0;i<n;i++){const a=i*TAU/n;i?ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r):ctx.moveTo(x+r,y)}ctx.closePath();if(f)sk(f);else ctx.stroke()}
function makeBoss(kind,tiers,x){
  const b=BOSSES[kind].create(), lm=1+loop*BOSS_HP.perLoop, i=BOSS_ORDER.indexOf(kind); b.kind=kind;
  // health per bar: the rush modes keep the flat split (you arrive with few upgrades); the campaign and custom arena fights scale up
  b.bars=Array.from({length:tiers},(_,t)=>Math.round(RUSH.on&&!RUSH.campaignHp?b.maxHp*lm*RUSH.hpMul/tiers:BOSS_HP.first*Math.pow(BOSS_HP.perBoss,i)*Math.pow(BOSS_HP.perBar,t)*lm*(RUSH.on?RUSH.hpMul:1)));
  b.floors=b.bars.map((_,t)=>b.bars.slice(t+1).reduce((a,c)=>a+c,0));   // health left when bar t is empty
  b.hp=b.maxHp=b.bars.reduce((a,c)=>a+c,0);
  b.tiers=tiers; b.tier=0; b.form=0; b.xf=null; b.guard=0; b.deaths=0; b.born=uiTime;
  if(x!=null){b.x=b.sx=b.tx=x;if(b.segs)for(const s of b.segs)s.x=x}
  return b;
}
function spawnBoss(){
  boss2=null;
  if(RUSH.on){const r=RUSH.rounds[RUSH.i];
    if(r.length>1){boss=makeBoss(r[0],bossTiers(r[0]),W*0.3);boss2=makeBoss(r[1],bossTiers(r[1]),W*0.7);boss.mate=boss2;boss2.mate=boss}
    else boss=makeBoss(r[0],bossTiers(r[0]));
  }else boss=makeBoss(LEVELS[lvl].boss,lvl+1);   // its music starts when it has fully arrived (stepBosses)
  syncGuards(); mode='boss';
}
// with a partner still fighting, a guardian dies on its own and the fight carries on
function bossDie(){
  const b=boss, solo=b.mate&&!b.mate.dying&&!b.mate.gone;
  b.dying=2.6; b.dt=0; achBoss(b);
  lastBonus=20000*(dl+1)*RUN.scoreMul; score+=lastBonus; addScore(0); popups.push({x:b.x,y:b.y-100,text:'+'+fmt(lastBonus),life:2.4,c:YE,big:true});
  for(const s of shards)s.magnet=true; econGuardianPayout(b.x,b.y); light(b.x,b.y,WH,600,0.9,1); sfx.boss_explosion(); shake=Math.max(shake,20);
  if(solo){slowT=Math.max(slowT,0.6);return}
  mode='bossdead'; slowT=1.4;
  for(const e of enemies)killEnemy(e,false,true); ebullets.length=0; srings.length=0;
}
// the death throes; returns true once the guardian is gone
function bossDyingStep(b,dt,rdt){
  b.t+=dt*0.3; b.dying-=rdt; b.dt-=rdt; b.flash=0.05;
  if(b.dt<=0){b.dt=0.11;const x=b.x+rand(-110,110),y=b.y+rand(-110,110),c=pick([WH,YE,CY,MG,OR,PU]);burst(x,y,c,50,600,1);drop(x,y,22,44);light(x,y,c,280,0.8,0.4);shake=Math.max(shake,8);sfx.boss_explosion()}
  if(b.dying>0)return false;
  burst(b.x,b.y,WH,400,1500,2);burst(b.x,b.y,YE,250,1100,1.8);burst(b.x,b.y,MG,200,900,1.6);addRing(b.x,b.y,WH,1400,1.2,8);addRing(b.x,b.y,YE,900,1,5);
  drop(b.x,b.y,55,150);splashRing(b.x,b.y,340,12,18,0.25);light(b.x,b.y,WH,900,1.1,1.2);shake=30;flash=0.8;sfx.boss_destroyed();
  return true;
}
