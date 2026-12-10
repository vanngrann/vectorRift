// Vector Rift · Phones and tablets: full screen, Home Screen install hint, zoom guards.
'use strict';

// ---------------------------------------------------------------- Home Screen install: phones and tablets only
// The web-app manifest is what lets a browser offer "Install" / "Add to Home Screen". Computers
// play in the browser tab, so the manifest is only added on touch-first devices.
const IS_HANDHELD=(()=>{try{
  const ua=navigator.userAgent, ipadOS=navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
  return /iPhone|iPad|iPod|Android|Mobile/i.test(ua)||ipadOS||(matchMedia('(pointer: coarse)').matches&&!matchMedia('(pointer: fine)').matches);
}catch(e){return false}})();
if(IS_HANDHELD){const l=document.createElement('link');l.rel='manifest';l.href='manifest.webmanifest';document.head.appendChild(l)}
else window.addEventListener('beforeinstallprompt',e=>e.preventDefault());

// ---------------------------------------------------------------- full screen
// Most browsers can put the page into true full screen. Safari on iPhone can't (Apple only
// allows it for videos), so there the button explains how to add the game to the Home
// Screen, which opens it without any browser bars.
const FS={
  el:document.documentElement,
  can:!!(document.fullscreenEnabled||document.webkitFullscreenEnabled),
  standalone:(()=>{try{return !!navigator.standalone||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches}catch(e){return false}})(),
  iphone:/iPhone|iPod/.test(navigator.userAgent),
};
const fsActive=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
function fsEnter(){
  const el=FS.el,req=el.requestFullscreen||el.webkitRequestFullscreen;
  try{const p=req.call(el,{navigationUI:'hide'});if(p&&p.then)p.then(fsLockLandscape).catch(()=>{});else fsLockLandscape()}catch(e){}
}
function fsLockLandscape(){try{const o=screen.orientation;if(o&&o.lock&&touch.used)o.lock('landscape').catch(()=>{})}catch(e){}}
function fsExit(){const ex=document.exitFullscreen||document.webkitExitFullscreen;try{const p=ex.call(document);if(p&&p.catch)p.catch(()=>{})}catch(e){}}
function fsToggle(){
  ensureAudio();
  if(FS.can&&!FS.iphone){fsActive()?fsExit():fsEnter();return}
  showInstallHint();
}
function fsRefresh(){
  // nothing to offer when already running as a Home Screen app, or on browsers with no route to full screen
  const show=!FS.standalone&&(FS.can||FS.iphone)&&(IS_HANDHELD||FS.can);
  for(const b of document.querySelectorAll('.fs-btn')){
    b.hidden=!show; const on=fsActive();
    b.setAttribute('aria-label',on?'Exit full screen':'Full screen');
    b.innerHTML=on
      ?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>'
      :'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  }
}
for(const b of document.querySelectorAll('.fs-btn'))b.addEventListener('click',fsToggle);
document.addEventListener('fullscreenchange',()=>{fsRefresh();setTimeout(resize,60)});
document.addEventListener('webkitfullscreenchange',()=>{fsRefresh();setTimeout(resize,60)});
fsRefresh();

// ---------------------------------------------------------------- Home Screen hint (iPhone)
let hintOpen=false,hintPaused=false;
function showInstallHint(){
  if(inGame()&&!paused){togglePause();hintPaused=true}
  $('installHint').hidden=false; hintOpen=true;
  setTimeout(()=>{try{$('ihOk').focus({preventScroll:true})}catch(e){}},40);
}
function closeInstallHint(){if(!hintOpen)return;hintOpen=false;$('installHint').hidden=true;hintPaused=false}
$('ihOk').addEventListener('click',closeInstallHint);
$('ihClose').addEventListener('click',closeInstallHint);
$('installHint').addEventListener('click',e=>{if(e.target===$('installHint'))closeInstallHint()});
window.addEventListener('keydown',e=>{if(hintOpen&&(e.code==='Escape'||e.code==='Enter')){e.preventDefault();e.stopImmediatePropagation();closeInstallHint()}},true);

// ---------------------------------------------------------------- zoom guards
// Pinch and double-tap zoom have no use in the game and can leave the page stuck zoomed.
['gesturestart','gesturechange','gestureend'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));
document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
let lastTapEnd=0;
document.addEventListener('touchend',e=>{
  // a second tap within 300 ms is what Safari reads as "zoom": swallow it only on the play area itself,
  // never on buttons or menus (their taps must reach the page)
  const now=performance.now(),t=e.target,onPlay=t===cv||t===document.body||t===document.documentElement||t.id==='space';
  if(now-lastTapEnd<300&&onPlay)e.preventDefault();
  lastTapEnd=now;
},{passive:false});
// if the page did get zoomed, snap it back to normal on rotation or when play resumes
const vpMeta=document.querySelector('meta[name="viewport"]'),VP=vpMeta?vpMeta.content:'';
function unzoom(){
  if(!vpMeta||!window.visualViewport||Math.abs(visualViewport.scale-1)<0.01)return;
  vpMeta.content=VP+', maximum-scale=1';setTimeout(()=>{vpMeta.content=VP},300);
}
window.addEventListener('orientationchange',()=>setTimeout(unzoom,250));
if(window.visualViewport)visualViewport.addEventListener('resize',()=>{if(inGame())unzoom()});
