// Vector Rift · Achievements, lifetime stats and the screen that lists them.
// Unlocking every achievement awards Completionist, which opens Boss Rush on the title screen.
'use strict';

// 24×24 stroke glyphs for the guardians, shared with the Boss Rush menu
const BOSS_GLYPH={
  warden:'M12 2l8.7 5v10L12 22l-8.7-5V7zM7 12q5-5 10 0q-5 5-10 0zM12 10.5v3',
  hive:'M12 3l3.5 2v4L12 11 8.5 9V5zM8.5 12l3.5 2v4l-3.5 2L5 18v-4zM15.5 12l3.5 2v4l-3.5 2-3.5-2v-4z',
  coil:'M3 19c4 0 4-7 8-7s4-7 8-7M19 5l2-2M19 5l3 1M3 19l-1 2',
  prism:'M12 3l9 16H3zM12 10l3.5 6h-7zM12 3V0M21 19l2 2M3 19l-2 2',
  null:'M12 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M8.5 12q3.5-3 7 0q-3.5 3-7 0zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M5 19l2-2',
};
const ICON={
  depth:'M12 2l10 10-10 10L2 12zM12 7l5 5-5 5-5-5z',
  abyss:'M12 2l10 10-10 10L2 12zM12 6l6 6-6 6-6-6zM12 10l2 2-2 2-2-2z',
  score:'M12 3l2.6 6 6.4.6-4.8 4.3 1.4 6.3L12 17l-5.6 3.2 1.4-6.3L3 9.6l6.4-.6z',
  mult:'M5 5l14 14M19 5 5 19M3 12h3M18 12h3',
  kills:'M12 2v6M12 16v6M2 12h6M16 12h6M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
  skull:'M6 16a8 8 0 1 1 12 0v4H6zM9 12m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0M15 12m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0M10 20v-2M14 20v-2',
  shield:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5',
  eye:'M2 12q10-10 20 0q-10 10-20 0zM12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  bolt:'M13 2 5 13h6l-1 9 8-11h-6z',
  nobomb:'M12 13m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M15 6l3-3M4 22 20 4',
  wind:'M20 12a8 8 0 1 1-2.3-5.6M20 3v5h-5',
  bars:'M5 21v-6M10 21v-10M15 21V7M20 21V3',
  arsenal:'M7 3l4 4-4 4-4-4zM17 3l4 4-4 4-4-4zM7 13l4 4-4 4-4-4zM17 13l4 4-4 4-4-4z',
  cards:'M7 4h10v16H7zM4 7v10M20 7v10',
  bomb:'M12 13m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 13m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M16 7l3-3M19 4l2 1',
  hole:'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M21 12a9 9 0 1 1-4-7.5M17 12a5 5 0 1 1-2-4',
  glass:'M12 2 7 12l5 10 5-10zM12 2v20M7 12h10',
  ships:'M6 20 9 9l3 11-3-2zM15 20l3-11 3 11-3-2zM10.5 7 12 2l1.5 5',
  clock:'M12 7v5l3 3M12 3a9 9 0 1 0 .01 0',
  crown:'M3 18h18L19 7l-4 5-3-7-3 7-4-5zM3 21h18',
  arena:'M4 4l10 10M4 4v4M4 4h4M20 4 10 14M20 4v4M20 4h-4M7 17l-3 3M17 17l3 3M9 15l-2 2M15 15l2 2',
  trophy:'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8M9 18h6',
};

// ---------------------------------------------------------------- lifetime stats and per-sector counters
const STATS=Object.assign({kills:0,ships:[]},store.get('stats',{})||{});
function saveStats(){store.set('stats',STATS)}
const SEC={deaths:0,bombs:0};

// ---------------------------------------------------------------- the list
// prog: optional [current, target] shown as a bar on locked tiles
const ACH=[
  {id:'warden',  name:'Perimeter Breached',desc:'Defeat the Warden',             col:'#3ff3ff',g:BOSS_GLYPH.warden},
  {id:'hive',    name:'Hive Mind',        desc:'Defeat the Hive',                col:'#6dff6a',g:BOSS_GLYPH.hive},
  {id:'coil',    name:'Serpent Slayer',   desc:'Defeat the Coil',                col:'#ff3fd2',g:BOSS_GLYPH.coil},
  {id:'prism',   name:'Shattered Light',  desc:'Defeat the Prism',               col:'#ff9a2e',g:BOSS_GLYPH.prism},
  {id:'null',    name:'Event Horizon',    desc:'Defeat the Null',                col:'#c49bff',g:BOSS_GLYPH.null},
  {id:'witness', name:'Final Form',       desc:'Force the Null into its last form',col:'#ff4057',g:ICON.eye},
  {id:'deep',    name:'Deep Rift',        desc:'Reach depth 10',                 col:'#4a8bff',g:ICON.depth},
  {id:'abyss',   name:'Abyss',            desc:'Reach depth 15',                 col:'#a66bff',g:ICON.abyss},
  {id:'s100k',   name:'Six Figures',      desc:'Score 100,000 in one run',       col:'#ffe94a',g:ICON.score},
  {id:'s1m',     name:'Millionaire',      desc:'Score 1,000,000 in one run',     col:'#ffb03a',g:ICON.score},
  {id:'chain',   name:'Chain Reaction',   desc:'Reach a ×100 multiplier',        col:'#c8ff5a',g:ICON.mult},
  {id:'k1000',   name:'Thousand Cuts',    desc:'Destroy 1,000 enemies',          col:'#ff7ab8',g:ICON.kills,prog:()=>[STATS.kills,1000]},
  {id:'k10000',  name:'Rift Sweeper',     desc:'Destroy 10,000 enemies',         col:'#ff4057',g:ICON.skull,prog:()=>[STATS.kills,10000]},
  {id:'flawless',name:'Untouched',        desc:'Clear a sector without losing a life',col:'#6dff6a',g:ICON.shield},
  {id:'perfect', name:'Perfect Duel',     desc:'Beat a 3+ bar guardian without dying to it',col:'#3ff3ff',g:ICON.eye},
  {id:'blitz',   name:'Blitz',            desc:'Beat a 3+ bar guardian in under 40 s',col:'#ffe94a',g:ICON.bolt},
  {id:'steady',  name:'Steady Hands',     desc:'Clear sector 03 or deeper without a bomb',col:'#ff9a2e',g:ICON.nobomb},
  {id:'second',  name:'Second Wind',      desc:'Clear a sector after a continue',col:'#7dffd8',g:ICON.wind},
  {id:'maxed',   name:'Overclocked',      desc:'Max out an upgrade',             col:'#ffe94a',g:ICON.bars},
  {id:'arsenal', name:'Arsenal',          desc:'Own all five guardian powers in one run',col:'#6dff6a',g:ICON.arsenal},
  {id:'collector',name:'Collector',       desc:'Take 20 cards in one run',       col:'#c8ff5a',g:ICON.cards},
  {id:'carpet',  name:'Carpet Bomb',      desc:'Destroy 25 enemies with one bomb',col:'#ff9a2e',g:ICON.bomb},
  {id:'spaghetti',name:'Spaghettification',desc:'Destroy 15 enemies with one singularity',col:'#a66bff',g:ICON.hole},
  {id:'glass',   name:'Glass Cannon',     desc:'Defeat the Coil flying Glass',   col:'#e9f7ff',g:ICON.glass},
  {id:'hangar',  name:'Hangar',           desc:'Defeat a guardian with every ship',col:'#3ff3ff',g:ICON.ships,prog:()=>[STATS.ships.length,SHIPS.length]},
  {id:'regular', name:'Regular',          desc:'Play 25 runs',                   col:'#8494bd',g:ICON.clock,prog:()=>[runs,25]},
  {id:'complete',name:'Completionist',    desc:'Unlock every other achievement', col:'#ffb03a',g:ICON.crown,reward:'Boss Rush'},
];
const ACH_BY=Object.fromEntries(ACH.map(a=>[a.id,a]));
const achGot=new Set((store.get('ach',[])||[]).filter(id=>ACH_BY[id]));
const rushOpen=()=>achGot.has('complete');
const glyph=(d,cls)=>'<svg viewBox="0 0 24 24" aria-hidden="true"'+(cls?' class="'+cls+'"':'')+'><path d="'+d+'"/></svg>';

function ach(id,quiet){
  if(achGot.has(id)||!ACH_BY[id])return;
  achGot.add(id); store.set('ach',[...achGot]);
  if(!quiet){toast(ACH_BY[id]);playKey('ach_unlock',()=>{[0,4,7,12].forEach((n,k)=>osc('triangle',880*Math.pow(2,n/12),0,0.22,0.05,null,k*0.07));osc('sine',1760,3520,0.4,0.025,null,0.28)})}
  if(id!=='complete'&&ACH.every(a=>a.id==='complete'||achGot.has(a.id)))setTimeout(()=>{ach('complete',quiet);if(!quiet)setTimeout(()=>toast({name:'Boss Rush',col:'#ff4057',g:ICON.crown},true),1500)},quiet?0:1600);
  titleExtras(); perkCheck(quiet);
}

// ---------------------------------------------------------------- hooks called from the game
function achTick(){
  if(RUSH.on)return;
  if(score>=1e5)ach('s100k'); if(score>=1e6)ach('s1m'); if(mult>=100)ach('chain');
  for(const B of bossList())if(B.kind==='null'&&B.tier>=4)ach('witness');
}
function achBoss(b){
  if(RUSH.on)return;
  ach(b.kind);
  if(b.kind==='coil'&&RUN.ship==='glass')ach('glass');
  if(!STATS.ships.includes(RUN.ship)){STATS.ships.push(RUN.ship);saveStats()}
  if(STATS.ships.length>=SHIPS.length)ach('hangar');
  if(b.tiers>=3&&b.deaths===0)ach('perfect');
  if(b.tiers>=3&&uiTime-b.born-b.enterMax-(b.tiers-1)*XF.end<40)ach('blitz');
}
function achSector(){
  if(SEC.deaths===0)ach('flawless'); if(lvl>=2&&SEC.bombs===0)ach('steady'); if(contUsed>0)ach('second'); saveStats();
}
function achDepth(){const d=depthNow();if(d>=10)ach('deep');if(d>=15)ach('abyss')}
function achPick(c){
  if(RUSH.on)return;
  RUN.picks=(RUN.picks||0)+1; if(RUN.picks>=20)ach('collector');
  if(!c.once&&tier(c.id)>=c.max)ach('maxed');
  if(['aegis','missiles','dash','rear','ally'].every(id=>tier(id)>0))ach('arsenal');
}
function achKill(){STATS.kills++;if(STATS.kills===2500)perkCheck();if(STATS.kills>=1000)ach('k1000');if(STATS.kills>=10000)ach('k10000')}
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveStats()});

// ---------------------------------------------------------------- unlock toasts (never pause play)
function toast(a,big){
  const el=document.createElement('div'); el.className='toast'+(big?' big':''); el.style.setProperty('--g',a.col);
  el.innerHTML=glyph(a.g)+'<span>'+a.name+'</span>'; $('toasts').appendChild(el);
  setTimeout(()=>el.classList.add('out'),big?3600:2700); setTimeout(()=>el.remove(),big?4100:3200);
}

// ---------------------------------------------------------------- the screen (title and pause)
let achFrom='title';
function openAch(from){
  achFrom=from; const n=achGot.size;
  $('achCount').textContent=n+' / '+ACH.length; $('achBar').style.width=(n/ACH.length*100)+'%';
  $('achGrid').innerHTML=ACH.map(a=>{
    const got=achGot.has(a.id),p=!got&&a.prog?a.prog():null;
    return '<div class="ach'+(got?' got':'')+(a.id==='complete'?' crown':'')+'" style="--g:'+a.col+'" role="listitem">'
      +glyph(a.g)+'<span class="ach-name">'+a.name+'</span><span class="ach-desc">'+a.desc+'</span>'
      +(p?'<span class="ach-prog"><i style="width:'+Math.min(100,p[0]/p[1]*100)+'%"></i></span>':'')
      +(a.reward?'<span class="ach-reward">'+glyph(ICON.crown)+(got?a.reward:'???')+'</span>':'')+'</div>';
  }).join('');
  showScreen('achs'); setTimeout(()=>{try{$('btnAchBack').focus({preventScroll:true})}catch(e){}},30);
}
function closeAch(){showScreen(achFrom);if(achFrom==='title')titleExtras()}
function titleExtras(){
  const m=$('achMini'); if(m)m.textContent=achGot.size+'/'+ACH.length;
  const r=$('btnRush'); if(r)r.hidden=!arenaOpen();
  // the first time the Arena is available, say so once
  if(arenaOpen()&&!store.get('arenaSeen',false)){store.set('arenaSeen',true);setTimeout(()=>toast({name:'Arena unlocked',col:'#ff4057',g:ICON.arena},true),1200)}
}
$('btnAch').onclick=e=>{e.stopPropagation();openAch('title')};
$('btnPauseAch').onclick=()=>openAch('pause');
$('btnAchBack').onclick=closeAch;

// sub-screens (achievements, boss rush) swallow game keys; Escape goes back
const subOpen=()=>!$('achs').hidden||!$('rush').hidden||!$('opts').hidden;
function subBack(){if(!$('achs').hidden)closeAch();else if(!$('rush').hidden)closeRush();else if(!$('opts').hidden)closeOpts()}
window.addEventListener('keydown',e=>{
  if(!subOpen()||drafting)return; e.stopImmediatePropagation();
  if(e.code==='Escape'||e.code==='Backspace'){e.preventDefault();subBack()}
},true);

// ---------------------------------------------------------------- hidden rewards
// Never listed anywhere in the game: each one simply turns up, with a small white toast, once its
// condition is met, and stays for good. Cosmetics follow the achievement count; the rest reward time played.
ICON.spark='M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z';
const PERKS=[
  {id:'afterglow',name:'Afterglow',      when:()=>achGot.size>=8},             // a light trail behind the ship
  {id:'gilded',   name:'Gilded Hull',    when:()=>achGot.size>=16},            // gold hull and trail
  {id:'prismatic',name:'Prismatic Hull', when:()=>achGot.has('complete')},     // colour-cycling hull, trail and shots
  {id:'nova',     name:'Nova',           when:()=>achGot.has('null')},         // a rare new pickup joins the drop table
  {id:'wingpair', name:'Wing Pair',      when:()=>STATS.kills>=2500},          // the Wingman card brings two
  {id:'veteran',  name:'Veteran’s Kit',when:()=>runs>=25},                // every run starts with a spare bomb and singularity
];
const perkGot=new Set(store.get('perks',[])||[]);
const perk=id=>perkGot.has(id);
function perkCheck(quiet){
  let n=0;
  for(const p of PERKS){if(perkGot.has(p.id)||!p.when())continue;perkGot.add(p.id);
    if(!quiet){const d=1900+900*n++;setTimeout(()=>{toast({name:p.name,col:'#ffffff',g:ICON.spark});if(Snd.ac&&Snd.ac.state==='running')playKey('perk_unlock',()=>{[0,7,12,19,24].forEach((s,k)=>osc('sine',660*Math.pow(2,s/12),0,0.5,0.035,null,k*0.09))})},d)}}
  if(n||quiet)store.set('perks',[...perkGot]);
  PUK.nova.w=perk('nova')?0.5:0;
}
function perkStart(){perkCheck();if(perk('veteran')){bombs++;P.bh=Math.min(5,P.bh+1)}}
// 36 hues for the prismatic hull and Nova shots, built once
const HUES=Array.from({length:36},(_,i)=>'hsl('+i*10+',100%,64%)');
// the look of the player's ship: plain, gilded or prismatic
function hullLook(){
  if(perk('prismatic')){const h=HUES[Math.floor(uiTime*14)%36];return{hull:h,core:'#ffffff',echo:h}}
  if(perk('gilded'))return{hull:'#ffe9a8',core:'#ffb03a',echo:'#ffb03a'};
  return{hull:COL[WH],core:COL[CY],echo:COL[CY]};
}
// Afterglow: a short fading ribbon along the ship's recent path
const glow=[];
function drawAfterglow(col){
  if(!perk('afterglow'))return;
  const l=glow[glow.length-1]; if(l&&d2(l.x,l.y,P.x,P.y)>200*200)glow.length=0;
  if(!l||d2(l.x,l.y,P.x,P.y)>36){glow.push({x:P.x,y:P.y});if(glow.length>16)glow.shift()}
  ctx.strokeStyle=col;ctx.lineCap='round';
  for(let i=1;i<glow.length;i++){const k=i/glow.length;ctx.globalAlpha=0.32*k;ctx.lineWidth=1.5+4*k;ctx.beginPath();ctx.moveTo(glow[i-1].x,glow[i-1].y);ctx.lineTo(glow[i].x,glow[i].y);ctx.stroke()}
  ctx.globalAlpha=1;
}
perkCheck();   // anything already earned before this update turns up on the title screen

// testing aid, from the browser console: VR_unlockAll() grants every achievement, VR_resetAch() clears them
window.VR_unlockAll=()=>{for(const a of ACH)ach(a.id,true)};
window.VR_resetAch=()=>{store.set('arenaSeen',false);perkGot.clear();store.set('perks',[]);PUK.nova.w=0;achGot.clear();store.set('ach',[]);STATS.kills=0;STATS.ships=[];saveStats();titleExtras()};
