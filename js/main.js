// Vector Rift · Frame loop and boot
'use strict';

// ================= loop
// If frames run long for a couple of seconds the canvas resolution steps down (never back up),
// so slower machines trade a little sharpness for a steady frame rate.
let last=performance.now(),slowFrames=0;
function frame(now){
  requestAnimationFrame(frame);
  const raw=(now-last)/1000,rdt=Math.min(0.05,Math.max(0,raw)); last=now;
  menuPad();
  if(!paused&&!drafting){
    if(mode!=='title'&&raw<0.25){slowFrames=raw>1/42?slowFrames+1:Math.max(0,slowFrames-2);if(slowFrames>120&&QUAL>0.5){QUAL-=0.25;slowFrames=0;resize()}}
    let target=1; if(slowT>0){slowT-=rdt;target=0.3}
    timeScale=lerp(timeScale,target,1-Math.exp(-rdt*(target<1?20:4)));
    update(rdt*timeScale,rdt);
  }
  render();
}
resize(); glInit(); toTitle(); tryAutoplay();
const boot=()=>requestAnimationFrame(t=>{last=t;frame(t)});
if(document.fonts&&document.fonts.ready&&document.fonts.ready.then)document.fonts.ready.then(boot,boot); else boot();
