// Vector Rift · Constants, helpers, sector definitions and canvas setup
'use strict';

// ================= constants & utils
const W=1600,H=1000,TAU=Math.PI*2;
const COL=['#3ff3ff','#ff3fd2','#6dff6a','#ff9a2e','#ffe94a','#a66bff','#ffffff','#ff4057','#4a8bff','#ff7ab8','#c8ff5a','#7dffd8','#ff6a3d'];
const RGB=COL.map(h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255]);
const CY=0,MG=1,GR=2,OR=3,YE=4,PU=5,WH=6,RD=7,BL=8,PK=9,SHD=10,MT=11,EM=12;
const FONT_UI='"Chakra Petch","Segoe UI",sans-serif', FONT_D='Michroma,"Arial Black",sans-serif';
const reduceMotion=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand=(a,b)=>a+Math.random()*(b-a);
const rint=(a,b)=>Math.floor(rand(a,b+1));
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const d2=(ax,ay,bx,by)=>{const dx=ax-bx,dy=ay-by;return dx*dx+dy*dy};
const pick=a=>a[Math.random()*a.length|0];
const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
const fmt=n=>Math.floor(n).toLocaleString('en-US');
function segDist2(px,py,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1,l=dx*dx+dy*dy;let t=l?((px-x1)*dx+(py-y1)*dy)/l:0;t=clamp(t,0,1);return d2(px,py,x1+dx*t,y1+dy*t)}
const store={get(k,d){try{const v=localStorage.getItem('vrift.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('vrift.'+k,JSON.stringify(v))}catch(e){}}};
let best=store.get('best',0), unlocked=clamp(store.get('unlocked',1),1,5);

const LEVELS=[
 {name:'PERIMETER',grid:'#1d5cff',css:'#3ff3ff',dur:55,trickle:[1.25,0.65],evInt:[7.5,4.8],pool:[['drifter',3,0],['chaser',3,6]],shieldP:0.06,events:['ring','corners','swarm'],boss:'warden',root:45,tempo:116},
 {name:'FOUNDRY',grid:'#13a058',css:'#6dff6a',dur:60,trickle:[1.1,0.55],evInt:[7,4.3],pool:[['drifter',2,0],['chaser',3,0],['evader',2,4],['dart',1.5,14],['phalanx',1.2,18]],shieldP:0.12,events:['ring','corners','swarm','dartwall','phalanx'],boss:'hive',root:43,tempo:122},
 {name:'NEST',grid:'#b0188f',css:'#ff3fd2',dur:62,trickle:[1.0,0.5],evInt:[6.5,4],pool:[['chaser',3,0],['evader',1.5,0],['splitter',2.5,0],['serpent',1,10],['dart',1,0],['drifter',1,0],['phalanx',1,0],['juggernaut',0.5,12]],shieldP:0.18,events:['ring','swarm','serpents','corners','dartwall','phalanx','heavy'],boss:'coil',root:41,tempo:126},
 {name:'FRACTURE',grid:'#c75f0c',css:'#ff9a2e',dur:64,trickle:[0.95,0.48],evInt:[6.2,3.8],pool:[['chaser',3,0],['evader',1.5,0],['splitter',1.2,0],['dart',2,0],['mine',1.4,0],['singularity',0.5,8],['phalanx',1.2,0],['juggernaut',0.6,0]],shieldP:0.25,events:['ring','swarm','mines','well','dartwall','corners','phalanx','heavy'],boss:'prism',root:46,tempo:130},
 {name:'NULL',grid:'#6a2cff',css:'#c49bff',dur:70,trickle:[0.9,0.42],evInt:[6,3.4],pool:[['drifter',1,0],['chaser',3,0],['evader',2,0],['splitter',1.5,0],['dart',1.5,0],['serpent',0.8,0],['mine',1,0],['singularity',0.5,6],['phalanx',1.2,0],['juggernaut',0.7,0]],shieldP:0.32,events:['ring','swarm','mines','well','serpents','dartwall','corners','phalanx','heavy'],boss:'null',root:40,tempo:136},
];
const BOSS_NAMES={warden:'WARDEN',hive:'THE HIVE',coil:'COIL',prism:'PRISM',null:'NULL'};

// ================= canvas
const $=id=>document.getElementById(id);
const cv=$('game'), mainCtx=cv.getContext('2d'); let ctx=mainCtx;
const bc1=document.createElement('canvas'), bx1=bc1.getContext('2d');
const bc2=document.createElement('canvas'), bx2=bc2.getContext('2d');
let QUAL=1;   // render resolution scale; main.js lowers it if the frame rate can't keep up
let SCALE_BASE=1,camZoom=1;   // the view scale is SCALE_BASE*camZoom; the camera pushes in when a guardian transforms
let SW=1,SH=1,DPR=1,SCALE=1,safe={t:0,r:0,b:0,l:0},vign=null;
function resize(){
  DPR=Math.min(window.devicePixelRatio||1,1.5)*QUAL; SW=window.innerWidth||800; SH=window.innerHeight||600;
  cv.width=Math.round(SW*DPR); cv.height=Math.round(SH*DPR);
  bc1.width=Math.max(1,cv.width>>2); bc1.height=Math.max(1,cv.height>>2);
  bc2.width=Math.max(1,cv.width>>3); bc2.height=Math.max(1,cv.height>>3);
  if(typeof ec!=='undefined'){ec.width=cv.width;ec.height=cv.height;hc0.width=Math.max(1,cv.width>>1);hc0.height=Math.max(1,cv.height>>1)}
  if(typeof spaceCv!=='undefined'){spaceCv.width=Math.round(SW*Math.min(DPR,1.25));spaceCv.height=Math.round(SH*Math.min(DPR,1.25));if(typeof glResize==='function')glResize()}
  SCALE_BASE=SH>SW?SW/640:Math.min(SW/1300,SH/820);SCALE=SCALE_BASE*camZoom;
  try{vign=ctx.createRadialGradient(cv.width/2,cv.height/2,Math.min(cv.width,cv.height)*0.32,cv.width/2,cv.height/2,Math.hypot(cv.width,cv.height)*0.6);vign.addColorStop(0,'rgba(0,0,0,0)');vign.addColorStop(1,'rgba(0,0,0,0.55)')}catch(e){vign=null}
  try{const cs=getComputedStyle($('safe'));safe={t:parseFloat(cs.paddingTop)||0,r:parseFloat(cs.paddingRight)||0,b:parseFloat(cs.paddingBottom)||0,l:parseFloat(cs.paddingLeft)||0}}catch(e){}
}
window.addEventListener('resize',resize);
