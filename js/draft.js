// Vector Rift · The draft: between sectors, the guardian's cards and then one pick per charge
// bar you filled. Three cards each time, keep one. Also holds the ship frames chosen on the title screen.
'use strict';

// ---------------------------------------------------------------- cards
// max: tiers available · w: how often it shows up · rare: guardian drafts only until owned
// once: no tiers, can be taken any number of times
const CARDS=[
  {id:'damage',  name:'Damage',   col:'#ffe94a',max:5,w:3,  icon:'M13 2 5 13h6l-1 9 8-11h-6z'},
  {id:'firerate',name:'Fire rate',col:'#ffe94a',max:5,w:3,  icon:'M4 6l5 6-5 6M10 6l5 6-5 6M16 6l5 6-5 6'},
  {id:'spread',  name:'Spread',   col:'#ffe94a',max:3,w:2,  icon:'M4 12 20 4M4 12h17M4 12l16 8'},
  {id:'pierce',  name:'Pierce',   col:'#ff7ab8',max:3,w:2,  icon:'M3 12h18M16 7l5 5-5 5M10 5v14'},
  {id:'bounce',  name:'Ricochet', col:'#7dffd8',max:2,w:1.5,icon:'M3 17 9 6l6 12 6-11'},
  {id:'engine',  name:'Engine',   col:'#ff9a2e',max:3,w:2,  icon:'M14 12 4 6l3 6-3 6zM17 8v8M21 10v4'},
  {id:'magnet',  name:'Magnet',   col:'#c8ff5a',max:3,w:2,  icon:'M6 4v8a6 6 0 0 0 12 0V4M3.5 4h5M15.5 4h5'},
  {id:'value',   name:'Yield',    col:'#c8ff5a',max:3,w:1.5,icon:'M12 3l8 9-8 9-8-9zM12 9v6M9 12h6'},
  {id:'ally',    name:'Wingman',  col:'#3ff3ff',max:5,w:2,rare:true,icon:'M3 18 8 6l5 12-5-3zM14 14l3.5-8 3.5 8-3.5-2z'},
  {id:'aegis',   name:'Aegis',    col:'#4a8bff',max:4,w:2,rare:true,icon:'M12 3l8 4.5v9L12 21l-8-4.5v-9z'},
  {id:'missiles',name:'Missiles', col:'#6dff6a',max:4,w:2,rare:true,icon:'M4 20 14 10M14 10l-1 5M14 10l-5 1M19 5m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0'},
  {id:'dash',    name:'Dash',     col:'#ff3fd2',max:4,w:2,rare:true,key:'Shift',icon:'M21 12l-8-4 2 4-2 4zM3 8h7M2 12h9M3 16h7'},
  {id:'rear',    name:'Tail gun', col:'#ff9a2e',max:4,w:2,rare:true,icon:'M21 12l-8-5 2 5-2 5zM10 12H3M9 8H5M9 16H5'},
  {id:'bomb',    name:'Bomb',     col:'#ff9a2e',once:true,w:0.8,icon:'M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0',take(){bombs++}},
  {id:'hole',    name:'Singularity',col:'#a66bff',once:true,w:0.8,icon:'M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M21 12a9 9 0 1 1-4-7.5',take(){P.bh=Math.min(5,P.bh+1)}},
  {id:'life',    name:'Hull',     col:'#6dff6a',once:true,w:0,rare:true,icon:'M12 3l7 17-7-4-7 4z',take(){lives++}},
];
const CARD=Object.fromEntries(CARDS.map(c=>[c.id,c]));
const iconSvg=c=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+c.icon+'"/></svg>';
const pipsHtml=(c,t)=>c.once?'':'<span class="pips">'+Array.from({length:c.max},(_,i)=>'<i'+(i<t?' class="on"':'')+'></i>').join('')+'</span>';

function weighted(pool,n){
  const out=[],src=pool.slice();
  while(out.length<n&&src.length){
    let tot=0;for(const c of src)tot+=c.w||1;let r=Math.random()*tot,i=0;
    for(;i<src.length-1;i++){r-=src[i].w||1;if(r<=0)break}
    out.push(src.splice(i,1)[0]);
  }
  return out;
}
// level-up: upgrades for what you own. guardian: new powers first, then the usual pool.
function rollDraft(kind){
  const open=c=>c.once||tier(c.id)<c.max;
  const normal=CARDS.filter(c=>open(c)&&(c.w||0)>0&&(!c.rare||tier(c.id)>0));
  if(kind!=='boss')return weighted(normal,3);
  const fresh=CARDS.filter(c=>c.rare&&open(c)&&(c.once?!RUN.noExtra:tier(c.id)===0));
  const picks=weighted(fresh.map(c=>Object.assign({},c,{w:c.id==='life'?0.6:2})),3).map(c=>CARD[c.id]);
  if(picks.length<3)picks.push(...weighted(normal.filter(c=>!picks.includes(c)),3-picks.length));
  return picks;
}

// ---------------------------------------------------------------- the overlay
let drafting=false,draftKind='level',draftCards=[],draftSel=1,draftLock=0,draftDone=null;
function openDraft(kind,done){
  draftCards=DAILY.on?seeded(dailyRng('draft'+(DAILY.picks++)),()=>rollDraft(kind)):rollDraft(kind); if(!draftCards.length){if(kind!=='boss')RUN.pending=0;done&&done();return}
  drafting=true;draftKind=kind;draftDone=done||null;draftSel=Math.min(1,draftCards.length-1);draftLock=performance.now()+(kind==='boss'?500:240);
  for(const k in keys)keys[k]=false;mouse.down=false;sticks.move=sticks.aim=null;
  if(beamLoop){try{beamLoop.stop()}catch(e){}beamLoop=null}
  const el=$('draft'),row=$('draftRow');el.className='draft '+kind;row.innerHTML='';
  draftCards.forEach((c,i)=>{
    const t=tier(c.id),b=document.createElement('button');
    b.className='card'+(c.rare&&t===0&&!c.once?' new':'');b.style.setProperty('--g',c.col);b.style.setProperty('--i',i);
    b.setAttribute('aria-label',c.name+(c.once?'':', tier '+(t+1)+' of '+c.max));
    b.innerHTML='<span class="card-icon">'+iconSvg(c)+'</span><span class="card-name">'+c.name+'</span>'+pipsHtml(c,t+1)
      +(c.key&&t===0?'<kbd class="desk-note">'+c.key+'</kbd>':'')+'<span class="card-key desk-note">'+(i+1)+'</span>';
    b.addEventListener('click',()=>pickCard(i));
    b.addEventListener('pointerenter',()=>draftFocus(i));
    row.appendChild(b);
  });
  let left=$('draftLeft');if(!left){left=document.createElement('div');left.id='draftLeft';left.className='draft-left';left.setAttribute('aria-hidden','true');el.insertBefore(left,row)}
  left.innerHTML='<i></i>'.repeat(Math.min(12,RUN.pending+(kind==='boss'?1:0)));
  el.hidden=false;document.body.classList.remove('playing');draftFocus(draftSel);
  playKey('draft_open',()=>{osc('sine',392,784,0.3,0.05);[0,4,7].forEach((n,i)=>osc('triangle',784*Math.pow(2,n/12),0,0.25,0.035,null,0.08+i*0.06))});
}
function closeDraft(){drafting=false;draftDone=null;$('draft').hidden=true}
function draftFocus(i){draftSel=clamp(i,0,draftCards.length-1);[...$('draftRow').children].forEach((b,k)=>b.classList.toggle('sel',k===draftSel))}
function pickCard(i){
  if(!drafting||performance.now()<draftLock)return; const c=draftCards[i]; if(!c)return;
  if(c.once)c.take(); else RUN.tiers[c.id]=tier(c.id)+1; achPick(c);
  if(c.id==='aegis'&&tier('aegis')===1){P.shieldT=Math.max(P.shieldT,1);P.aegisT=pval('shield','recharge')}
  playKey('draft_pick',()=>{[0,7,12,19].forEach((n,k)=>osc('triangle',660*Math.pow(2,n/12),0,0.18,0.06,null,k*0.045));osc('sine',1320,2640,0.25,0.03,null,0.12)});
  const ci=COL.indexOf(c.col);burst(P.x,P.y,ci<0?YE:ci,50,460,0.7);addRing(P.x,P.y,ci<0?YE:ci,150,0.5,3);drop(P.x,P.y,-14,60);
  drafting=false;$('draft').hidden=true;
  if(draftKind==='level')RUN.pending=Math.max(0,RUN.pending-1);
  const d=draftDone;draftDone=null;if(d)d();
}
window.addEventListener('keydown',e=>{
  if(!drafting)return; e.preventDefault();e.stopImmediatePropagation(); if(e.repeat)return;
  const n={Digit1:0,Digit2:1,Digit3:2,Numpad1:0,Numpad2:1,Numpad3:2}[e.code];
  if(n!=null)pickCard(n);
  else if(e.code==='ArrowLeft'||e.code==='KeyA')draftFocus(draftSel-1);
  else if(e.code==='ArrowRight'||e.code==='KeyD')draftFocus(draftSel+1);
  else if(e.code==='Enter'||e.code==='Space'||e.code==='NumpadEnter')pickCard(draftSel);
},true);
window.addEventListener('keyup',e=>{if(drafting)e.stopImmediatePropagation()},true);

// ---------------------------------------------------------------- ship frames
// need: deepest sector you must have reached to fly it
const SHIPS=[
  {id:'vector',name:'Vector',need:1,lives:3,start:{}},
  {id:'lance', name:'Lance', need:2,lives:3,start:{pierce:2,damage:1},fire:1.3},
  {id:'swarm', name:'Swarm', need:4,lives:2,start:{ally:2,missiles:1}},
  {id:'glass', name:'Glass', need:6,lives:1,start:{damage:2,firerate:2,engine:1},score:2,noExtra:true},
];
const SHIP_PATH={
  vector:[17,0,-10,-13,-4,-4,-9,0,-4,4,-10,13],
  lance:[21,0,-6,-7,-12,-12,-8,0,-12,12,-6,7],
  swarm:[14,0,2,-8,-10,-14,-5,-3,-10,0,-5,3,-10,14,2,8],
  glass:[18,0,0,-6,-10,-15,-6,0,-10,15,0,6],
};
let shipSel=store.get('ship','vector'), bestDepth=Math.max(1,store.get('depth',0)||unlocked);
const shipOpen=s=>bestDepth>=s.need;
if(!SHIPS.some(s=>s.id===shipSel&&shipOpen(s)))shipSel='vector';
const curShip=()=>SHIPS.find(s=>s.id===shipSel)||SHIPS[0];
function shipSvg(id){const p=SHIP_PATH[id];let d='';for(let i=0;i<p.length;i+=2)d+=(i?'L':'M')+(-p[i+1]).toFixed(1)+' '+(-p[i]).toFixed(1);return '<svg viewBox="-20 -24 40 44" aria-hidden="true"><path d="'+d+'Z"/></svg>'}
function applyShip(){
  const s=curShip(); RUN.ship=s.id; lives=s.lives; RUN.scoreMul=s.score||1; RUN.noExtra=!!s.noExtra; RUN.fireMul=s.fire||1;
  for(const k in s.start)RUN.tiers[k]=s.start[k];
  if(tier('aegis')>0){P.shieldT=1}
}
function buildShips(){
  const wrap=$('ships'); wrap.innerHTML='';
  SHIPS.forEach(s=>{
    const ok=shipOpen(s),b=document.createElement('button');
    b.className='ship'+(s.id===shipSel?' sel':'');b.disabled=!ok;b.setAttribute('aria-label',s.name+(ok?'':', locked: reach sector '+s.need));
    b.innerHTML=shipSvg(s.id)+'<span class="ship-name">'+(ok?s.name:'')+'</span>'
      +(ok?'<span class="ship-kit">'+'<i class="pip-life"></i>'.repeat(s.lives)+Object.keys(s.start).map(k=>'<span style="--g:'+CARD[k].col+'">'+iconSvg(CARD[k])+'</span>').join('')+(s.score?'<b>×'+s.score+'</b>':'')+'</span>'
          :'<span class="ship-lock"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1 11 6 6 11 1 6Z"/></svg>'+String(s.need).padStart(2,'0')+'</span>');
    b.addEventListener('click',e=>{e.stopPropagation();ensureAudio();if(shipSel!==s.id){shipSel=s.id;store.set('ship',shipSel);buildShips()}});
    wrap.appendChild(b);
  });
}
function cycleShip(d){const open=SHIPS.filter(shipOpen),i=open.findIndex(s=>s.id===shipSel);shipSel=open[(i+d+open.length)%open.length].id;store.set('ship',shipSel);buildShips();sfx.ui_select()}
// the run's build as a row of icons (game over screen)
function buildRow(){
  return CARDS.filter(c=>!c.once&&tier(c.id)>0).map(c=>'<span class="chip" style="--g:'+c.col+'">'+iconSvg(c)+pipsHtml(c,tier(c.id))+'</span>').join('');
}
