// Vector Rift · Keyboard, mouse, touch and gamepad input
'use strict';

// ================= input
// Mouse aiming: shoots toward the cursor. Within this many screen pixels of the ship the
// last direction is kept, so the aim doesn't flip as the ship flies over the cursor.
const AIM_DEADZONE=70;
// On-screen joysticks (screen pixels). Touch screens get both; on a computer the right
// stick fades in when the mouse comes near the bottom-right corner and can be dragged.
const STICK={
  size:0.13,          // stick radius as a share of the screen's shorter side...
  min:46, max:68,     // ...kept between these sizes
  margin:28,          // gap from the screen edge
  deadzone:0.18,      // share of the radius that does nothing (stops drift and accidental fire)
  grab:1.35,          // computer: how far outside the ring a mouse press still grabs the stick
  reveal:240,         // computer: mouse distance that fades the stick in
  idleAlpha:0.5,      // touch: opacity while untouched
};
const keys=Object.create(null);
const mouse={x:0,y:0,down:false,active:false};
const touch={used:false};
const sticks={move:null,aim:null};   // active drags: {id,ox,oy,x,y,mouse}
function stickR(){return clamp(Math.min(SW,SH)*STICK.size,STICK.min,STICK.max)}
function stickHome(side){const r=stickR(),y=SH-safe.b-STICK.margin-r;return side==='move'?{x:safe.l+STICK.margin+r,y,r}:{x:SW-safe.r-STICK.margin-r,y,r}}
function setTouchMode(){if(touch.used)return;touch.used=true;document.body.classList.add('touch');if(inGame()){$('bombBtn').hidden=false;$('holeBtn').hidden=false;$('btnPause').hidden=false}}
try{if(window.matchMedia&&matchMedia('(pointer: coarse)').matches&&!matchMedia('(pointer: fine)').matches){touch.used=true;document.body.classList.add('touch')}}catch(e){}
let bombReq=false,padPrev={};
window.addEventListener('keydown',e=>{
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&mode!=='title')e.preventDefault();
  if(e.repeat){keys[e.code]=true;return}
  keys[e.code]=true; ensureAudio();
  if(e.code==='KeyM')toggleMute();
  if(e.code==='Escape'||e.code==='KeyP'){if(inGame())togglePause()}
  if(paused&&e.code!=='KeyR')return;
  if((e.code==='Space'||e.code==='KeyE')&&inGame()&&!paused)bombReq=true;
  if((e.code==='ShiftLeft'||e.code==='ShiftRight')&&inGame()&&!paused)dashReq=true;
  if((e.code==='KeyQ'||e.code==='KeyF')&&inGame()&&!paused)holeReq=true;
  const go=e.code==='Enter'||e.code==='Space'||e.code==='NumpadEnter';
  if(mode==='title'){
    if(go){e.preventDefault();startGame()}
    else if(e.code==='ArrowLeft'||e.code==='KeyA')cycleShip(-1);
    else if(e.code==='ArrowRight'||e.code==='KeyD')cycleShip(1);
  }else if(mode==='over'){
    if(go){e.preventDefault();$($('btnContinue').hidden?'btnRetry':'btnContinue').click()}
    else if(e.code==='KeyR'){e.preventDefault();$('btnRetry').click()}
    else if(e.code==='Escape')toTitle();
  }else if(paused&&e.code==='KeyR')again();
});
window.addEventListener('keyup',e=>{keys[e.code]=false});
window.addEventListener('blur',()=>{for(const k in keys)keys[k]=false;mouse.down=false;sticks.move=sticks.aim=null;if(inGame()&&!paused)togglePause()});
function inGame(){return mode!=='title'&&mode!=='over'&&mode!=='clear'&&!drafting}
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{
  ensureAudio();
  if(e.pointerType==='touch'){
    setTouchMode(); e.preventDefault();
    if(HAS_TOUCH)return;   // touch events below handle the sticks
    const t={id:e.pointerId,ox:e.clientX,oy:e.clientY,x:e.clientX,y:e.clientY,mouse:false};
    if(e.clientX<SW/2){if(!sticks.move)sticks.move=t}else if(!sticks.aim)sticks.aim=t;
    return;
  }
  mouse.active=true; mouse.x=e.clientX; mouse.y=e.clientY;
  // computer: grabbing the right stick with the mouse aims and fires through it
  if(e.button===0&&inGame()&&!paused&&!sticks.aim){
    const h=stickHome('aim');
    if(Math.hypot(e.clientX-h.x,e.clientY-h.y)<h.r*STICK.grab){
      sticks.aim={id:e.pointerId,ox:h.x,oy:h.y,x:e.clientX,y:e.clientY,mouse:true};
      try{cv.setPointerCapture(e.pointerId)}catch(_){}
      return;
    }
  }
  if(e.button===0)mouse.down=true; if(e.button===2&&inGame()&&!paused)bombReq=true; if(e.button===1&&inGame()&&!paused){holeReq=true;e.preventDefault()}
});
window.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'&&HAS_TOUCH)return;
  for(const k of ['move','aim']){const t=sticks[k];if(t&&!t.touch&&t.id===e.pointerId){t.x=e.clientX;t.y=e.clientY}}
  if(e.pointerType==='touch')return;
  mouse.x=e.clientX;mouse.y=e.clientY;mouse.active=true;
});
function endPointer(e){
  if(e.pointerType==='touch'&&HAS_TOUCH)return;
  for(const k of ['move','aim']){const t=sticks[k];if(t&&!t.touch&&t.id===e.pointerId)sticks[k]=null}
  if(e.pointerType==='touch')return;
  if(e.button===0||e.type==='pointercancel')mouse.down=false;
}
window.addEventListener('pointerup',endPointer); window.addEventListener('pointercancel',endPointer);
// ---- touch sticks, tracked by finger. Every touch event carries the full list of fingers
// still on the glass, so any stick whose finger isn't in it is released, even if the
// browser dropped that finger's own "lifted" event (which used to leave the fire stuck).
const HAS_TOUCH='ontouchstart' in window;
function syncTouches(e){
  const live=new Set();for(const t of e.touches)live.add(t.identifier);
  for(const k of ['move','aim']){const s=sticks[k];if(s&&s.touch&&!live.has(s.id))sticks[k]=null}
}
if(HAS_TOUCH){
  cv.addEventListener('touchstart',e=>{
    e.preventDefault(); ensureAudio(); setTouchMode(); syncTouches(e);
    if(!inGame()||paused)return;
    for(const t of e.changedTouches){
      const s={id:t.identifier,touch:true,ox:t.clientX,oy:t.clientY,x:t.clientX,y:t.clientY};
      if(t.clientX<SW/2){if(!sticks.move)sticks.move=s}else if(!sticks.aim)sticks.aim=s;
    }
  },{passive:false});
  window.addEventListener('touchmove',e=>{
    for(const t of e.changedTouches)for(const k of ['move','aim']){const s=sticks[k];if(s&&s.touch&&s.id===t.identifier){s.x=t.clientX;s.y=t.clientY}}
    syncTouches(e);
    if(e.target===cv)e.preventDefault();
  },{passive:false});
  const lift=e=>{for(const t of e.changedTouches)for(const k of ['move','aim']){const s=sticks[k];if(s&&s.touch&&s.id===t.identifier)sticks[k]=null}syncTouches(e)};
  window.addEventListener('touchend',lift,{passive:true}); window.addEventListener('touchcancel',lift,{passive:true});
}
// game buttons act the moment a finger lands and swallow the tap, so fast repeats can't zoom the page
function gameButton(id,act){
  const el=$(id),go=e=>{e.preventDefault();e.stopPropagation();if(inGame()&&!paused)act()};
  if(HAS_TOUCH){el.addEventListener('touchstart',go,{passive:false});el.addEventListener('touchend',e=>e.preventDefault(),{passive:false})}
  el.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&HAS_TOUCH)return;go(e)});
}
gameButton('bombBtn',()=>{bombReq=true}); gameButton('dashBtn',()=>{dashReq=true}); gameButton('holeBtn',()=>{holeReq=true});

function readPad(){try{const ps=navigator.getGamepads?navigator.getGamepads():[];for(const p of ps)if(p&&p.connected)return p}catch(e){}return null}
function gatherInput(){
  let mx=0,my=0,ax=0,ay=0,fire=false;
  if(keys.KeyW)my-=1; if(keys.KeyS)my+=1; if(keys.KeyA)mx-=1; if(keys.KeyD)mx+=1;
  let kx=0,ky=0; if(keys.ArrowUp)ky-=1; if(keys.ArrowDown)ky+=1; if(keys.ArrowLeft)kx-=1; if(keys.ArrowRight)kx+=1;
  if(kx||ky){ax=kx;ay=ky;fire=true}
  const pad=readPad();
  if(pad){
    const ax_=pad.axes,dz=0.22;
    if(Math.hypot(ax_[0]||0,ax_[1]||0)>dz){mx=ax_[0];my=ax_[1]}
    if(Math.hypot(ax_[2]||0,ax_[3]||0)>0.3){ax=ax_[2];ay=ax_[3];fire=true}
    const b=i=>pad.buttons[i]&&pad.buttons[i].pressed;
    const bombNow=b(4)||b(5)||b(6)||b(7)||b(0),holeNow=b(2)||b(3),dashNow=b(1);
    if(dashNow&&!padPrev.dash&&inGame()&&!paused)dashReq=true;
    if(bombNow&&!padPrev.bomb&&inGame()&&!paused)bombReq=true;
    if(holeNow&&!padPrev.hole&&inGame()&&!paused)holeReq=true;
    if(b(9)&&!padPrev.start&&inGame())togglePause();
    padPrev={bomb:bombNow,hole:holeNow,dash:dashNow,start:b(9)};
  }
  const r=stickR();
  if(sticks.move){let dx=(sticks.move.x-sticks.move.ox)/r,dy=(sticks.move.y-sticks.move.oy)/r;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}if(l>STICK.deadzone){mx=dx;my=dy}}
  if(sticks.aim){const dx=sticks.aim.x-sticks.aim.ox,dy=sticks.aim.y-sticks.aim.oy;if(Math.hypot(dx,dy)>r*STICK.deadzone){ax=dx;ay=dy;fire=true}}
  if(!fire&&mouse.down){
    const sx=(P.x-camX)*SCALE+SW/2, sy=(P.y-camY)*SCALE+SH/2;
    if(Math.hypot(mouse.x-sx,mouse.y-sy)<AIM_DEADZONE){ax=lastAim.x;ay=lastAim.y}
    else{const w=screenToWorld(mouse.x,mouse.y);ax=w.x-P.x;ay=w.y-P.y}
    fire=true;
  }
  const ml=Math.hypot(mx,my); if(ml>1){mx/=ml;my/=ml}
  const al=Math.hypot(ax,ay); if(al>0.001){lastAim={x:ax/al,y:ay/al}}
  return {mx,my,fire};
}
function screenToWorld(sx,sy){return{x:(sx-SW/2)/SCALE+camX,y:(sy-SH/2)/SCALE+camY}}

// gamepad in menus: A or Start confirms, left/right moves the selection
let menuPrev={};
function menuPad(){
  const pad=readPad(); if(!pad)return;
  const b=i=>pad.buttons[i]&&pad.buttons[i].pressed, x=pad.axes[0]||0;
  const now={ok:b(0)||b(9),l:b(14)||x<-0.6,r:b(15)||x>0.6,back:b(1)};
  const hit=k=>now[k]&&!menuPrev[k];
  if(drafting){if(hit('l'))draftFocus(draftSel-1);if(hit('r'))draftFocus(draftSel+1);if(hit('ok'))pickCard(draftSel)}
  else if(subOpen()){if(hit('back'))subBack()}
  else if(mode==='title'){if(hit('l'))cycleShip(-1);if(hit('r'))cycleShip(1);if(hit('ok'))startGame()}
  else if(mode==='over'){if(hit('ok'))$($('btnContinue').hidden?'btnRetry':'btnContinue').click();if(hit('back'))toTitle()}
  else if(paused){if(hit('ok'))togglePause()}
  menuPrev=now;
}
