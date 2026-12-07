// Vector Rift · Power-up table, pickup effects and icons
'use strict';

// ================= power-ups
const PUK={
 spread:{c:YE,label:'SPREAD',w:3},rapid:{c:CY,label:'RAPID',w:3},beam:{c:MG,label:'BEAM',w:1.2},
 size:{c:SHD,label:'SIZE UP',w:2.5},bounce:{c:MT,label:'BOUNCE',w:2},pierce:{c:PK,label:'PIERCE',w:2},
 hole:{c:PU,label:'+1 BLACK HOLE',w:1.6},shield:{c:BL,label:'SHIELD',w:1.6},bomb:{c:OR,label:'+1 BOMB',w:1.2},life:{c:GR,label:'+1 LIFE',w:0.4},
 nova:{c:WH,label:'NOVA',w:0}};   // hidden reward: weight stays 0 until it is earned (see achievements.js)
const NOVA_T=12;
const MODE_T={spread:15,rapid:15,beam:7};
function spawnPowerup(x,y){
  let tot=0;for(const k in PUK)tot+=PUK[k].w;let r=Math.random()*tot,kind='spread';for(const k in PUK){r-=PUK[k].w;if(r<=0){kind=k;break}}
  if(x==null){const p=spawnPos(260);x=p[0];y=p[1]}
  powerups.push({x,y,vx:rand(-30,30),vy:rand(-30,30),kind,life:12,a:0});
}
function collectPowerup(p){
  const k=PUK[p.kind];
  switch(p.kind){
    case 'bomb':bombs++;break; case 'life':lives++;break; case 'shield':P.shieldT=Math.max(P.shieldT,1);break;
    case 'hole':P.bh=Math.min(5,P.bh+1);break;
    case 'nova':P.novaT=NOVA_T;for(const c of [MG,CY,YE,GR])burst(p.x,p.y,c,26,520,0.8);addRing(p.x,p.y,WH,260,0.6,4);break;
    case 'size':P.size=Math.min(6,P.size+1);break;
    case 'bounce':P.bounceT=Math.min(30,P.bounceT+15);break;
    case 'pierce':P.pierceT=Math.min(30,P.pierceT+15);break;
    default:if(P.weapon===p.kind){P.weaponT=Math.min(MODE_T[p.kind]*2,P.weaponT+MODE_T[p.kind])}else{P.weapon=p.kind;P.weaponT=MODE_T[p.kind]}
  }
  burst(p.x,p.y,k.c,40,400,0.7); addRing(p.x,p.y,k.c,90,0.4); drop(p.x,p.y,-12,40); if(p.kind==='shield')sfx.shield_up();else sfx.powerup();
}
// small line icons drawn inside each pickup
function puIcon(k){
  ctx.lineWidth=2;ctx.beginPath();
  switch(k){
    case 'spread':for(const a of [-0.5,0,0.5]){ctx.moveTo(-8,0);ctx.lineTo(-8+Math.cos(a)*17,Math.sin(a)*17)}break;
    case 'rapid':for(const y of [-5,0,5]){ctx.moveTo(-9,y);ctx.lineTo(-3,y);ctx.moveTo(2,y);ctx.lineTo(8,y)}break;
    case 'beam':ctx.stroke();ctx.lineWidth=4.5;ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(10,0);break;
    case 'size':ctx.moveTo(3,0);ctx.arc(0,0,3,0,TAU);ctx.moveTo(8,0);ctx.arc(0,0,8,0,TAU);break;
    case 'bounce':ctx.moveTo(-10,4);ctx.lineTo(-4,-5);ctx.lineTo(2,4);ctx.lineTo(8,-5);break;
    case 'pierce':ctx.moveTo(-10,0);ctx.lineTo(10,0);ctx.moveTo(6,-4);ctx.lineTo(10,0);ctx.lineTo(6,4);ctx.moveTo(-1,-7);ctx.lineTo(-1,7);break;
    case 'hole':ctx.moveTo(4,0);ctx.arc(0,0,4,0,TAU);ctx.moveTo(9,0);ctx.arc(0,0,9,0,TAU*0.78);break;
    case 'shield':for(let i=0;i<6;i++){const a=i*TAU/6;i?ctx.lineTo(Math.cos(a)*8,Math.sin(a)*8):ctx.moveTo(8,0)}ctx.closePath();break;
    case 'bomb':ctx.moveTo(7,0);ctx.arc(0,0,7,0,TAU);ctx.moveTo(2.5,0);ctx.arc(0,0,2.5,0,TAU);break;
    case 'nova':for(let i=0;i<8;i++){const a=i*TAU/8,r=i%2?3.5:10;i?ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r):ctx.moveTo(r,0)}ctx.closePath();break;
    case 'life':ctx.moveTo(0,-9);ctx.lineTo(7,6);ctx.lineTo(0,3);ctx.lineTo(-7,6);ctx.closePath();break;
  }
  ctx.stroke();
}
