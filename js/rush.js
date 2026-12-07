// Vector Rift · Arena: extra modes outside the campaign.
// Unlocked by defeating the fifth guardian:
//   Custom     pick one or two guardians and set their health and speed, your lives and upgrades
//   Survival   waves of enemies with no guardian, tougher every wave, until you fall
// Unlocked by Completionist (every achievement):
//   Gauntlet   all five guardians in order
//   Duo        three rounds of two at once, paired at random each run
//   Onslaught  the gauntlet on loop, tougher each lap, until you fall
'use strict';

const RUSH={on:false,kind:null,choice:null,rounds:[],i:0,time:0,hpMul:1,speed:1,campaignHp:false};
const RUSH_MODES={
  custom:  {name:'Arena'},
  survival:{name:'Survival'},
  gauntlet:{name:'Gauntlet',picks:2,locked:true},
  duo:     {name:'Duo',picks:3,hpMul:0.8,locked:true},
  endless: {name:'Onslaught',picks:2,locked:true},
};
// Custom fight settings, remembered between sessions. Health is relative to the campaign's guardian health.
const ARENA_OPTS={
  hp:   {label:'Health',  vals:[0.25,0.5,1,2],   show:v=>v*100+'%'},
  speed:{label:'Speed',   vals:[0.75,1,1.25,1.5],show:v=>v*100+'%'},
  lives:{label:'Lives',   vals:[1,3,5,9],        show:v=>v},
  picks:{label:'Upgrades',vals:[0,3,6,10],       show:v=>v},
};
const ARENA=Object.assign({bosses:['warden'],hp:0.5,speed:1,lives:3,picks:6},store.get('arena',{})||{});
const arenaOpen=()=>achGot.has('null')||bestDepth>LEVELS.length;
const BOSS_ORDER=LEVELS.map(L=>L.boss);
const bossTiers=kind=>BOSS_ORDER.indexOf(kind)+1;
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const byOrder=(a,b)=>BOSS_ORDER.indexOf(a)-BOSS_ORDER.indexOf(b);
function rushRounds(kind,choice){
  if(kind==='survival')return [];
  if(kind==='custom')return [ARENA.bosses.slice().sort(byOrder)];
  if(kind!=='duo')return BOSS_ORDER.map(k=>[k]);
  const s=shuffle(BOSS_ORDER.slice());
  return [[s[0],s[1]],[s[2],s[3]],[s[4],pick(s.slice(0,4))]].map(r=>r.sort(byOrder));
}

// ---------------------------------------------------------------- dual guardians
// A second guardian lives in boss2. `guards` is the live list of both, rebuilt only when one
// arrives or is removed, so the per-frame and per-bullet loops over it allocate nothing.
// Most guardian code acts on the global `boss`, so the helpers below swap one in while they run.
let guards=[];
const bossList=()=>guards;
function syncGuards(){guards=boss2&&boss2!==boss?(boss?[boss,boss2]:[boss2]):boss?[boss]:[]}
function hitBoss(B,shot){const k=boss;boss=B;const h=BOSSES[B.kind].bullet(B,shot);boss=k;return h}   // a shot against one guardian
function hurtBoss(B,n){const k=boss;boss=B;damageBoss(n);boss=k}                                      // direct damage to one guardian
// advance every guardian one frame: dying ones play out their death and are removed when it ends
function stepBosses(dt,rdt){
  let gone=false;
  for(let i=0;i<guards.length;i++){const b=guards[i],k=boss;boss=b;
    if(b.dying>0){if(bossDyingStep(b,dt,rdt)){b.gone=true;gone=true}}
    else if(mode==='bossdead')b.t+=dt*0.3;
    else{if(!b.sung&&b.enter<=0){b.sung=true;musStart(lvl,true,{now:true})}   // the guardian has landed: its music comes in
      b.t+=dt;if(b.flash>0)b.flash-=dt;if(b.guard>0)b.guard-=dt;if(b.xf)bossXfStep(b,rdt);BOSSES[b.kind].update(b,dt*(b.xf?0.35:bossPace(b)*(RUSH.on?RUSH.speed:1)))}
    boss=k}
  if(gone){const keep=guards.filter(b=>!b.gone);boss=keep[0]||null;boss2=keep[1]||null;syncGuards()}
}

// ---------------------------------------------------------------- flow
function startRush(kind,choice){
  ensureAudio(); resetRun();
  const M=RUSH_MODES[kind], custom=kind==='custom';
  Object.assign(RUSH,{on:true,kind,choice,rounds:rushRounds(kind,choice),i:0,time:0,hpMul:custom?ARENA.hp:M.hpMul||1,speed:custom?ARENA.speed:1,campaignHp:custom});
  if(custom)lives=ARENA.lives;
  const picks=custom?ARENA.picks:M.picks||0; RUN.pending=Math.max(0,picks-1);
  HAZ.on=false; HAZ.list=[]; HAZ.last=''; RUSH.mix=null; RUSH.look=-1; RUSH.hue=rand(0,360);
  if(kind==='survival')survivalWave(); else rushRound(picks>0);
}
// set the arena for the current round; the opening round deals the starting draft first
function rushRound(open){
  const r=RUSH.rounds[RUSH.i], i=BOSS_ORDER.indexOf(r[r.length-1]);
  startLevel(i,true); dl=i+loop*3; mode='clear';
  musNeed(['title','boss'+(i+1),'boss'+((i+1)%LEVELS.length+1)]);
  const fight=()=>{if(RUN.pending>0){openDraft('level',fight);return}
    showScreen(null); if(musCur)musStop(1.2); mode='warn'; warnT=sfx.boss_warning()};
  if(open)openDraft('boss',fight); else fight();
}
function rushCleared(){
  econSweep();
  if(RUSH.i>=RUSH.rounds.length-1&&RUSH.kind!=='endless'){rushOver(true);return}
  mode='clear'; RUN.pending++;
  const go=()=>{if(RUN.pending>0){openDraft('level',go);return}
    bombs++; RUSH.i++; if(RUSH.i>=RUSH.rounds.length){RUSH.i=0;loop++;RUSH.rounds=rushRounds(RUSH.kind,RUSH.choice)}
    rushRound(false)};
  openDraft('boss',go);
}
// ---------------------------------------------------------------- survival
// Each wave lasts until its quota of enemies has been released and destroyed (see director.js).
// The arena cycles through the colour wheel. Every wave ends on "WAVE n COMPLETE" and the next
// opens on "WAVE n START". Every fifth wave is a storm: the arena quakes and random hazards appear.
const survival=()=>RUSH.on&&RUSH.kind==='survival';
const SURV_DONE=2.2;     // seconds the "complete" banner holds before the cards
let arenaCol='#3ff3ff';  // the arena's current colour in survival (grid, rim, HUD accents)
function hueRgb(h){const f=n=>{const k=(n+h/30)%12;return Math.round(255*(0.6-0.4*Math.max(-1,Math.min(k-3,9-k,1))))};return[f(0),f(8),f(4)]}
// Nothing about a wave is fixed. Each one rolls its own enemy mix: which types appear, how common each
// is, when each joins in, which group attacks can happen, how many enemies and how fast. Only the
// overall difficulty follows the wave number. The arena's look and music are drawn at random too.
const SURV_TYPES=[   // [type, base weight, first wave it may appear on (0-based)]
  ['drifter',3,0],['chaser',3,0],['evader',2,0],['dart',1.5,0],['splitter',2,1],['phalanx',1.2,1],
  ['serpent',1,2],['mine',1.3,2],['juggernaut',0.6,3],['singularity',0.5,4]];
const SURV_EVENTS=[  // [group attack, first wave it may appear on]
  ['ring',0],['corners',0],['swarm',0],['dartwall',0],['phalanx',1],['serpents',2],['mines',2],['heavy',3],['well',4]];
function rollMix(w){
  const open=SURV_TYPES.filter(t=>t[2]<=w), n=clamp(2+rint(0,1)+Math.floor(w/3),2,Math.min(6,open.length));
  const types=shuffle(open.slice()).slice(0,n);
  if(!types.some(t=>t[0]==='chaser'||t[0]==='drifter'||t[0]==='evader'))types[0]=pick(SURV_TYPES.slice(0,3));   // always something that comes at you
  const pool=types.map((t,i)=>[t[0],t[1]*rand(0.5,2),i<2?0:rand(2,14)]);
  const evOpen=SURV_EVENTS.filter(e=>e[1]<=w), events=shuffle(evOpen.slice()).slice(0,clamp(2+rint(0,2),2,evOpen.length)).map(e=>e[0]);
  const k=Math.min(1,w/12), pace=rand(0.85,1.2);                                   // k: 0 at wave 1, 1 from wave 13 on
  return{pool,events,quota:Math.round(Math.min(240,(70+8*w)*rand(0.8,1.25))),
    trickle:[lerp(1.25,0.9,k)*pace,lerp(0.65,0.42,k)*pace],evInt:[lerp(7.5,6,k)*pace,lerp(4.8,3.4,k)*pace],shieldP:lerp(0.06,0.32,k)*rand(0.6,1.4)};
}
function survivalWave(){
  const w=RUSH.i; let i=rint(0,LEVELS.length-1); if(i===RUSH.look)i=(i+1+rint(0,LEVELS.length-2))%LEVELS.length; RUSH.look=i;   // a different look from last wave
  loop=Math.floor(w/LEVELS.length); HAZ.on=false; RUSH.doneT=0; RUSH.mix=rollMix(w);
  startLevel(i,true); dl=Math.min(14,Math.round(w*0.8));                            // enemy speed and group sizes follow the wave number, not the look
  musNeed(['title','sector'+(i+1)]); musStart(i,false);
  if((w+1)%5===0)hazardsStart();
}
// wave cleared: a shockwave (which also sweeps up any stragglers left by the time limit), the banner holds, then the cards you banked
// (plus a guardian draft every second wave)
function survivalNext(){
  mode='clear'; RUSH.doneT=SURV_DONE; for(const e of enemies)killEnemy(e,false,true); ebullets.length=0; srings.length=0;
  hazardsEnd();
  addRing(P.x,P.y,WH,900,0.8,6); burst(P.x,P.y,WH,80,700,0.9); gridImpulse(P.x,P.y,1200,600); shake=Math.max(shake,10); sfx.sector_clear(); econSweep();
}
function survivalDeal(){
  const go=()=>{if(RUN.pending>0){openDraft('level',go);return} RUSH.i++; if(RUSH.i%2===0)bombs++; survivalWave()};
  if(RUSH.i%2===0)openDraft('boss',go); else go();
}
// once a frame while a survival run is live
function survivalStep(dt,rdt){
  RUSH.hue=((RUSH.hue||0)+rdt*(HAZ.on?75:26))%360; tint=hueRgb(RUSH.hue); arenaCol='rgb('+tint[0]+','+tint[1]+','+tint[2]+')';
  if(mode==='clear'&&RUSH.doneT>0){RUSH.doneT-=rdt;if(RUSH.doneT<=0)survivalDeal();return}
  if(HAZ.on&&(mode==='play'||mode==='intro'))hazardsStep(dt);
}

// ---------------------------------------------------------------- storm hazards (every fifth survival wave)
// Each storm draws its hazards at random from HAZARDS: one at first, usually two later, sometimes three
// deep in. It never repeats the exact set from the storm before. Every hazard also rolls its own numbers
// (how many, how fast, which way), so the same hazard does not play the same twice. All of them show
// themselves for HAZ.rise seconds before they can hurt you. The arena also quakes every few seconds.
const HAZ={on:false,t:0,quakeT:0,list:[],last:'',rise:1.6};
const stormNo=()=>Math.floor((RUSH.i+1)/5);
const hazLive=()=>HAZ.t>=HAZ.rise;
const hazClear=(x,y,r)=>d2(x,y,P.x,P.y)>r*r;          // far enough from the ship to appear there
function hazKill(){if(P.alive)killPlayer('storm')}
const HAZARDS={
  // pylons in a slow-turning ring; lightning arcs between neighbours on a cycle and fries small enemies too
  pylons:{
    start(h,p){h.n=Math.min(8,rint(3,5)+Math.min(3,Math.floor(p/2)));h.a0=rand(0,TAU);h.spin=pick([-1,1])*rand(0.05,0.12);h.rx=W*rand(0.26,0.36);h.ry=H*rand(0.26,0.36);
      h.cycle=rand(5,7);h.off=h.cycle*0.42;h.warn=1.2;h.lag=rand(1.2,2.4);h.ps=Array.from({length:h.n},()=>({x:0,y:0}));
      for(let k=0;k<12;k++){this.place(h);if(h.ps.every(q=>hazClear(q.x,q.y,170)))break;h.a0+=TAU/h.n/6}
      for(const q of h.ps){addRing(q.x,q.y,RD,260,0.7,4);burst(q.x,q.y,WH,50,520,0.9);drop(q.x,q.y,30,70)}},
    place(h){for(let i=0;i<h.n;i++){const a=h.a0+i*TAU/h.n;h.ps[i].x=W/2+Math.cos(a)*h.rx;h.ps[i].y=H/2+Math.sin(a)*h.ry}},
    arc(h,i){const p=(Math.max(0,HAZ.t-HAZ.rise)+i*h.lag)%h.cycle,st=p<h.off?0:p<h.off+h.warn?1:2;return hazLive()?st:Math.min(st,1)},   // 0 off · 1 warning · 2 live (the arcs that open live show as warnings while the pylons rise)
    step(h,dt){h.a0+=dt*h.spin;this.place(h);if(!hazLive())return;
      for(let i=0;i<h.n;i++){const a=h.ps[i],b=h.ps[(i+1)%h.n];
        if(d2(P.x,P.y,a.x,a.y)<(18+P.r)**2){hazKill();return}
        if(this.arc(h,i)!==2)continue;
        if(segDist2(P.x,P.y,a.x,a.y,b.x,b.y)<(8+P.r*0.7)**2){hazKill();return}
        for(const e of enemies){if(e.dead||e.spawn>0||ET[e.type].heavy)continue;if(segDist2(e.x,e.y,a.x,a.y,b.x,b.y)<(e.r*0.7)**2){burst(e.x,e.y,WH,10,260,0.35);killEnemy(e,true)}}}},
    draw(h,g){for(let i=0;i<h.n;i++){const a=h.ps[i],b=h.ps[(i+1)%h.n],st=this.arc(h,i);
        if(st===1)dashLine(a.x,a.y,b.x,b.y,RD,uiTime);else if(st===2)zap(a.x,a.y,b.x,b.y,MG);
        ctx.save();ctx.translate(a.x,a.y);ctx.scale(g,g);ctx.strokeStyle=arenaCol;ctx.lineWidth=2.6;
        ctx.save();ctx.rotate(uiTime*1.6+i);thorns(13,26+3*Math.sin(uiTime*6+i),4,0);sk(0.22);ctx.restore();
        ctx.save();ctx.rotate(-uiTime*2.2);ctx.strokeStyle=COL[st===2?WH:RD];ctx.lineWidth=2;poly(0,0,9,4,0.5);ctx.restore();ctx.restore()}},
    end(h){for(const q of h.ps){burst(q.x,q.y,WH,40,500,0.8);addRing(q.x,q.y,WH,160,0.5,3)}},
  },
  // a lighthouse: one to three beams turning about a hub; it may change direction mid-wave
  sweep:{
    start(h,p){for(let k=0;k<12;k++){const a=rand(0,TAU),r=rand(280,420);h.x=clamp(W/2+Math.cos(a)*r*1.4,200,W-200);h.y=clamp(H/2+Math.sin(a)*r*0.8,160,H-160);if(hazClear(h.x,h.y,260))break}
      h.arms=p<2?1:rint(1,p<4?2:3);h.a=Math.atan2(P.y-h.y,P.x-h.x)+Math.PI/h.arms;   // the beams start pointing away from the ship
      h.w=pick([-1,1])*rand(0.32,0.42+0.03*Math.min(p,6));h.flipT=rand(7,14);
      addRing(h.x,h.y,RD,300,0.7,4);burst(h.x,h.y,WH,60,520,0.9)},
    step(h,dt){h.a+=h.w*dt*(hazLive()?1:0.3);h.flipT-=dt;if(h.flipT<=0){h.flipT=rand(7,14);h.w=-h.w;addRing(h.x,h.y,WH,120,0.4,3)}
      if(!hazLive())return;
      if(d2(P.x,P.y,h.x,h.y)<(24+P.r)**2){hazKill();return}
      for(let k=0;k<h.arms;k++){const a=h.a+k*TAU/h.arms;if(segDist2(P.x,P.y,h.x+Math.cos(a)*34,h.y+Math.sin(a)*34,h.x+Math.cos(a)*2200,h.y+Math.sin(a)*2200)<(9+P.r*0.7)**2){hazKill();return}}},
    draw(h,g){for(let k=0;k<h.arms;k++){const a=h.a+k*TAU/h.arms,x1=h.x+Math.cos(a)*34,y1=h.y+Math.sin(a)*34,x2=h.x+Math.cos(a)*2200,y2=h.y+Math.sin(a)*2200;
        if(!hazLive())dashLine(x1,y1,x2,y2,RD,uiTime);
        else{ctx.strokeStyle=arenaCol;ctx.lineWidth=14*(1+0.15*Math.sin(uiTime*60));ctx.globalAlpha=0.7;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.globalAlpha=1;ctx.strokeStyle=COL[WH];ctx.lineWidth=4;ctx.stroke()}}
      ctx.save();ctx.translate(h.x,h.y);ctx.scale(g,g);ctx.rotate(h.a);ctx.strokeStyle=arenaCol;ctx.lineWidth=2.6;thorns(16,30,Math.max(3,h.arms*2),0);sk(0.25);ctx.strokeStyle=COL[WH];poly(0,0,10,6,0.5);ctx.restore()},
  },
  // a wall of light crosses the arena, from any side, with one gap to get through
  walls:{
    start(h,p){h.every=Math.max(3.4,rand(5,6.5)-0.3*p);h.next=HAZ.rise;h.speed=rand(140,170)+10*Math.min(p,8);h.gap=Math.max(150,rand(200,250)-8*p);h.ws=[]},
    step(h,dt){h.next-=dt;if(h.next<=0){h.next=h.every*rand(0.8,1.2);const side=rint(0,3),horiz=side>1,L=horiz?W:H,far=horiz?H:W;   // horiz: the wall lies along x and travels in y
        h.ws.push({horiz,pos:side%2?far+20:-20,dir:side%2?-1:1,gap:rand(h.gap/2+60,L-h.gap/2-60),hold:0.9});sfx.boss_pulse()}
      for(const w of h.ws){if(w.hold>0){w.hold-=dt;continue}const far=w.horiz?H:W;w.pos+=w.dir*h.speed*dt;if(w.pos<-40||w.pos>far+40){w.dead=true;continue}
        if(Math.abs((w.horiz?P.y:P.x)-w.pos)<9+P.r*0.6&&Math.abs((w.horiz?P.x:P.y)-w.gap)>h.gap/2-P.r*0.5){hazKill();return}}
      if(h.ws.some(w=>w.dead))h.ws=h.ws.filter(w=>!w.dead)},
    draw(h){for(const w of h.ws){const L=w.horiz?W:H,far=w.horiz?H:W,pos=clamp(w.pos,6,far-6),g0=w.gap-h.gap/2,g1=w.gap+h.gap/2;
        const seg=(u0,u1)=>{const x1=w.horiz?u0:pos,y1=w.horiz?pos:u0,x2=w.horiz?u1:pos,y2=w.horiz?pos:u1;
          if(w.hold>0)dashLine(x1,y1,x2,y2,RD,uiTime);else{ctx.strokeStyle=arenaCol;ctx.lineWidth=12;ctx.globalAlpha=0.65;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.globalAlpha=1;ctx.strokeStyle=COL[WH];ctx.lineWidth=3.5;ctx.stroke()}};
        seg(0,g0);seg(g1,L);
        ctx.strokeStyle=COL[WH];ctx.lineWidth=2;for(const u of [g0,g1]){ctx.beginPath();ctx.arc(w.horiz?u:pos,w.horiz?pos:u,7,0,TAU);ctx.stroke()}}},
  },
  // strikes from above: a circle marks the ground, closes, and detonates. About half of them are aimed at you.
  strikes:{
    start(h,p){h.every=Math.max(0.5,rand(1,1.3)-0.07*p);h.next=HAZ.rise;h.fuse=Math.max(0.9,1.4-0.04*p);h.ss=[]},
    step(h,dt){h.next-=dt;if(h.next<=0){h.next=h.every*rand(0.6,1.4);const aim=Math.random()<0.5;
        h.ss.push({x:clamp(aim?P.x+P.vx*0.5+rand(-90,90):rand(80,W-80),60,W-60),y:clamp(aim?P.y+P.vy*0.5+rand(-90,90):rand(80,H-80),60,H-60),r:rand(70,115),t:h.fuse})}
      for(const s of h.ss){s.t-=dt;if(s.t>0)continue;s.dead=true;
        burst(s.x,s.y,WH,40,520,0.6);burst(s.x,s.y,RD,30,380,0.5);addRing(s.x,s.y,WH,s.r*1.5,0.4,4);gridImpulse(s.x,s.y,700,300);light(s.x,s.y,RD,s.r*3,0.6,0.5);shake=Math.max(shake,6);sfx.boss_explosion();
        for(const e of enemies)if(!e.dead&&e.spawn<=0&&!ET[e.type].heavy&&d2(e.x,e.y,s.x,s.y)<s.r*s.r)killEnemy(e,true);
        if(d2(P.x,P.y,s.x,s.y)<(s.r-4)**2)hazKill()}
      if(h.ss.some(s=>s.dead))h.ss=h.ss.filter(s=>!s.dead)},
    draw(h){for(const s of h.ss){const k=clamp(1-s.t/h.fuse,0,1);ctx.strokeStyle=COL[RD];ctx.lineWidth=2;ctx.globalAlpha=0.5+0.4*Math.sin(uiTime*(14+30*k));ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,TAU);ctx.stroke();
        ctx.fillStyle=COL[RD];ctx.globalAlpha=0.05+0.12*k;ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle=COL[WH];ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(s.x,s.y,Math.max(2,s.r*(1-k)),0,TAU);ctx.stroke()}},
  },
  // drifting vortices that drag you in; the core is lethal
  wells:{
    start(h,p){h.pull=rand(150,190)+14*Math.min(p,8);h.vs=Array.from({length:rint(2,p<3?3:4)},()=>{let x,y;for(let k=0;k<12;k++){const a=rand(0,TAU),r=rand(260,420);x=clamp(W/2+Math.cos(a)*r*1.4,160,W-160);y=clamp(H/2+Math.sin(a)*r*0.8,140,H-140);if(hazClear(x,y,300))break}
        const v=rand(35,70),d=rand(0,TAU);return{x,y,vx:Math.cos(d)*v,vy:Math.sin(d)*v,R:rand(300,400),s:pick([-1,1])}})},
    step(h,dt){for(const v of h.vs){v.x+=v.vx*dt;v.y+=v.vy*dt;if(v.x<140||v.x>W-140)v.vx=-v.vx;if(v.y<120||v.y>H-120)v.vy=-v.vy;
        gridPull(v.x,v.y,v.R,500,dt);if(!hazLive()||!P.alive)continue;
        const dx=v.x-P.x,dy=v.y-P.y,d=Math.hypot(dx,dy);if(d<24+P.r){hazKill();return}
        if(d<v.R){const f=(1-d/v.R)*h.pull*dt;P.x+=dx/d*f;P.y+=dy/d*f}
        if(Math.random()<dt*30){const a=rand(0,TAU),R=rand(80,v.R*0.7);spark(v.x+Math.cos(a)*R,v.y+Math.sin(a)*R,Math.cos(a+2.2*v.s)*170,Math.sin(a+2.2*v.s)*170,0.6,Math.random()<0.5?WH:PU)}}},
    draw(h,g){for(const v of h.vs){ctx.save();ctx.translate(v.x,v.y);ctx.scale(g,g);
        ctx.strokeStyle=arenaCol;ctx.lineWidth=1.4;ctx.globalAlpha=0.3;ctx.setLineDash([6,12]);ctx.beginPath();ctx.arc(0,0,v.R,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
        ctx.lineWidth=2.4;for(let k=0;k<3;k++){ctx.beginPath();ctx.arc(0,0,34+k*22,uiTime*(3-k)*v.s+k*2,uiTime*(3-k)*v.s+k*2+3.6);ctx.stroke()}
        ctx.strokeStyle=COL[WH];ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,24,0,TAU);ctx.stroke();ctx.restore()}},
  },
  // the safe ground is one ring of light that wanders and breathes in and out; stay outside it for more than a moment and you burn
  ring:{
    start(h,p){h.big=rand(500,580);h.small=Math.max(250,rand(340,400)-18*Math.min(p,6));h.period=rand(8,11);h.ph=rand(0,TAU);h.fx=rand(0.13,0.22)*pick([-1,1]);h.fy=rand(0.17,0.27)*pick([-1,1]);h.ax=rand(120,240);h.ay=rand(40,110);h.out=0;this.place(h)},
    place(h){const t=Math.max(0,HAZ.t-HAZ.rise),k=0.5-0.5*Math.cos(t*TAU/h.period);h.R=lerp(h.big,h.small,k)+(hazLive()?0:(1-HAZ.t/HAZ.rise)*700);
      h.x=W/2+Math.sin(t*h.fx+h.ph)*h.ax;h.y=H/2+Math.sin(t*h.fy+h.ph*1.7)*h.ay},
    step(h,dt){this.place(h);if(!hazLive()||!P.alive){h.out=0;return}
      if(d2(P.x,P.y,h.x,h.y)>(h.R+6)**2){h.out+=dt;shake=Math.max(shake,5);if(Math.random()<dt*40)spark(P.x,P.y,rand(-200,200),rand(-200,200),0.4,RD);if(h.out>0.6)hazKill()}else h.out=Math.max(0,h.out-dt*2)},
    draw(h){ctx.strokeStyle=arenaCol;ctx.lineWidth=10;ctx.globalAlpha=0.5;ctx.beginPath();ctx.arc(h.x,h.y,h.R,0,TAU);ctx.stroke();ctx.globalAlpha=1;ctx.strokeStyle=COL[WH];ctx.lineWidth=3;ctx.stroke();
      ctx.strokeStyle=COL[RD];ctx.lineWidth=1.4;for(let k=1;k<=3;k++){ctx.globalAlpha=0.28/k;ctx.beginPath();ctx.arc(h.x,h.y,h.R+k*26+6*Math.sin(uiTime*5+k),0,TAU);ctx.stroke()}ctx.globalAlpha=1;
      if(hazLive())for(let k=0;k<5;k++){const a=rand(0,TAU),b=a+rand(0.12,0.3);zap(h.x+Math.cos(a)*h.R,h.y+Math.sin(a)*h.R,h.x+Math.cos(b)*(h.R+rand(20,70)),h.y+Math.sin(b)*(h.R+rand(20,70)),RD)}},
  },
};
function hazardsStart(){
  const p=stormNo(), names=Object.keys(HAZARDS), n=p<=1?1:p<=3?rint(1,2):p<=5?2:rint(2,3);
  let set; for(let k=0;k<8;k++){set=shuffle(names.slice()).slice(0,n).sort();if(set.join()!==HAZ.last)break}
  HAZ.last=set.join(); HAZ.on=true; HAZ.t=0; HAZ.quakeT=4;
  HAZ.list=set.map(type=>{const h={type};HAZARDS[type].start(h,p);return h});
  shake=Math.max(shake,22); flash=Math.max(flash,0.5); gridImpulse(W/2,H/2,2200,900); sfx.boss_arrive();
}
function hazardsEnd(){if(!HAZ.on)return;for(const h of HAZ.list){const H_=HAZARDS[h.type];if(H_.end)H_.end(h)}HAZ.list=[];HAZ.on=false}
function hazardsStep(dt){
  HAZ.t+=dt; shake=Math.max(shake,1.2);
  HAZ.quakeT-=dt; if(HAZ.quakeT<=0){HAZ.quakeT=rand(4.5,7);const x=rand(200,W-200),y=rand(200,H-200);
    gridImpulse(x,y,1700,700);shake=Math.max(shake,13);addRing(x,y,RD,520,0.8,4);addRing(x,y,WH,300,0.6,2);light(x,y,RD,500,0.6,0.7);sfx.boss_explosion()}
  for(const h of HAZ.list){HAZARDS[h.type].step(h,dt);if(!P.alive)break}
}
function hazardsDraw(){const g=clamp(HAZ.t/HAZ.rise,0,1);for(const h of HAZ.list)HAZARDS[h.type].draw(h,g)}
const fmtTime=s=>{s=Math.max(0,s);const m=Math.floor(s/60),r=s-m*60;return m+':'+(r<10?'0':'')+r.toFixed(1)};
function rushOver(won){
  stopAlarm(); mode='over'; musTitle({menu:true,fade:MUSIC_FADE_FAST}); overLock=performance.now()+650;
  const k=RUSH.kind, key='rush.'+k, prev=store.get(key,null), M=RUSH_MODES[k];
  // what counts as a record: waves or rounds survived for the endless modes, time for the rest (custom fights keep none)
  const count=k==='survival'?RUSH.i+1:k==='endless'?loop*RUSH.rounds.length+RUSH.i:null;
  let rec=false;
  if(count!=null){if(count>(prev||0)){store.set(key,count);rec=prev!=null}}
  else if(won&&k!=='custom'&&(prev==null||RUSH.time<prev)){store.set(key,RUSH.time);rec=prev!=null}
  const best=k==='custom'?null:store.get(key,null);
  $('over').classList.toggle('record',rec);
  $('overDepth').textContent=M.name.toUpperCase()+(count!=null?' '+pad2(count):won?'':k==='custom'?'':' '+RUSH.i+'/'+RUSH.rounds.length);
  $('overDepth').parentNode.style.setProperty('--c',won?'#ffb03a':LEVELS[lvl].css);
  $('overScore').textContent=won?fmtTime(RUSH.time):fmt(score);
  $('overMult').textContent=won?fmt(score):fmtTime(RUSH.time);
  $('overBest').textContent=best==null?'—':count!=null?pad2(best):fmtTime(best);
  $('overBuild').innerHTML=buildRow(); $('btnContinue').hidden=true; $('btnRetry').classList.remove('ghost');
  showScreen('over');
}
function again(){if(RUSH.on)startRush(RUSH.kind,RUSH.choice);else startGame(DAILY.on)}

// ---------------------------------------------------------------- menu
function arenaSave(){store.set('arena',ARENA)}
function buildCustom(){
  $('arenaPicks').innerHTML=BOSS_ORDER.map((k,i)=>'<button class="rpick'+(ARENA.bosses.includes(k)?' on':'')+'" data-k="'+k+'" style="--g:'+LEVELS[i].css+'" aria-pressed="'+ARENA.bosses.includes(k)+'" aria-label="Guardian '+(i+1)+'">'+glyph(BOSS_GLYPH[k])+'<span>'+pad2(i+1)+'</span></button>').join('');
  // tap to add or remove; choosing a third drops the oldest, and one always stays chosen
  $('arenaPicks').querySelectorAll('.rpick').forEach(b=>b.onclick=()=>{const k=b.dataset.k,at=ARENA.bosses.indexOf(k);
    if(at>=0){if(ARENA.bosses.length>1)ARENA.bosses.splice(at,1)}else{ARENA.bosses.push(k);if(ARENA.bosses.length>2)ARENA.bosses.shift()}
    arenaSave();buildCustom()});
  $('arenaOpts').innerHTML=Object.entries(ARENA_OPTS).map(([id,o])=>'<div class="aopt" role="group" aria-label="'+o.label+'"><span>'+o.label+'</span>'
    +o.vals.map(v=>'<button data-o="'+id+'" data-v="'+v+'"'+(ARENA[id]===v?' class="on" aria-pressed="true"':' aria-pressed="false"')+'>'+o.show(v)+'</button>').join('')+'</div>').join('');
  $('arenaOpts').querySelectorAll('button').forEach(b=>b.onclick=()=>{ARENA[b.dataset.o]=+b.dataset.v;arenaSave();buildCustom()});
}
function openRush(){
  const full=rushOpen();
  document.querySelectorAll('.rmode').forEach(b=>{const k=b.dataset.m,M=RUSH_MODES[k],lock=M.locked&&!full,best=store.get('rush.'+k,null);
    b.classList.toggle('locked',!!lock);b.classList.remove('sel');b.disabled=!!lock;
    b.querySelector('.rname').textContent=lock?'???':k==='custom'?'Custom':M.name;
    b.querySelector('.rbest').textContent=lock||best==null?'':k==='survival'||k==='endless'?pad2(best):fmtTime(best)});
  $('arenaCustom').hidden=true; buildCustom();
  showScreen('rush'); setTimeout(()=>{try{document.querySelector('.rmode').focus({preventScroll:true})}catch(e){}},30);
}
function closeRush(){showScreen('title');titleExtras()}
document.querySelectorAll('.rmode').forEach(b=>b.onclick=()=>{
  const k=b.dataset.m; if(b.classList.contains('locked'))return;
  if(k==='custom'){const open=$('arenaCustom').hidden;$('arenaCustom').hidden=!open;b.classList.toggle('sel',open);return}
  startRush(k);
});
$('btnArenaGo').onclick=()=>startRush('custom');
$('btnRush').onclick=e=>{e.stopPropagation();ensureAudio();openRush()};
$('btnRushBack').onclick=closeRush;
