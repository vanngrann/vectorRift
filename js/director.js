// Vector Rift · Wave director: spawn positions, events, pacing
'use strict';

// ================= director
function spawnPos(minD=340){for(let k=0;k<24;k++){const x=rand(60,W-60),y=rand(60,H-60);if(d2(x,y,P.x,P.y)>minD*minD)return[x,y]}return[P.x<W/2?W-80:80,P.y<H/2?H-80:80]}
// the rules the director spawns from: the sector's table, or in survival the mix rolled for this wave
const stage=()=>RUSH.on&&RUSH.mix?RUSH.mix:LEVELS[lvl];
function poolTypes(filter){const L=stage();return L.pool.filter(p=>p[2]<=levelT&&(!filter||filter.includes(p[0])))}
function pickType(filter){const ps=poolTypes(filter);if(!ps.length)return 'chaser';let tot=0;for(const p of ps)tot+=p[1];let r=Math.random()*tot;for(const p of ps){r-=p[1];if(r<=0)return p[0]}return ps[0][0]}
function countType(t){let n=0;for(const e of enemies)if(e.type===t&&!e.dead)n++;return n}
function spawnDart(side,along){
  side=side==null?rint(0,3):side; const t=along==null?rand(0.1,0.9):along; let x,y,dir;
  if(side===0){x=30;y=t*H;dir=0}else if(side===1){x=W-30;y=t*H;dir=Math.PI}else if(side===2){x=t*W;y=30;dir=Math.PI/2}else{x=t*W;y=H-30;dir=-Math.PI/2}
  if(d2(x,y,P.x,P.y)<200*200)return; mkEnemy('dart',x,y,{dir:dir+rand(-0.35,0.35)});
}
function spawnSingle(type){
  if(type==='dart')return spawnDart();
  if(type==='singularity'&&countType('singularity')>=3)type='chaser';
  if(type==='juggernaut'&&countType('juggernaut')>=3)type='phalanx';
  const p=spawnPos(); mkEnemy(type,p[0],p[1]);
}
function runEvent(){
  const L=stage(),ev=pick(L.events),dc=Math.min(dl,8); sfx.enemy_spawn();
  if(ev==='ring'){const t=pickType(['chaser','drifter','evader','splitter']),n=7+dc*2,R=380;for(let k=0;k<n;k++){const a=k*TAU/n;mkEnemy(t,P.x+Math.cos(a)*R,P.y+Math.sin(a)*R,{spawn:0.9})}}
  else if(ev==='corners'){const t=pickType(['chaser','drifter','evader','splitter','mini']),n=3+dc;for(const [cx,cy] of [[60,60],[W-60,60],[60,H-60],[W-60,H-60]]){if(d2(cx,cy,P.x,P.y)<280*280)continue;for(let k=0;k<n;k++)mkEnemy(t,cx+rand(-50,50),cy+rand(-50,50))}}
  else if(ev==='swarm'){const t=pickType(['chaser','drifter','evader','mini']),p=spawnPos(450),n=7+dc*2;for(let k=0;k<n;k++)mkEnemy(t,p[0]+rand(-70,70),p[1]+rand(-70,70))}
  else if(ev==='dartwall'){const side=rint(0,3),n=8+dc;for(let k=0;k<n;k++)spawnDart(side,(k+0.5)/n)}
  else if(ev==='mines'){const n=8+dc*2;for(let k=0;k<n;k++){const p=spawnPos(240);mkEnemy('mine',p[0],p[1])}}
  else if(ev==='serpents'){for(let k=0;k<2;k++){const p=spawnPos(420);mkEnemy('serpent',p[0],p[1])}}
  else if(ev==='phalanx'){const p=spawnPos(420),n=3+Math.min(3,dc),a=Math.atan2(P.y-p[1],P.x-p[0]);for(let k=0;k<n;k++){const off=(k-(n-1)/2)*46;mkEnemy('phalanx',p[0]-Math.sin(a)*off,p[1]+Math.cos(a)*off,{spawn:0.8})}}
  else if(ev==='heavy'){const n=(RUSH.on&&RUSH.mix?dl>=8:lvl>=4)?2:1;for(let k=0;k<n;k++){if(countType('juggernaut')>=3)break;const p=spawnPos(420);mkEnemy('juggernaut',p[0],p[1],{spawn:0.9});for(let m=0;m<4;m++)mkEnemy('mini',p[0]+rand(-60,60),p[1]+rand(-60,60),{noShield:true})}}
  else if(ev==='well'){if(countType('singularity')<3){const p=spawnPos(400);mkEnemy('singularity',p[0],p[1])}}
}
// A sector no longer runs on a clock. The director releases a set number of enemies (the quota),
// at the same pace and with the same random types, places and events as before. Once they are all
// out it stops, and the sector ends when the field is clear: nothing is taken away mid-fight.
//   QUOTA        enemies per sector (about what the old timers released); survival waves roll their own (rush.js)
//   +15% per loop, since each loop also spawns faster
//   CLEAN_MAX    if stragglers survive this long after the last spawn, the sector moves on anyway
//   LULL_AT      once everything is out and this few remain, the music fades away (LULL_FADE seconds)
const QUOTA=[135,180,190,210,270], CLEAN_MAX=25, LULL_AT=5, LULL_FADE=3;
let quota=1,spawned=0,cleanT=0,dirOn=false,lull=false;
function waveBegin(){spawned=0;cleanT=0;lull=false;quota=RUSH.on&&RUSH.mix?RUSH.mix.quota:Math.round(QUOTA[lvl]*Math.min(2,1+0.15*loop))}
const waveOut=()=>spawned>=quota;                                        // everything has been released
function waveLeft(){let n=0;for(const e of enemies)if(!e.dead)n++;return n}
// share of the sector dealt with, for the HUD bar: released enemies that are no longer alive
function waveProgress(){let alive=0;for(const e of enemies)if(e.q&&!e.dead)alive++;return clamp((spawned-alive)/Math.max(quota,spawned),0,1)}
// true once the sector is over: all released and all destroyed (or the stragglers have had long enough)
function waveDone(dt){
  if(!waveOut())return false;
  const left=waveLeft();
  if(!lull&&left<=LULL_AT){lull=true;if(musCur)musStop(LULL_FADE)}   // the last few: let the music drain away
  if(left===0)return true;
  cleanT+=dt; return cleanT>CLEAN_MAX;
}
function director(dt){
  const L=stage(),p=clamp(spawned/quota,0,1); if(waveOut()||enemies.length>150)return;
  if(waveLeft()===0){trickleT=Math.min(trickleT,0.35);eventT=Math.min(eventT,1.2)}   // field cleared early: bring the next group forward
  dirOn=true;
  trickleT-=dt; if(trickleT<=0){trickleT=lerp(L.trickle[0],L.trickle[1],p)*rand(0.7,1.3)*Math.pow(0.85,loop);spawnSingle(pickType())}
  eventT-=dt; if(eventT<=0){eventT=lerp(L.evInt[0],L.evInt[1],p)*rand(0.85,1.15)*Math.pow(0.9,loop);runEvent()}
  dirOn=false;
}
