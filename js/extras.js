// Vector Rift · Extras: the settings panel, controller rumble, the daily run and "destroyed by".
'use strict';

// ---------------------------------------------------------------- settings
// music / sfx / shake: 0..1 · dim: tone down full-screen flashes · rumble: controller vibration
const OPT=Object.assign({music:1,sfx:1,shake:1,dim:false,rumble:true},store.get('opts',{})||{});
function applyOpts(){
  if(Snd.sfx)Snd.sfx.gain.value=0.9*OPT.sfx;
  if(Snd.mus)Snd.mus.gain.value=MUSIC_LEVEL*OPT.music;
}
const OPT_ROWS=[
  {id:'music', label:'Music',  type:'range'},
  {id:'sfx',   label:'Effects',type:'range'},
  {id:'shake', label:'Shake',  type:'range'},
  {id:'dim',   label:'Flashes',type:'pick',vals:[[false,'Full'],[true,'Reduced']]},
  {id:'rumble',label:'Rumble', type:'pick',vals:[[true,'On'],[false,'Off']]},
];
let optFrom='title';
function buildOpts(){
  $('optRows').innerHTML=OPT_ROWS.map(r=>'<div class="opt" role="group" aria-label="'+r.label+'"><span>'+r.label+'</span>'+(r.type==='range'
    ?'<input type="range" min="0" max="100" step="5" value="'+Math.round(OPT[r.id]*100)+'" data-o="'+r.id+'" aria-label="'+r.label+'"><b>'+Math.round(OPT[r.id]*100)+'</b>'
    :'<span class="seg">'+r.vals.map(([v,t])=>'<button data-o="'+r.id+'" data-v="'+v+'"'+(OPT[r.id]===v?' class="on" aria-pressed="true"':' aria-pressed="false"')+'>'+t+'</button>').join('')+'</span>')+'</div>').join('');
  $('optRows').querySelectorAll('input').forEach(el=>{
    el.oninput=()=>{OPT[el.dataset.o]=el.value/100;el.nextElementSibling.textContent=el.value;applyOpts();store.set('opts',OPT)};
    el.onchange=()=>{if(el.dataset.o==='sfx')sfx.ui_select();if(el.dataset.o==='shake')shake=Math.max(shake,14)}});   // let them hear and feel the new level
  $('optRows').querySelectorAll('button').forEach(b=>b.onclick=()=>{OPT[b.dataset.o]=b.dataset.v==='true';store.set('opts',OPT);buildOpts();
    if(b.dataset.o==='rumble'&&OPT.rumble)rumble(0.7)});
}
function openOpts(from){optFrom=from;buildOpts();showScreen('opts');setTimeout(()=>{try{$('btnOptBack').focus({preventScroll:true})}catch(e){}},30)}
function closeOpts(){showScreen(optFrom);if(optFrom==='title')titleExtras()}
$('btnOpts').onclick=e=>{e.stopPropagation();ensureAudio();openOpts('title')};
$('btnPauseOpts').onclick=()=>openOpts('pause');
$('btnOptBack').onclick=closeOpts;

// ---------------------------------------------------------------- controller rumble
// Driven by the screen shake: whenever something kicks the shake up sharply (a bomb, a death,
// a guardian transforming, a storm quake) the pad pulses with matching strength.
let rumPrev=0;
function rumble(m){
  if(!OPT.rumble)return; const p=readPad(),a=p&&p.vibrationActuator; if(!a||!a.playEffect)return;
  try{const r=a.playEffect('dual-rumble',{duration:90+m*260,strongMagnitude:m*m,weakMagnitude:m});if(r&&r.catch)r.catch(()=>{})}catch(e){}
}
function rumbleTick(){if(shake>rumPrev+4)rumble(Math.min(1,shake/24));rumPrev=shake}

// ---------------------------------------------------------------- daily run
// One campaign a day on a shared seed: the same wave pattern and the same card rolls for everyone
// that day. Where enemies appear still follows your position, so no two runs are identical.
// No continues. Today's best is kept; it also counts towards the all-time best.
const DAILY={on:false,key:'',dir:null,picks:0};
const todayKey=()=>{const d=new Date();return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())};
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0}
const dailyRng=tag=>mulberry(hashStr(DAILY.key+'|'+tag));
// run fn with Math.random swapped for a seeded stream
function seeded(rng,fn){const k=Math.random;Math.random=rng;try{return fn()}finally{Math.random=k}}
function dailyBest(){const d=store.get('daily',null);return d&&d.date===todayKey()?d.best:0}
function dailyBegin(){DAILY.on=true;DAILY.key=todayKey();DAILY.picks=0}
function dailySector(){DAILY.dir=dailyRng('sector'+depthNow())}
function dailyOver(){
  const prev=dailyBest(),top=score>prev; if(top)store.set('daily',{date:DAILY.key,best:score});
  $('over').classList.toggle('record',top&&prev>0);
  $('overDepth').textContent='DAILY · '+pad2(depthNow()); $('overBest').textContent=fmt(Math.max(score,prev));
}
function dailyChip(){const b=dailyBest();$('dailyMini').textContent=b>0?fmt(b):'Daily'}
$('btnDaily').onclick=e=>{e.stopPropagation();if(mode==='title')startGame(true)};

// ---------------------------------------------------------------- destroyed by
// killPlayer records what landed the hit; the game-over screen shows its picture.
let killer=null;
function killerHtml(){
  const k=killer; if(!k)return '';
  const wrap=(inner,col,name)=>'<span class="by" style="--g:'+col+'" role="img" aria-label="Destroyed by '+name+'">'+glyph(ICON.skull,'by-skull')+inner+'</span>';
  if(k==='storm')return wrap(glyph(ICON.bolt),'#ff4057','the storm');
  if(k==='shot')return wrap(glyph('M4 12h9M17 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M5 8h4M5 16h4'),'#ff9a2e','enemy fire');
  if(k.tiers)return wrap(glyph(BOSS_GLYPH[k.kind]),LEVELS[BOSS_ORDER.indexOf(k.kind)].css,'guardian '+(BOSS_ORDER.indexOf(k.kind)+1));
  // an enemy: draw it with its own draw routine onto a small canvas
  const d=ET[k.type]; if(!d)return '';
  const c=document.createElement('canvas'),g=c.getContext('2d'),keep=ctx; c.width=c.height=120;
  try{
    ctx=g; const s=36/Math.max(10,d.r||14);
    g.translate(60,60);g.scale(s,s);g.lineJoin='round';g.lineCap='round';g.lineWidth=2;g.strokeStyle=g.fillStyle=g.shadowColor=COL[d.col];g.shadowBlur=8;
    d.draw(k);
  }catch(e){return ''}finally{ctx=keep}
  return wrap('<img alt="" src="'+c.toDataURL()+'">',COL[d.col],k.type);
}
