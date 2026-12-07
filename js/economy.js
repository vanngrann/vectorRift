// Vector Rift · Economy: shard drops, the charge bar and upgrade numbers.
'use strict';

// ---------------------------------------------------------------- settings
const ECON={
  // which drop class each enemy belongs to
  classes:{
    drifter:'regular',chaser:'regular',evader:'regular',dart:'regular',mini:'regular',spark:'regular',mine:'regular',
    splitter:'elite',serpent:'elite',phalanx:'elite',
    juggernaut:'heavy',singularity:'heavy',prismlet:'heavy',
  },
  regularChance:0.65,    // chance a regular enemy drops a shard
  regularValue:1,        // that shard's value
  eliteValue:3,          // elites always drop a crystal worth this
  heavyValue:8,          // heavies always drop a gem worth this
  shieldedBonus:1,       // a shielded enemy adds this to whatever it drops
  guardianReward:12,     // paid out when a guardian dies...
  guardianGems:10,       // ...split across this many gems that fly to you
  multiplierPerPickup:1, // every pickup adds this to the multiplier, whatever its value
  pickupRadius:24,       // how close a shard has to get to be collected
  // looks and behaviour by size: value at or above `min`
  sizes:[
    {min:6,name:'gem',    life:12,size:11,pull:1.6,col:YE},
    {min:2,name:'crystal',life:9, size:8, pull:1.3,col:CY},
    {min:0,name:'shard',  life:7, size:6, pull:1.0,col:SHD},
  ],
};

// Upgrade numbers, indexed by tier (tier 0 = not taken). The cards themselves live in draft.js.
const SPREAD_N=[1,2,3,5], SPREAD_FAN=[0,0.075,0.085,0.1];
const PIERCE_N=[0,1,2,3];
const BOUNCE_N=[0,1,2];
const ENGINE_MUL=[1,1.08,1.16,1.25];
const MAGNET_R=[150,220,300,400];
const dmgMul=t=>1+0.2*t;
const fireMul=t=>Math.pow(0.9,t);
const valueMul=t=>1+0.15*t;

// ---------------------------------------------------------------- run state
// Shards fill a charge bar. Each full bar banks one card pick, dealt after the sector's guardian falls.
const RUN={xp:0,level:0,need:20,pending:0,tiers:{},ship:'vector',scoreMul:1,noExtra:false};
const xpNeed=l=>20+l*8;
function econReset(){
  RUN.xp=0;RUN.level=0;RUN.need=xpNeed(0);RUN.pending=0;RUN.tiers={};RUN.scoreMul=1;RUN.noExtra=false;
}
econReset();
const tier=id=>RUN.tiers[id]||0;

function econGain(v){
  RUN.xp+=v*valueMul(tier('value'));
  while(RUN.xp>=RUN.need){RUN.xp-=RUN.need;RUN.level++;RUN.need=xpNeed(RUN.level);RUN.pending++}
}
function shardSize(v){for(const s of ECON.sizes)if(v>=s.min)return s;return ECON.sizes[ECON.sizes.length-1]}
function spawnShard(x,y,v,o){
  const sz=shardSize(v),a=rand(0,TAU),s=rand(60,180)*(sz.name==='gem'?0.7:1);
  shards.push(Object.assign({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:sz.life,ml:sz.life,a:rand(0,TAU),v,sz},o));
}
// called when an enemy dies to the player
function econDrop(e){
  const cls=ECON.classes[e.type]||'regular';
  let v=cls==='regular'?(Math.random()<ECON.regularChance?ECON.regularValue:0):cls==='elite'?ECON.eliteValue:ECON.heavyValue;
  if(e.shMax)v+=ECON.shieldedBonus;
  if(v>0)spawnShard(e.x,e.y,v);
}
function econGuardianPayout(x,y){
  const n=ECON.guardianGems,v=ECON.guardianReward/n;
  for(let i=0;i<n;i++){const a=i*TAU/n;spawnShard(x+Math.cos(a)*40,y+Math.sin(a)*40,v,{magnet:true,vx:Math.cos(a)*420,vy:Math.sin(a)*420})}
}
function collectShard(s){
  mult+=ECON.multiplierPerPickup; econGain(s.v); sfx.shard();
  if(s.v>=ECON.eliteValue)playKey('shard_big',()=>{osc('sine',1320,1980,0.09,0.05);osc('triangle',2640,2640,0.12,0.02,null,0.04)});
}
// any shards still flying when the sector ends are banked
function econSweep(){for(const s of shards)econGain(s.v);shards.length=0}

// ---------------------------------------------------------------- weapon numbers used by fire()
function gunStats(){
  const t=RUN.tiers;
  let n=SPREAD_N[tier('spread')],fan=SPREAD_FAN[tier('spread')];
  if(P.weapon==='spread'){n+=2;fan=Math.max(fan,0.08)*1.3}
  let rate=0.085*fireMul(tier('firerate'))*(RUN.fireMul||1); if(P.weapon==='rapid')rate*=0.55;
  const nova=P.novaT>0; if(nova){n=Math.max(n,3)+2;fan=Math.max(fan,0.085);rate*=0.6}   // Nova: wider, faster, piercing, ricocheting
  return{n,fan,rate,dmg:2*dmgMul(tier('damage')),pierce:PIERCE_N[tier('pierce')]+(P.pierceT>0||nova?2:0),bounce:BOUNCE_N[tier('bounce')]+(P.bounceT>0||nova?2:0),shieldPass:tier('pierce')>=3};
}
