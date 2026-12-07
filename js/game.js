// Vector Rift · Game flow, menus and the main update step
'use strict';

// ================= flow
const depthNow=()=>RUSH.on?loop*RUSH.rounds.length+RUSH.i+1:loop*LEVELS.length+lvl+1;
const pad2=n=>String(n).padStart(2,'0');
function resetRun(){closeDraft();RUSH.on=false;DAILY.on=false;killer=null;score=0;mult=1;bombs=3;nextLife=75000;peakMult=1;loop=0;P.size=0;P.bh=1;P.shieldT=0;econReset();RUN.picks=0;allyReset();powersReset();applyShip();P.novaT=0;perkStart()}
function clearField(){enemies=[];bullets=[];ebullets=[];shards=[];powerups=[];srings=[];popups=[];holes=[];beam=null;boss=null;boss2=null;syncGuards()}
function startGame(daily){ensureAudio();resetRun();if(daily===true)dailyBegin();runs++;store.set('runs',runs);if(runs>=25)ach('regular');startLevel(0)}
// Continues: from sector 3 on, losing your last life offers a restart of the sector for a cut of
// your score. Sector 3 allows one, sector 4 two, sector 5 three; the count resets every sector.
const CONTINUE_COST=0.25;
let contUsed=0;
const contLeft=()=>RUSH.on||DAILY.on?0:Math.max(0,lvl-1)-contUsed;
function continueRun(){
  if(mode!=='over'||contLeft()<=0||performance.now()<overLock)return;
  contUsed++; score=Math.floor(score*(1-CONTINUE_COST)); mult=1; lives=curShip().lives; bombs=Math.max(bombs,2); P.bh=Math.max(P.bh,1);
  if(hasPower('shield'))P.shieldT=1;
  startLevel(lvl,true);
}
function startLevel(i,again){stopAlarm(); if(!again)contUsed=0;
  ally.on=false;   // the ally starts each sector repaired
  lvl=i; dl=lvl+loop*3; SEC.deaths=0; SEC.bombs=0; if(!RUSH.on)achDepth(); if(DAILY.on)dailySector(); waveBegin(); levelT=0; camZoom=1; SCALE=SCALE_BASE; introT=INTRO_T; clearField();
  P.x=W/2;P.y=H/2;P.vx=P.vy=0;P.alive=true;P.inv=1.5;P.weapon=null;P.weaponT=0;P.respawnT=0;P.bounceT=0;P.pierceT=0;P.novaT=0;
  trickleT=0.6;eventT=4;puT=10;bossPause=0;gameOverT=0;
  mode='intro'; paused=false; showScreen(null);
  if(!RUSH.on){musNeed(['title','sector'+(i+1),'boss'+(i+1),'sector'+((i+1)%LEVELS.length+1)]);musStart(i,false)} camX=W/2;camY=H/2;
  tint=hexRgb(LEVELS[i].css); paintBg(LEVELS[i].css,i+1); drop(W/2,H/2,34,130); light(W/2,H/2,WH,600,0.8,1); addRing(W/2,H/2,WH,600,0.9,4);
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
}
function showScreen(id){
  if(id!==null){sticks.move=null;sticks.aim=null}
  for(const s of ['title','pause','over','achs','rush','opts'])$(s).hidden=s!==id;
  if(id==='over')$('overBy').innerHTML=lives<=0?killerHtml():'';
  const playing=id===null&&mode!=='title'; document.body.classList.toggle('playing',playing);
  $('bombBtn').hidden=!(touch.used&&playing); $('holeBtn').hidden=!(touch.used&&playing); $('dashBtn').hidden=!(touch.used&&playing&&hasPower('dash')); $('btnPause').hidden=!(touch.used&&(playing||id==='pause'));
  const f={pause:'btnResume',over:$('btnContinue').hidden?'btnRetry':'btnContinue'}[id];
  if(f)setTimeout(()=>{try{$(f).focus({preventScroll:true})}catch(e){}},30);
}
function togglePause(){
  if(mode==='title'||drafting)return; paused=!paused;
  musMenu(paused); if(paused&&beamLoop){try{beamLoop.stop()}catch(e){}beamLoop=null}
  if(mode==='warn'){if(paused)stopAlarm();else warnT=startAlarm(warnT,true)}
  if(paused){$('pauseBuild').innerHTML=buildRow();showScreen('pause')} else showScreen(null);
}
function saveBest(){const top=score>best;if(top){best=score;store.set('best',best)}$('bestTitle').textContent=fmt(best);$('bestRow').hidden=best<=0;return top}
let overLock=0;
function gameOver(){stopAlarm();saveStats();if(RUSH.on){rushOver(false);return}
  const was=best,top=saveBest();
  mode='over'; musTitle({menu:true,fade:MUSIC_FADE_FAST}); overLock=performance.now()+650;
  $('over').classList.toggle('record',top&&was>0);
  $('overScore').textContent=fmt(score); $('overDepth').textContent=pad2(depthNow()); $('overDepth').parentNode.style.setProperty('--c',LEVELS[lvl].css);
  $('overMult').textContent='×'+peakMult; $('overBest').textContent=fmt(best); $('overBuild').innerHTML=buildRow();
  const cl=contLeft(); $('btnContinue').hidden=cl<=0; $('btnRetry').classList.toggle('ghost',cl>0);
  if(cl>0){$('contCost').textContent='−'+Math.round(CONTINUE_COST*100)+'%';$('contPips').innerHTML='<i></i>'.repeat(cl);$('btnContinue').setAttribute('aria-label','Continue this sector for '+Math.round(CONTINUE_COST*100)+' percent of your score, '+cl+' left')}
  if(DAILY.on)dailyOver();
  showScreen('over');
}
// guardian down: bank the stragglers, deal the guardian's cards, then one draft for every bar
// you filled during the sector, then straight into the next one. Nothing interrupts the fight.
// After the fifth sector the rift loops, faster and tougher each time round.
function sectorCleared(){
  if(RUSH.on){rushCleared();return}
  achSector();
  const next=(lvl+1)%LEVELS.length,nloop=loop+(next===0?1:0);
  bestDepth=Math.max(bestDepth,nloop*LEVELS.length+next+1); store.set('depth',bestDepth); saveBest(); econSweep();
  mode='clear';
  const go=()=>{if(RUN.pending>0)openDraft('level',go);else{bombs++;loop=nloop;startLevel(next)}};
  openDraft('boss',go);
}
function toTitle(){closeDraft();stopAlarm();RUSH.on=false;DAILY.on=false;saveStats();titleExtras();dailyChip();tint=[63,140,255];paintBg('#1d5cff',0);mode='title';paused=false;clearField();rings.length=0;musTitle({fade:MUSIC_FADE_FAST});saveBest();buildShips();$('hint').hidden=runs>=3;showScreen('title')}
function toggleMute(){Snd.muted=!Snd.muted;stopAlarm();if(beamLoop){try{beamLoop.stop()}catch(e){}beamLoop=null}store.set('muted',Snd.muted);if(Snd.master)Snd.master.gain.value=Snd.muted?0:0.75;$('btnMute').style.opacity=Snd.muted?0.45:1;$('btnMute').setAttribute('aria-label',Snd.muted?'Unmute sound':'Mute sound')}
$('btnStart').onclick=e=>{e.stopPropagation();if(mode==='title')startGame()};
$('title').addEventListener('click',e=>{if(mode==='title'&&!(e.target.closest&&e.target.closest('button')))startGame()});
$('btnResume').onclick=()=>{if(paused)togglePause()};
$('btnRestart').onclick=()=>again();
$('btnQuit').onclick=toTitle;
$('btnRetry').onclick=()=>{if(mode==='over'&&performance.now()>overLock)again()};
$('btnOverTitle').onclick=toTitle;
$('btnContinue').onclick=continueRun;
$('btnMute').onclick=()=>{ensureAudio();toggleMute()};
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('button')&&!e.target.closest('.card')){ensureAudio();sfx.ui_select()}});
// Browsers only allow sound after the player interacts, so the first key, click or tap
// unlocks audio and brings the title music in.
function unlockAudio(){
  ensureAudio(); if(mode==='title')musTitle();
  window.removeEventListener('keydown',unlockAudio,true); window.removeEventListener('pointerdown',unlockAudio,true);
}
window.addEventListener('keydown',unlockAudio,true); window.addEventListener('pointerdown',unlockAudio,true);
function tryAutoplay(){
  try{
    const AC=window.AudioContext||window.webkitAudioContext; if(!AC)return;
    ensureAudio();
    if(Snd.ac&&Snd.ac.state==='running'){unlockAudio();return}
    if(Snd.ac&&Snd.ac.resume)Snd.ac.resume().then(()=>{if(Snd.ac.state==='running')unlockAudio()}).catch(()=>{});
  }catch(e){}
}
$('btnPause').onclick=()=>{if(inGame())togglePause()};
if(Snd.muted)$('btnMute').style.opacity=0.45;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&inGame()&&!paused)togglePause()});

// ================= update
function update(dt,rdt){
  uiTime+=rdt;
  // grid & particles always
  wells=[];
  for(const e of enemies)if(e.type==='singularity'&&!e.dead&&e.spawn<=0)wells.push({x:e.x,y:e.y,r:300,r2:90000,s:900});
  for(const B of guards)if(B.kind==='null'&&!B.dying)wells.push({x:B.x,y:B.y,r:520,r2:520*520,s:1300});
  for(const h of holes){const f=Math.min(1,h.t/0.4)*Math.min(1,Math.max(0,h.life)/0.6);wells.push({x:h.x,y:h.y,r:330,r2:330*330,s:1500,br:420,bs:7000*f})}
  waterAcc+=dt; let it=0; while(waterAcc>=1/120&&it<5){waterStep(1/120);waterAcc-=1/120;it++} if(it>=5)waterAcc=0; sinks.length=0;
  for(let i=pend.length-1;i>=0;i--){const p=pend[i];p.t-=dt;if(p.t<=0){drop(p.x,p.y,p.amp,p.r);pend.splice(i,1)}}
  for(let i=flashLights.length-1;i>=0;i--){const l=flashLights[i];l.life-=dt;if(l.life<=0)flashLights.splice(i,1)}
  updateParticles(dt);
  for(let i=rings.length-1;i>=0;i--){const r=rings[i];r.life-=dt;r.r=lerp(r.r,r.maxR,1-Math.exp(-dt*6));if(r.life<=0)rings.splice(i,1)}
  for(let i=popups.length-1;i>=0;i--){const p=popups[i];p.life-=rdt;p.y-=rdt*30;if(p.life<=0)popups.splice(i,1)}
  rumbleTick(); shake*=Math.exp(-rdt*7); if(flash>0)flash-=rdt*1.6;

  if(mode==='title'){
    attractT-=rdt; if(attractT<=0){attractT=rand(0.5,1.1);const x=rand(150,W-150),y=rand(120,H-120),c=pick([CY,MG,GR,OR,PU,YE]);burst(x,y,c,60,500,1);drop(x,y,rand(18,34),rand(30,50));light(x,y,c,280,0.8,0.7);splashRing(x,y,90,4,6,0.15)}
    updateCam(rdt,W/2,H/2); return;
  }
  achTick(); if(RUSH.on&&mode!=='clear')RUSH.time+=rdt;
  const inp=gatherInput();
  if(bombReq)useBomb(); if(holeReq)deployHole();
  updatePlayer(dt,inp); updateAbilities(dt,inp); updateAlly(dt);
  if(survival())survivalStep(dt,rdt);
  if(beamLoop&&!beam){try{beamLoop.stop()}catch(e){}beamLoop=null}
  if(!P.alive&&P.respawnT>0){P.respawnT-=dt;if(P.respawnT<=0)respawn()}
  if(gameOverT>0){gameOverT-=rdt;if(gameOverT<=0){gameOver();}}
  if(bossPause>0)bossPause-=dt;

  if(mode==='intro'){introT-=rdt;if(introT<=0)mode='play'}
  else if(mode==='play'){levelT+=dt;if(P.alive){if(DAILY.on)seeded(DAILY.dir,()=>director(dt));else director(dt)}
    if(P.alive&&waveDone(dt)){if(survival()){survivalNext();return}if(musCur)musStop(1.2);mode='warn';warnT=sfx.boss_warning()}}
  else if(mode==='warn'){warnT=alarmRemaining(warnT-rdt);if(warnT<=0){alarmDone();spawnBoss()}}
  else if(mode==='clearwait'){clearT-=rdt;if(clearT<=0){sectorCleared();return}}

  // guardians: dying ones play out their death, the rest fight on
  if(guards.length){stepBosses(dt,rdt);if(mode==='bossdead'&&!boss){sfx.sector_clear();mode='clearwait';clearT=1.9}}

  // power-up timer
  if((mode==='play'||mode==='boss')&&P.alive){puT-=dt;if(puT<=0){puT=rand(9,12);if(powerups.length<3)spawnPowerup()}}

  updateEnemies(dt); updateHoles(dt); updateBullets(dt); updateEbullets(dt); updateShards(dt); updatePowerups(dt); updateSrings(dt);
  collisions();
  if(enemies.some(e=>e.dead))enemies=enemies.filter(e=>!e.dead);
  if(mult>peakMult)peakMult=mult;
  updateCam(rdt,P.x,P.y);
}
function updateEnemies(dt){
  for(const e of enemies){
    if(e.dead)continue; e.t+=dt; if(e.hf>0)e.hf-=dt;
    if(e.spawn>0){e.spawn-=dt;continue}
    const d=ET[e.type]; d.update(e,dt); if(e.dead)continue;
    e.x+=e.vx*dt; e.y+=e.vy*dt; let b=false;
    if(e.x<e.r){e.x=e.r;e.vx=Math.abs(e.vx);b=true}else if(e.x>W-e.r){e.x=W-e.r;e.vx=-Math.abs(e.vx);b=true}
    if(e.y<e.r){e.y=e.r;e.vy=Math.abs(e.vy);b=true}else if(e.y>H-e.r){e.y=H-e.r;e.vy=-Math.abs(e.vy);b=true}
    if(b&&d.onBounce)d.onBounce(e); wavePush(e,d.heavy?50:240,dt); if(d.post)d.post(e);
    if(e.shMax&&e.sh<e.shMax){e.shRe-=dt;if(e.shRe<=0){e.sh++;e.shRe=0.7;e.shf=0.1}} if(e.shf>0)e.shf-=dt;
  }
}
function updateBullets(dt){
  for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];
    if(wells.length){const sp0=Math.hypot(b.vx,b.vy);let bent=false;
      for(const w of wells){const br=w.br||230,bs=w.bs||2600,dx=w.x-b.x,dy=w.y-b.y,dd=dx*dx+dy*dy;if(dd<br*br&&dd>4){const d=Math.sqrt(dd),k=1-d/br,g=bs*k*(0.5+k)*dt;b.vx+=dx/d*g;b.vy+=dy/d*g;bent=true}}
      if(bent){const sp=Math.hypot(b.vx,b.vy)||1;b.vx*=sp0/sp;b.vy*=sp0/sp}}
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
    if(b.x<0||b.x>W||b.y<0||b.y>H){
      if(b.bounce>0){if(b.x<0||b.x>W)b.vx=-b.vx;if(b.y<0||b.y>H)b.vy=-b.vy;b.x=clamp(b.x,0,W);b.y=clamp(b.y,0,H);b.bounce--;b.last=null;burst(b.x,b.y,MT,6,280,0.3);sfx.bounce();continue}
      const a=Math.atan2(-b.vy,-b.vx),x=clamp(b.x,0,W),y=clamp(b.y,0,H);
      if(b.kind==='sniper'){burst(x,y,WH,30,520,0.6,a,1.4);burst(x,y,CY,14,380,0.5,a,1.6);drop(x,y,10,50)}else burst(x,y,YE,4,260,0.35,a,1.6);
      bullets.splice(i,1);continue}
    if(b.life<=0)bullets.splice(i,1);
  }
}
function updateEbullets(dt){
  for(let i=ebullets.length-1;i>=0;i--){const b=ebullets[i];b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<-20||b.x>W+20||b.y<-20||b.y>H+20)ebullets.splice(i,1)}
}
function updateShards(dt){
  const f=Math.exp(-2.5*dt),dt0=dt;
  for(let i=shards.length-1;i>=0;i--){const s=shards[i];s.life-=dt;s.a+=dt*3;
    const dx=P.x-s.x,dy=P.y-s.y,dd=dx*dx+dy*dy;
    const pr=MAGNET_R[tier('magnet')]*(s.sz?s.sz.pull:1);
    if(P.alive&&(dd<pr*pr||s.magnet)){
      // home in: speed builds the longer it's pulled, and the heading turns hard toward the ship,
      // so pulled shards always arrive instead of orbiting
      const d=Math.sqrt(dd)||1;
      if(s.magnet){const rt=dt/Math.max(0.25,timeScale);s.pullT=(s.pullT||0)+rt;dt=rt}   // guardian gems ignore the slow-motion
      else s.pullT=(s.pullT||0)+dt;
      const spd=(s.magnet?520:380)+s.pullT*(s.magnet?1400:900), k=1-Math.exp(-dt*(s.magnet?9:7));
      s.vx+=(dx/d*spd-s.vx)*k; s.vy+=(dy/d*spd-s.vy)*k;
    }else{s.pullT=0;s.vx*=f;s.vy*=f}
    // fast homing shards can cover more than the pickup radius in one frame, so widen the catch by their step
    const step=s.pullT?Math.hypot(s.vx,s.vy)*dt:0, reach=ECON.pickupRadius+step;
    s.x+=s.vx*dt;s.y+=s.vy*dt;if(!s.magnet&&!s.pullT)wavePush(s,380,dt);
    dt=dt0;
    if(P.alive&&dd<reach*reach){collectShard(s);shards.splice(i,1);continue}
    if(s.life<=0)shards.splice(i,1);
  }
}
function updatePowerups(dt){
  for(let i=powerups.length-1;i>=0;i--){const p=powerups[i];p.life-=dt;p.a+=dt*1.5;p.x=clamp(p.x+p.vx*dt,30,W-30);p.y=clamp(p.y+p.vy*dt,30,H-30);if(p.x<=30||p.x>=W-30)p.vx*=-1;if(p.y<=30||p.y>=H-30)p.vy*=-1;
    if(P.alive&&d2(p.x,p.y,P.x,P.y)<30*30){collectPowerup(p);powerups.splice(i,1);continue}
    if(p.life<=0)powerups.splice(i,1)}
}
function updateSrings(dt){
  for(let i=srings.length-1;i>=0;i--){const s=srings[i];s.R+=s.spd*dt;
    if(P.alive){const d=Math.sqrt(d2(P.x,P.y,s.x,s.y));if(Math.abs(d-s.R)<s.th+P.r*0.6){const a=Math.atan2(P.y-s.y,P.x-s.x);if(Math.abs(angDiff(a,s.gapA))>s.gapW/2)killPlayer()}}
    if(s.R>2100)srings.splice(i,1)}
}
function dmgEnemy(e,dmg,b){
  if(e.sh>0){const use=Math.min(e.sh,Math.max(1,Math.floor(dmg)));for(let k=0;k<use;k++)if(e.sh>0)shieldHit(e,b);dmg-=use;if(dmg<=0.01)return}
  hitEnemy(e,b,dmg);
}
function hitEnemy(e,b,dmg=1){
  e.hp-=dmg; e.hf=0.07; const d_=ET[e.type]; if(d_.onHit)d_.onHit(e,b); drop(b.x,b.y,2.2,20);
  if(e.type==='singularity'){e.vx+=b.vx*0.03;e.vy+=b.vy*0.03;gridImpulse(e.x,e.y,120,120)}
  if(e.hp<=0)killEnemy(e,true); else {burst(b.x,b.y,ET[e.type].col,5,260,0.35);sfx.enemy_hit()}
}
function reflectOff(b,cx,cy){const nx0=b.x-cx,ny0=b.y-cy,l=Math.hypot(nx0,ny0)||1,nx=nx0/l,ny=ny0/l,dv=b.vx*nx+b.vy*ny;if(dv<0){b.vx-=2*dv*nx;b.vy-=2*dv*ny}b.bounce--;burst(b.x,b.y,MT,5,260,0.3);sfx.bounce()}
function collisions(){
  // player bullets
  for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];let used=false;if(b.bcd>0)b.bcd-=1/60;
    for(let g=0;g<guards.length&&!used;g++){const B=guards[g];if(b.bcd>0||B.enter>0||B.dying)continue;curDmg=b.dmg;const hit=hitBoss(B,b);curDmg=1;
      if(hit){if(b.kind==='sniper')b.bcd=0.15;else if(b.bounce>0){reflectOff(b,B.x,B.y);b.bcd=0.1}else used=true}}
    if(!used)for(const e of enemies){
      if(e.dead||e.spawn>0||b.last===e)continue;
      if(e.type==='serpent'&&b.kind!=='sniper'){let hs=null;for(const sg of e.seg){if(d2(b.x,b.y,sg.x,sg.y)<(8+b.r)**2){hs=sg;break}}
        if(hs){burst(b.x,b.y,BL,3,200,0.25);sfx.armor_block();if(b.bounce>0)reflectOff(b,hs.x,hs.y);else used=true;break}}
      const rr=e.r+b.r+1+(e.sh>0?10:0)+(e.type==='phalanx'?8:0);
      if(d2(b.x,b.y,e.x,e.y)<rr*rr){
        const dfl=b.kind==='sniper'?null:ET[e.type].deflect;
        if(dfl&&dfl(e,b)){if(b.bounce>0){reflectOff(b,e.x,e.y);b.last=e}else used=true;break}
        if(b.shieldPass&&e.sh>0){burst(b.x,b.y,BL,4,260,0.25);hitEnemy(e,b,b.dmg)}else dmgEnemy(e,b.dmg,b);
        if(b.kind==='pellet'&&!e.dead){const sp=Math.hypot(b.vx,b.vy)||1,k=ET[e.type].heavy?2:10;e.x+=b.vx/sp*k;e.y+=b.vy/sp*k}
        if(b.pierce>0){b.pierce--;b.last=e}else if(b.bounce>0){reflectOff(b,e.x,e.y);b.last=e}else used=true;
        break}
    }
    if(used)bullets.splice(i,1);
  }
  if(!P.alive)return;
  const shield=P.shieldT>0, safe_=P.inv>0;
  for(const e of enemies){
    if(e.dead||e.spawn>0)continue; const rr=e.r*0.8+P.r;
    if(d2(e.x,e.y,P.x,P.y)<rr*rr&&!safe_){if(shield)killEnemy(e,true);killPlayer(e);return}
    if(e.type==='serpent'&&!safe_){for(const s of e.seg)if(d2(s.x,s.y,P.x,P.y)<(7+P.r)**2){killPlayer(e);return}}
  }
  for(let i=ebullets.length-1;i>=0;i--){const b=ebullets[i];const rr=b.r*0.75+P.r*0.65;if(d2(b.x,b.y,P.x,P.y)<rr*rr&&!safe_){burst(b.x,b.y,b.c,6,200,0.3);ebullets.splice(i,1);killPlayer();return}}
  if(!safe_)for(const B of guards)if(!B.dying&&BOSSES[B.kind].touch(B,P.x,P.y,P.r*0.8)){killPlayer(B);return}
}
function updateCam(dt,tx,ty){
  // a transforming guardian takes the shot: the camera drifts onto it and pushes in
  const xb=guards.length?(guards[0].xf?guards[0]:guards[1]&&guards[1].xf?guards[1]:null):null,cine=xb?bossXfFocus(xb):0;
  if(cine>0){tx=lerp(tx,xb.x,0.8*cine);ty=lerp(ty,xb.y,0.8*cine)}
  camZoom=lerp(camZoom,1+(reduceMotion?0:0.2)*cine,1-Math.exp(-dt*4)); if(Math.abs(camZoom-1)<0.001)camZoom=1; SCALE=SCALE_BASE*camZoom;
  const vw=SW/SCALE,vh=SH/SCALE,m=80;
  tx=vw>=W+2*m?W/2:clamp(tx,vw/2-m,W-vw/2+m); ty=vh>=H+2*m?H/2:clamp(ty,vh/2-m,H-vh/2+m);
  const k=1-Math.exp(-dt*5); camX=lerp(camX,tx,k); camY=lerp(camY,ty,k);
  const sm=(reduceMotion?0.25:1)*OPT.shake; shX=(Math.random()*2-1)*shake*sm; shY=(Math.random()*2-1)*shake*sm;
}
