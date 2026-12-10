// Vector Rift · Rendering: saber compositing, entities, HUD
'use strict';

// ================= render

function gridColor(){return mode==='title'?'#1d5cff':LEVELS[lvl].grid}
let GA=1; const ga=a=>{ctx.globalAlpha=GA*a};
const ghostOff=(x,y)=>[(x-camX)*0.022,(y-camY)*0.022];
// saber compositing: everything luminous is drawn to an entity layer, then laid down as
// soft colored halos (downsampled copies) plus a whitened, translucent core
const ec=document.createElement('canvas'),ex=ec.getContext('2d');
const hc0=document.createElement('canvas'),hx0=hc0.getContext('2d');
const FILTER_OK=(()=>{try{const t=document.createElement('canvas').getContext('2d');t.filter='saturate(0.5)';return t.filter==='saturate(0.5)'}catch(e){return false}})();
function worldXf(c){const s=SCALE*DPR;c.setTransform(s,0,0,s,(SW/2-camX*SCALE+shX)*DPR,(SH/2-camY*SCALE+shY)*DPR)}
function render(){
  ctx=mainCtx;
  ctx.setTransform(1,0,0,1,0,0); ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1;
  ctx.clearRect(0,0,cv.width,cv.height);
  const glOk=drawSpace();
  if(!glOk){ctx.fillStyle='#010208';ctx.fillRect(0,0,cv.width,cv.height);worldXf(ctx);ctx.drawImage(bgC,-BGM,-BGM,W+2*BGM,H+2*BGM)}
  // event horizon: the Null guardian is a true void
  worldXf(ctx);ctx.fillStyle='#000';
  if(boss&&boss.kind==='null'&&boss.enter<=0){ctx.beginPath();ctx.arc(boss.x,boss.y,60,0,TAU);ctx.fill()}
  for(const h of holes){const f=Math.min(1,h.t/0.4)*Math.min(1,Math.max(0,h.life)/0.6);ctx.globalAlpha=0.95*f;ctx.beginPath();ctx.arc(h.x,h.y,21,0,TAU);ctx.fill()}
  ctx.globalAlpha=1;
  // luminous layer
  ex.setTransform(1,0,0,1,0,0); ex.globalCompositeOperation='source-over'; ex.globalAlpha=1; ex.clearRect(0,0,ec.width,ec.height);
  ctx=ex; worldXf(ctx); ctx.globalCompositeOperation='lighter'; ctx.lineJoin='round'; ctx.lineCap='round';
  drawGrid(mode==='title'?'#6f9bff':LEVELS[lvl].css);
  const rim=mode==='title'?'#3ff3ff':LEVELS[lvl].css;
  ctx.strokeStyle=rim; ctx.lineWidth=2.2; ctx.globalAlpha=0.55; ctx.strokeRect(-2,-2,W+4,H+4); ctx.globalAlpha=1;
  if(mode!=='title'){
    drawShards(); drawPowerups();
    if(boss){const [ox,oy]=ghostOff(boss.x,boss.y);for(const [m,a] of [[2,0.08],[1,0.16]]){ctx.save();ctx.translate(-ox*m*1.4,-oy*m*1.4);GA=a;ga(1);BOSSES[boss.kind].draw(boss);ctx.restore()}GA=1;ga(1);BOSSES[boss.kind].draw(boss)}
    drawHoles(); drawEnemies(); drawSrings(); drawBullets(); drawAbilities(); drawEbullets(); drawAlly(); drawPlayer();
  }
  drawParticles(); drawRings();
  ctx=mainCtx;
  ctx.setTransform(1,0,0,1,0,0); ctx.globalCompositeOperation='lighter';
  try{
    hx0.globalCompositeOperation='copy'; hx0.drawImage(ec,0,0,hc0.width,hc0.height);
    bx1.globalCompositeOperation='copy'; bx1.drawImage(hc0,0,0,bc1.width,bc1.height);
    bx2.globalCompositeOperation='copy'; bx2.filter='blur(2px)'; bx2.drawImage(bc1,0,0,bc2.width,bc2.height); bx2.filter='none';
    ctx.globalAlpha=0.55; ctx.drawImage(hc0,0,0,cv.width,cv.height);
    ctx.globalAlpha=0.7; ctx.drawImage(bc1,0,0,cv.width,cv.height);
    ctx.globalAlpha=0.85; ctx.drawImage(bc2,0,0,cv.width,cv.height);
  }catch(e){}
  if(FILTER_OK){ctx.filter='saturate(0.3) brightness(1.55)';ctx.globalAlpha=0.72;ctx.drawImage(ec,0,0);ctx.filter='none'}
  else{ctx.globalAlpha=0.85;ctx.drawImage(ec,0,0)}
  ctx.globalAlpha=1;
  worldXf(ctx); drawPopups();
  ctx.setTransform(1,0,0,1,0,0);
  if(flash>0){ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(255,255,255,'+(Math.min(1,flash)*0.3)+')';ctx.fillRect(0,0,cv.width,cv.height)}
  ctx.globalCompositeOperation='source-over';
  if(vign){ctx.fillStyle=vign;ctx.fillRect(0,0,cv.width,cv.height)}
  drawHud();
}
function drawShield(e){
  const R=e.r+10,n=e.shMax,seg=TAU/n,rot=e.t*0.9;
  ctx.save();ctx.translate(e.x,e.y);ctx.lineWidth=3;
  if(e.sh>0){ctx.fillStyle=COL[BL];ctx.globalAlpha=0.06+(e.shf>0?0.18:0);ctx.beginPath();ctx.arc(0,0,R,0,TAU);ctx.fill()}
  for(let i=0;i<n;i++){const on=i<e.sh;ctx.strokeStyle=e.shf>0&&on?COL[WH]:COL[BL];ctx.globalAlpha=on?0.95:0.13;ctx.beginPath();ctx.arc(0,0,R,rot+i*seg+0.14,rot+(i+1)*seg-0.14);ctx.stroke()}
  ctx.restore();ctx.globalAlpha=1;
}
function drawEnemies(){
  ctx.lineWidth=2.6;
  for(const e of enemies){
    if(e.dead)continue; const d=ET[e.type];
    if(e.spawn>0){const k=1-e.spawn/0.65;ctx.strokeStyle=COL[d.col];ctx.globalAlpha=0.5*k;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(e.x,e.y,e.r+(1-k)*40,0,TAU);ctx.stroke();ctx.lineWidth=2.6;
      ctx.globalAlpha=(Math.sin(e.t*40)>0?0.9:0.35);ctx.save();ctx.translate(e.x,e.y);const sc=Math.max(0.2,k);ctx.scale(sc,sc);d.draw(e);ctx.restore();ctx.globalAlpha=1;continue}
    if(d.drawWorld)d.drawWorld(e);
    const col=e.hf>0?COL[WH]:COL[d.col],[ox,oy]=ghostOff(e.x,e.y);
    for(const [m,a] of [[2,0.07],[1,0.15]]){ctx.save();ctx.translate(e.x-ox*m,e.y-oy*m);ctx.globalAlpha=a;ctx.strokeStyle=col;ctx.lineWidth=2;d.draw(e);ctx.restore()}
    ctx.globalAlpha=0.9;ctx.strokeStyle=col;ctx.lineWidth=2;
    ctx.save();ctx.translate(e.x,e.y);d.draw(e);ctx.restore(); ctx.globalAlpha=1;
    if(e.shMax)drawShield(e);
  }
}
function drawBullets(){
  drawBeam();
  for(const b of bullets){const sp=Math.hypot(b.vx,b.vy)||1,ux=b.vx/sp,uy=b.vy/sp;
    let col=YE,len=16+b.r*1.6+(b.heat||0)*2.5,w=2.2+b.r*0.5+(b.heat||0)*0.45;
    if(b.kind==='sniper'){col=WH;len=80;w=b.r*0.9}else if(b.kind==='pellet'){col=EM;len=9+b.r;w=b.r*0.95}
    if(b.kind!=='sniper'){if(b.pierce>0)col=PK;else if(b.bounce>0)col=MT}
    if(b.kind==='ally'){col=CY;len=10+b.r;w=1.4+b.r*0.3}
    if(b.kind==='rear'){col=OR;len=12;w=2.6}
    ctx.strokeStyle=COL[col];ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-ux*len,b.y-uy*len);ctx.stroke();
    if(b.kind==='sniper'){ctx.strokeStyle=COL[CY];ctx.globalAlpha=0.5;ctx.lineWidth=w*2.2;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-ux*len*1.6,b.y-uy*len*1.6);ctx.stroke();ctx.globalAlpha=1}
    ctx.strokeStyle=COL[WH];ctx.lineWidth=Math.max(1.2,w*(0.35+(b.heat||0)*0.05));ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-ux*len*(0.5+(b.heat||0)*0.06),b.y-uy*len*(0.5+(b.heat||0)*0.06));ctx.stroke();
    if(b.shieldPass){ctx.strokeStyle=COL[BL];ctx.globalAlpha=0.6;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(b.x+ux*3,b.y+uy*3);ctx.lineTo(b.x-ux*len*1.2,b.y-uy*len*1.2);ctx.stroke();ctx.globalAlpha=1}
    if(b.r>7){ctx.fillStyle=COL[col];ctx.globalAlpha=0.35;ctx.beginPath();ctx.arc(b.x,b.y,b.r*0.7,0,TAU);ctx.fill();ctx.globalAlpha=1}
  }
}
function drawEbullets(){
  for(const b of ebullets){ctx.fillStyle=COL[b.c];ctx.globalAlpha=0.35;ctx.beginPath();ctx.arc(b.x,b.y,b.r*1.5,0,TAU);ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle=COL[b.c];ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,TAU);ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(b.x,b.y,b.r*0.38,0,TAU);ctx.fill()}
}
// shards: small lime diamonds, larger cyan crystals, gold faceted gems
function drawShards(){
  const blink=s=>s.life<2&&Math.sin(s.life*30)<0;
  // value 1: diamonds, batched
  ctx.strokeStyle=COL[SHD]; ctx.lineWidth=2; ctx.beginPath();
  for(const s of shards){if((s.sz&&s.sz.name!=='shard')||blink(s))continue;const c=Math.cos(s.a)*6,sn=Math.sin(s.a)*6;ctx.moveTo(s.x+c,s.y+sn);ctx.lineTo(s.x-sn*0.6,s.y+c*0.6);ctx.lineTo(s.x-c,s.y-sn);ctx.lineTo(s.x+sn*0.6,s.y-c*0.6);ctx.closePath()}
  sk(0.3);
  for(const s of shards){
    if(!s.sz||s.sz.name==='shard'||blink(s))continue;
    const z=s.sz.size,col=COL[s.sz.col];
    ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.a*0.6);ctx.strokeStyle=col;
    if(s.sz.name==='crystal'){
      // elongated hexagonal prism with a centre line
      ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(0,-z*1.3);ctx.lineTo(z*0.6,-z*0.5);ctx.lineTo(z*0.6,z*0.5);ctx.lineTo(0,z*1.3);ctx.lineTo(-z*0.6,z*0.5);ctx.lineTo(-z*0.6,-z*0.5);ctx.closePath();sk(0.28);
      ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(0,-z*1.3);ctx.lineTo(0,z*1.3);ctx.stroke();
    }else{
      // faceted gem: octagon crown with spokes, pulsing halo
      const p=0.5+0.5*Math.sin(uiTime*6+s.a*3);
      ctx.lineWidth=2.4;ctx.beginPath();for(let k=0;k<8;k++){const a=k*TAU/8;k?ctx.lineTo(Math.cos(a)*z,Math.sin(a)*z):ctx.moveTo(z,0)}ctx.closePath();sk(0.3);
      ctx.lineWidth=1.2;ctx.beginPath();for(let k=0;k<8;k+=2){const a=k*TAU/8;ctx.moveTo(Math.cos(a)*z*0.45,Math.sin(a)*z*0.45);ctx.lineTo(Math.cos(a)*z,Math.sin(a)*z)}
      for(let k=0;k<4;k++){const a=k*TAU/4+TAU/8;k?ctx.lineTo(Math.cos(a)*z*0.45,Math.sin(a)*z*0.45):ctx.moveTo(Math.cos(a)*z*0.45,Math.sin(a)*z*0.45)}ctx.closePath();ctx.stroke();
      ctx.globalAlpha=0.25+0.25*p;ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,z*1.6+p*3,0,TAU);ctx.stroke();ctx.globalAlpha=1;
    }
    ctx.restore();
  }
}
function drawPowerups(){
  for(const p of powerups){if(p.life<3&&Math.sin(p.life*20)<0)continue;const k=PUK[p.kind];ctx.strokeStyle=COL[k.c];ctx.lineWidth=2.4;
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);poly(0,0,20,6,0.15);ctx.rotate(-p.a*2);ctx.globalAlpha=0.5;poly(0,0,26,6,0);ctx.restore();ctx.globalAlpha=1;
    ctx.save();ctx.translate(p.x,p.y);ctx.strokeStyle=COL[k.c];puIcon(p.kind);ctx.restore()}
}
function drawSrings(){
  for(const s of srings){ctx.strokeStyle=COL[PU];ctx.lineWidth=s.th*1.6;ctx.globalAlpha=0.6;ctx.beginPath();ctx.arc(s.x,s.y,s.R,s.gapA+s.gapW/2,s.gapA+TAU-s.gapW/2);ctx.stroke();ctx.globalAlpha=1;ctx.strokeStyle=COL[WH];ctx.lineWidth=2;ctx.stroke()}
}
// visible tells for run upgrades, drawn in ship space (nose along +x)
function drawShipUpgrades(){
  const T=RUN.tiers,moving=Math.hypot(P.vx,P.vy)>40;
  // engine: thruster flame that grows with each tier
  if(moving||T.engine>0){const L=(moving?10:4)+T.engine*6,f=0.75+0.25*Math.sin(uiTime*50);
    ctx.strokeStyle=COL[OR];ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-8,-4);ctx.lineTo(-8-L*f,0);ctx.lineTo(-8,4);sk(0.25);
    if(T.engine>0){ctx.strokeStyle=COL[YE];ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-8,-2);ctx.lineTo(-8-L*0.55*f,0);ctx.lineTo(-8,2);ctx.stroke()}}
  // spread: one barrel tip per stream, fanned at the nose
  const n=SPREAD_N[T.spread];
  if(n>1){ctx.strokeStyle=COL[YE];ctx.lineWidth=1.6;ctx.beginPath();
    for(let k=0;k<n;k++){const o=(k-(n-1)/2),a=o*0.28,y=o*3.4;ctx.moveTo(12,y);ctx.lineTo(12+Math.cos(a)*7,y+Math.sin(a)*7)}ctx.stroke()}
  // piercing: a spike on the nose, longer per tier
  if(T.pierce>0){ctx.strokeStyle=COL[PK];ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(17,0);ctx.lineTo(17+T.pierce*4,0);ctx.stroke()}
  // shard value: gold trim along the wings
  if(T.value>0){ctx.strokeStyle=COL[YE];ctx.globalAlpha=0.35+T.value*0.12;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-8,-11);ctx.lineTo(10,-2);ctx.moveTo(-8,11);ctx.lineTo(10,2);ctx.stroke();ctx.globalAlpha=1}
}
function shipPath(){ctx.beginPath();ctx.moveTo(17,0);ctx.lineTo(-10,-13);ctx.lineTo(-4,-4);ctx.lineTo(-9,0);ctx.lineTo(-4,4);ctx.lineTo(-10,13);ctx.closePath()}
function drawPlayer(){
  if(!P.alive)return;
  if(!(P.inv>0&&Math.sin(uiTime*40)<0)){
    const [ox,oy]=ghostOff(P.x,P.y);
    for(const [m,a] of [[2,0.07],[1,0.15]]){ctx.save();ctx.translate(P.x-ox*m,P.y-oy*m);ctx.rotate(P.a);ctx.globalAlpha=a;ctx.strokeStyle=COL[CY];ctx.lineWidth=2.4;shipPath();ctx.stroke();ctx.restore()}
    ctx.globalAlpha=1;ctx.save();ctx.translate(P.x,P.y);ctx.rotate(P.a);
    drawShipUpgrades(); drawPowerTells();
    ctx.strokeStyle=COL[WH];ctx.lineWidth=2.8;shipPath();sk(0.18);
    const dt_=tier('damage');ctx.strokeStyle=COL[CY];ctx.lineWidth=1.8+dt_*0.25;ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-3,-5);ctx.lineTo(-3,5);ctx.closePath();sk(0.4+dt_*0.1);ctx.restore();
  }
  if(tier('magnet')>0&&shards.length){ctx.strokeStyle=COL[SHD];ctx.globalAlpha=0.1;ctx.lineWidth=1.2;ctx.setLineDash([6,10]);ctx.lineDashOffset=-uiTime*30;ctx.beginPath();ctx.arc(P.x,P.y,MAGNET_R[tier('magnet')],0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1}
  if(P.shieldT>0){const blink=false;if(!blink){ctx.strokeStyle=COL[BL];ctx.lineWidth=2.4;ctx.save();ctx.translate(P.x,P.y);ctx.rotate(uiTime*2);poly(0,0,28,6,0.08);ctx.restore()}}
  drawAegis();
  if(mouse.active&&!touch.used&&mode!=='title'&&!(sticks.aim&&sticks.aim.mouse)){const w=screenToWorld(mouse.x,mouse.y);ctx.strokeStyle=COL[WH];ctx.globalAlpha=0.65;ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(w.x,w.y,9,0,TAU);ctx.moveTo(w.x-15,w.y);ctx.lineTo(w.x-5,w.y);ctx.moveTo(w.x+5,w.y);ctx.lineTo(w.x+15,w.y);ctx.moveTo(w.x,w.y-15);ctx.lineTo(w.x,w.y-5);ctx.moveTo(w.x,w.y+5);ctx.lineTo(w.x,w.y+15);ctx.stroke();ctx.globalAlpha=1}
}
function drawRings(){for(const r of rings){ctx.strokeStyle=COL[r.c];ctx.globalAlpha=Math.max(0,r.life/r.ml)*0.8;ctx.lineWidth=r.w;ctx.beginPath();ctx.arc(r.x,r.y,r.r,0,TAU);ctx.stroke()}ctx.globalAlpha=1}
function drawPopups(){
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const p of popups){ctx.globalAlpha=Math.min(1,p.life*2);ctx.fillStyle=COL[p.c];ctx.font=(p.big?'700 34px ':'600 15px ')+FONT_UI;ctx.fillText(p.text,p.x,p.y)}
  ctx.globalAlpha=1;
}
function drawShip(x,y,s,c){ctx.save();ctx.translate(x,y);ctx.rotate(-Math.PI/2);ctx.scale(s,s);ctx.strokeStyle=c;ctx.lineWidth=2.2/s;ctx.beginPath();ctx.moveTo(17,0);ctx.lineTo(-10,-13);ctx.lineTo(-4,-4);ctx.lineTo(-9,0);ctx.lineTo(-4,4);ctx.lineTo(-10,13);ctx.closePath();ctx.stroke();ctx.restore()}
function drawHud(){
  if(mode==='title')return;
  ctx.setTransform(DPR,0,0,DPR,0,0); ctx.globalAlpha=1;
  // HUD scale: shrinks on short screens (a phone held sideways is only ~400 px tall)
  const fs=clamp(Math.min(SW/900,SH/640),0.58,1), compact=SH<520, L=safe.l+(compact?12:18), T=safe.t+(compact?8:14), R=SW-safe.r-(compact?12:18);
  ctx.textBaseline='top'; ctx.textAlign='left'; ctx.shadowBlur=12;
  ctx.shadowColor='#3ff3ff'; ctx.fillStyle='#e9f7ff'; ctx.font='700 '+Math.round(28*fs)+'px '+FONT_UI; ctx.fillText(fmt(score),L,T);
  ctx.shadowColor=COL[SHD]; ctx.fillStyle=COL[SHD]; ctx.font='700 '+Math.round(17*fs)+'px '+FONT_UI; ctx.fillText('×'+mult,L,T+34*fs);
  {const y=T+60*fs,z=6*fs;ctx.shadowColor=COL[YE];ctx.strokeStyle=COL[YE];ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(L+z,y+2*fs);ctx.lineTo(L+z*2,y+2*fs+z);ctx.lineTo(L+z,y+2*fs+z*2);ctx.lineTo(L,y+2*fs+z);ctx.closePath();ctx.stroke();
   ctx.fillStyle=COL[YE];ctx.font='700 '+Math.round(15*fs)+'px '+FONT_UI;ctx.fillText(fmt(RUN.bank),L+z*2+7*fs,y)}
  {const items=[];if(P.weapon)items.push([PUK[P.weapon].label,PUK[P.weapon].c,P.weaponT/MODE_T[P.weapon]]);if(P.size>0)items.push(['SIZE ×'+(P.size+1),SHD,null]);
    if(P.bounceT>0)items.push(['BOUNCE',MT,P.bounceT/15]);if(P.pierceT>0)items.push(['PIERCE',PK,P.pierceT/15]);if(P.shieldT>0)items.push(['SHIELD',BL,null]);powerHudItems(items);
    let y=T+86*fs;for(const [lb,c,f] of items){ctx.shadowColor=COL[c];ctx.fillStyle=COL[c];ctx.font='600 '+Math.round(12*fs)+'px '+FONT_UI;ctx.fillText(lb,L,y);
      if(f!=null){ctx.shadowBlur=0;ctx.globalAlpha=0.25;ctx.fillRect(L,y+16*fs,110*fs,3);ctx.globalAlpha=1;ctx.fillRect(L,y+16*fs,110*fs*clamp(f,0,1),3);ctx.shadowBlur=12;y+=28*fs}else y+=20*fs}}
  // lives, bombs, black holes: up to 3 icons, then "×N" beside one icon
  const row=(n,y,icon,col,shadow)=>{
    if(n<=0)return; const gap=24*fs;
    if(n<=3){for(let i=0;i<n;i++)icon(R-10*fs-i*gap,y,i);return}
    icon(R-10*fs,y,0);
    ctx.shadowColor=shadow;ctx.fillStyle=col;ctx.textAlign='right';ctx.textBaseline='middle';ctx.font='700 '+Math.round(15*fs)+'px '+FONT_UI;
    ctx.fillText('×'+n,R-24*fs,y);ctx.textAlign='left';ctx.textBaseline='top';
  };
  ctx.shadowColor='#ffffff';
  row(lives,T+12*fs,(x,y)=>drawShip(x,y,0.62*fs,'#e9f7ff'),'#e9f7ff','#ffffff');
  ctx.lineWidth=2;
  row(bombs,T+40*fs,(x,y)=>{ctx.shadowColor=COL[OR];ctx.strokeStyle=COL[OR];ctx.fillStyle=COL[OR];ctx.beginPath();ctx.arc(x,y,7*fs,0,TAU);ctx.stroke();ctx.beginPath();ctx.arc(x,y,2.5*fs,0,TAU);ctx.fill()},COL[OR],COL[OR]);
  row(P.bh,T+64*fs,(x,y,i)=>{ctx.shadowColor=COL[PU];ctx.strokeStyle=COL[PU];ctx.fillStyle='#000';ctx.beginPath();ctx.arc(x,y,7*fs,0,TAU);ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(x,y,10*fs,i+uiTime*2,i+uiTime*2+2.2);ctx.stroke()},COL[PU],COL[PU]);
  // center
  const Lv=LEVELS[lvl], cw=Math.min(440,SW*(compact?0.3:0.42)), cx=SW/2;
  ctx.textAlign='center'; ctx.shadowColor=Lv.css;
  if(boss&&mode!=='clearwait'){
    ctx.fillStyle='#ff6b80'; ctx.shadowColor='#ff4057'; ctx.font='400 '+Math.round(12*fs)+'px '+FONT_D; ctx.fillText(BOSS_NAMES[boss.kind],cx,T);
    const f=boss.hp/boss.maxHp,y=T+22*fs; ctx.shadowBlur=0; ctx.fillStyle='rgba(255,64,87,.18)'; ctx.fillRect(cx-cw/2,y,cw,compact?5:7);
    ctx.shadowBlur=14; ctx.fillStyle=boss.enter>0?'rgba(255,255,255,.5)':'#ff4057'; ctx.fillRect(cx-cw/2,y,cw*(boss.enter>0?clamp(1-boss.enter/boss.enterMax,0,1):f),compact?5:7);
    ctx.shadowBlur=0; ctx.fillStyle='#02030a'; for(let i=1;i<10;i++)ctx.fillRect(cx-cw/2+cw*i/10-1,y,2,compact?5:7);
  }else{
    ctx.fillStyle=Lv.css; ctx.font='400 '+Math.round(11*fs)+'px '+FONT_D; ctx.fillText('SECTOR '+String(lvl+1).padStart(2,'0')+' · '+Lv.name,cx,T);
    const f=mode==='intro'?0:clamp(levelT/Lv.dur,0,1),y=T+20*fs; ctx.shadowBlur=0; ctx.globalAlpha=0.22; ctx.fillRect(cx-cw/2,y,cw,3); ctx.globalAlpha=1; ctx.shadowBlur=10; ctx.fillRect(cx-cw/2,y,cw*f,3);
  }
  ctx.shadowBlur=0;
  // banners
  const big=Math.round(Math.min(64,SW/13,SH/9)), mid=SH*0.36;
  if(mode==='intro'){const a=clamp(introT/0.6,0,1)*clamp((2.8-introT)/0.4,0,1);ctx.globalAlpha=a;ctx.shadowBlur=24;ctx.shadowColor=Lv.css;ctx.fillStyle='#fff';
    ctx.font='600 '+Math.round(14*fs)+'px '+FONT_UI;ctx.fillText('SECTOR '+String(lvl+1).padStart(2,'0'),cx,mid-big*0.9);ctx.font='400 '+big+'px '+FONT_D;ctx.fillText(Lv.name,cx,mid-big*0.3);ctx.globalAlpha=1;ctx.shadowBlur=0}
  if(mode==='warn'){const on=Math.sin(uiTime*10)>-0.2;ctx.globalAlpha=on?1:0.35;ctx.fillStyle='rgba(255,64,87,.14)';ctx.fillRect(0,mid-big*0.7,SW,big*2.1);ctx.fillStyle='#ff4057';ctx.fillRect(0,mid-big*0.7,SW,2);ctx.fillRect(0,mid+big*1.4,SW,2);
    ctx.shadowBlur=24;ctx.shadowColor='#ff4057';ctx.fillStyle='#ff8090';ctx.font='400 '+big+'px '+FONT_D;ctx.fillText('WARNING',cx,mid-big*0.45);ctx.font='600 '+Math.round(15*fs)+'px '+FONT_UI;ctx.fillStyle='#fff';ctx.fillText('GUARDIAN INBOUND · '+BOSS_NAMES[Lv.boss],cx,mid+big*0.75);ctx.globalAlpha=1;ctx.shadowBlur=0}
  if(bannerObj&&bannerObj.text){const a=clamp(bannerObj.life/0.4,0,1);ctx.globalAlpha=a;ctx.shadowBlur=20;ctx.shadowColor=COL[bannerObj.c];ctx.fillStyle=COL[bannerObj.c];ctx.font='400 '+Math.round(big*0.5)+'px '+FONT_D;ctx.fillText(bannerObj.text,cx,mid+big*1.6);ctx.globalAlpha=1;ctx.shadowBlur=0}
  drawSticks();
}

// ---- on-screen joysticks (screen space)
const stickVis={move:0,aim:0}; let stickLast=0;
function drawSticks(){
  const now=performance.now(),dt=Math.min(0.1,(now-stickLast)/1000);stickLast=now;
  const live=inGame()&&!paused&&mode!=='title';
  for(const side of ['move','aim']){
    const h=stickHome(side),t=sticks[side];
    let target=0;
    if(live){
      if(t)target=1;
      else if(touch.used)target=STICK.idleAlpha;
      else if(side==='aim'&&mouse.active&&Math.hypot(mouse.x-h.x,mouse.y-h.y)<STICK.reveal)target=0.85;
    }
    stickVis[side]+=(target-stickVis[side])*Math.min(1,dt*(target>stickVis[side]?14:5));
    if(stickVis[side]<0.02)continue;
    const cx=t?t.ox:h.x,cy=t?t.oy:h.y;let kx=0,ky=0;
    if(t){kx=t.x-t.ox;ky=t.y-t.oy;const l=Math.hypot(kx,ky);if(l>h.r){kx*=h.r/l;ky*=h.r/l}}
    drawStick(cx,cy,h.r,kx,ky,side==='move'?'#3ff3ff':'#ff3fd2',stickVis[side],side);
  }
  document.documentElement.style.setProperty('--stick-r',stickR()+'px');
}
function drawStick(cx,cy,r,kx,ky,col,alpha,side){
  const c=ctx,push=Math.hypot(kx,ky)/r,dir=Math.atan2(ky,kx),k=r*0.4;
  c.save();c.translate(cx,cy);c.globalAlpha=alpha;c.lineCap='round';
  // base: tinted glass disc, ring and tick marks
  const g=c.createRadialGradient(0,0,r*0.2,0,0,r);g.addColorStop(0,'rgba(8,14,34,0.10)');g.addColorStop(1,col+'22');
  c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
  c.shadowColor=col;c.shadowBlur=10;c.strokeStyle=col;c.globalAlpha=alpha*0.6;c.lineWidth=2;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
  c.shadowBlur=0;c.globalAlpha=alpha*0.25;c.lineWidth=1;c.beginPath();c.arc(0,0,r+6,0,TAU);c.stroke();
  c.globalAlpha=alpha*0.45;c.lineWidth=1.5;c.beginPath();
  for(let i=0;i<8;i++){const a=i*TAU/8,l0=i%2?r-5:r-9;c.moveTo(Math.cos(a)*l0,Math.sin(a)*l0);c.lineTo(Math.cos(a)*(r-1),Math.sin(a)*(r-1))}c.stroke();
  // lit arc in the push direction
  if(push>STICK.deadzone){c.globalAlpha=alpha*Math.min(1,push*1.3);c.shadowBlur=14;c.lineWidth=4;c.beginPath();c.arc(0,0,r,dir-0.5,dir+0.5);c.stroke();c.shadowBlur=0}
  // knob
  c.translate(kx,ky);c.globalAlpha=alpha;
  c.fillStyle=col+'2e';c.beginPath();c.arc(0,0,k,0,TAU);c.fill();
  c.shadowColor=col;c.shadowBlur=16;c.strokeStyle='#e9f7ff';c.lineWidth=2;c.beginPath();c.arc(0,0,k,0,TAU);c.stroke();c.shadowBlur=0;
  c.strokeStyle=col;c.lineWidth=1.8;c.beginPath();
  if(side==='move'){ // four chevrons
    for(let i=0;i<4;i++){const a=i*TAU/4,ca=Math.cos(a),sa=Math.sin(a),d=k*0.55,w=k*0.2;
      c.moveTo(ca*(d-w)-sa*w,sa*(d-w)+ca*w);c.lineTo(ca*d,sa*d);c.lineTo(ca*(d-w)+sa*w,sa*(d-w)-ca*w)}
  }else{ // crosshair
    c.moveTo(k*0.36,0);c.arc(0,0,k*0.36,0,TAU);
    for(let i=0;i<4;i++){const a=i*TAU/4;c.moveTo(Math.cos(a)*k*0.5,Math.sin(a)*k*0.5);c.lineTo(Math.cos(a)*k*0.78,Math.sin(a)*k*0.78)}
  }
  c.stroke();c.restore();
}
