// Vector Rift · Spacetime curvature field, deep-space backdrop, WebGL lensing, fabric grid
'use strict';

// ================= spacetime field (damped wave equation on a height field)
const WC=10,WX=W/WC+1,WY=H/WC+1,WN=WX*WY;
const wh=new Float32Array(WN),wv=new Float32Array(WN);
let waterAcc=0,sinks=[],pend=[],flashLights=[],tint=[63,140,255];
function waterStep(dt){
  const c2=(200*200)/(WC*WC),K=1.6,damp=Math.exp(-1.25*dt),mu=0.06;
  for(let i=0;i<WX;i++){wh[i]=wh[i+WX];wh[(WY-1)*WX+i]=wh[(WY-2)*WX+i]}
  for(let j=0;j<WY;j++){const r=j*WX;wh[r]=wh[r+1];wh[r+WX-1]=wh[r+WX-2]}
  for(let j=1;j<WY-1;j++){let k=j*WX+1;for(let i=1;i<WX-1;i++,k++){
    const lap=wh[k-1]+wh[k+1]+wh[k-WX]+wh[k+WX]-4*wh[k],lv=wv[k-1]+wv[k+1]+wv[k-WX]+wv[k+WX]-4*wv[k];
    wv[k]=(wv[k]+(c2*lap-K*wh[k])*dt+mu*lv)*damp}}
  for(let k=0;k<WN;k++){const v=wh[k]+wv[k]*dt;wh[k]=v>80?80:v<-80?-80:v}
  for(const s of sinks){const r=s.r,r2=r*r,i0=Math.max(1,Math.floor((s.x-r)/WC)),i1=Math.min(WX-2,Math.ceil((s.x+r)/WC)),j0=Math.max(1,Math.floor((s.y-r)/WC)),j1=Math.min(WY-2,Math.ceil((s.y+r)/WC));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=i*WC-s.x,dy=j*WC-s.y,dd=dx*dx+dy*dy;if(dd>=r2)continue;const t=1-dd/r2,p=t*t,k=j*WX+i;wh[k]+=(-s.depth*p-wh[k])*Math.min(1,dt*5*p)}}
}
// impact: a smooth dimple in spacetime; tiny pips are ignored to keep the field calm
function drop(x,y,amp,r){
  if(r<=24&&Math.abs(amp)<3.2)return;
  amp*=0.6;r=Math.max(36,r*1.5);
  const r2=r*r,i0=Math.max(0,Math.floor((x-r)/WC)),i1=Math.min(WX-1,Math.ceil((x+r)/WC)),j0=Math.max(0,Math.floor((y-r)/WC)),j1=Math.min(WY-1,Math.ceil((y+r)/WC));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=i*WC-x,dy=j*WC-y,dd=dx*dx+dy*dy;if(dd>=r2)continue;const t=1-dd/r2;wh[j*WX+i]-=amp*t*t}
}
function gridImpulse(x,y,force,rad){drop(x,y,clamp(force/24,-70,70),clamp(rad*0.32,18,150))}
function gridPull(x,y,str,rad){sinks.push({x,y,depth:str*0.045,r:rad*0.5})}
function splashRing(){}
function light(){}
function hAt(x,y){const fx=clamp(x/WC,0,WX-1.001),fy=clamp(y/WC,0,WY-1.001),i=fx|0,j=fy|0,tx=fx-i,ty=fy-j,k=j*WX+i;return(wh[k]*(1-tx)+wh[k+1]*tx)*(1-ty)+(wh[k+WX]*(1-tx)+wh[k+WX+1]*tx)*ty}
const _sl={x:0,y:0};
function slope(x,y){_sl.x=(hAt(x+WC,y)-hAt(x-WC,y))/(2*WC);_sl.y=(hAt(x,y+WC)-hAt(x,y-WC))/(2*WC);return _sl}
function wavePush(o,k,dt){const g=slope(o.x,o.y);o.x-=g.x*k*0.45*dt;o.y-=g.y*k*0.45*dt}
function hexRgb(h){return[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]}

// ---- deep-space backdrop (painted once per sector, seeded)
const BGM=700,BGS=0.7,bgC=document.createElement('canvas');
bgC.width=Math.round((W+2*BGM)*BGS);bgC.height=Math.round((H+2*BGM)*BGS);
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function paintBg(hex,seed){
  const g=bgC.getContext('2d'); if(!g||!g.createRadialGradient)return; const R=mulberry(seed*7919+13);const rr=(a,b)=>a+R()*(b-a);
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.fillStyle='#010208';g.fillRect(0,0,bgC.width,bgC.height);
  g.setTransform(BGS,0,0,BGS,BGM*BGS,BGM*BGS);g.globalCompositeOperation='lighter';
  const [tr,tg,tb]=hexRgb(hex),neb=[[tr,tg,tb],[tr,tg,tb],[42,22,96],[14,40,96],[90,20,70]];
  for(let i=0;i<14;i++){const c=neb[i%neb.length],x=rr(-400,W+400),y=rr(-300,H+300),r=rr(260,760),a=rr(0.035,0.11);
    const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${c[0]},${c[1]},${c[2]},${a})`);gr.addColorStop(0.55,`rgba(${c[0]},${c[1]},${c[2]},${a*0.35})`);gr.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=gr;g.beginPath();g.ellipse(x,y,r,r*rr(0.45,1),rr(0,TAU),0,TAU);g.fill()}
  const sc=['#ffffff','#d6e4ff','#ffeacc','#aec9ff','#ffd2e8'];
  for(let i=0;i<5200;i++){g.globalAlpha=rr(0.08,0.35);g.fillStyle=sc[i%5];const x=rr(-BGM,W+BGM),y=rr(-BGM,H+BGM);g.fillRect(x,y,1.2,1.2)}
  for(let i=0;i<1300;i++){const s=Math.pow(R(),3)*2.4+0.6;g.globalAlpha=rr(0.35,1);g.fillStyle=sc[i%5];g.beginPath();g.arc(rr(-BGM,W+BGM),rr(-BGM,H+BGM),s,0,TAU);g.fill()}
  for(let i=0;i<28;i++){const x=rr(-BGM,W+BGM),y=rr(-BGM,H+BGM),c=sc[i%5],r=rr(10,26);g.globalAlpha=1;const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,0.9)');gr.addColorStop(0.15,'rgba(200,220,255,0.35)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);
    g.strokeStyle=c;g.globalAlpha=0.35;g.lineWidth=1;g.beginPath();g.moveTo(x-r*2.2,y);g.lineTo(x+r*2.2,y);g.moveTo(x,y-r*2.2);g.lineTo(x,y+r*2.2);g.stroke()}
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
  glUploadBg();
}

// ---- WebGL lensing: the starfield is refracted through the curvature field
const spaceCv=$('space');let gl=null,glP=null,glBg=null,glF=null,glU={};
const fbuf=new Uint8Array(WN*4);
function glInit(){
  try{gl=spaceCv.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:false})}catch(e){gl=null}
  if(!gl)return;
  const vs='attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*0.5+0.5,0.5-p.y*0.5);gl_Position=vec4(p,0.,1.);}';
  const fs=`precision mediump float;varying vec2 v;uniform sampler2D bg;uniform sampler2D fld;uniform vec2 res;uniform vec2 cam;uniform float sc;uniform vec4 br;uniform vec3 tint;
  void main(){vec2 wp=(v*res-res*0.5)/sc+cam;vec2 fuv=(wp/${WC}.0+0.5)/vec2(${WX}.0,${WY}.0);vec4 f=texture2D(fld,fuv);
  float m=step(0.0,wp.x)*step(wp.x,${W}.0)*step(0.0,wp.y)*step(wp.y,${H}.0);
  vec2 off=(f.rg-0.50196)*127.5*m;float h=(f.b-0.50196)*102.0*m;
  vec2 uv=(wp+off-br.xy)/br.zw;vec2 ca=off*0.11/br.zw;
  vec3 c=vec3(texture2D(bg,uv+ca).r,texture2D(bg,uv).g,texture2D(bg,uv-ca).b);
  float l=length(off);
  c*=clamp(1.0+h*0.03,0.0,1.3);
  float ring=smoothstep(14.0,40.0,l)*(1.0-smoothstep(52.0,63.0,l));
  c+=tint*smoothstep(6.0,48.0,l)*0.06+vec3(0.8,0.86,1.0)*ring*0.09;
  gl_FragColor=vec4(c,1.0);}`;
  const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
  try{
    glP=gl.createProgram();gl.attachShader(glP,sh(gl.VERTEX_SHADER,vs));gl.attachShader(glP,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(glP);
    if(!gl.getProgramParameter(glP,gl.LINK_STATUS))throw new Error('link');gl.useProgram(glP);
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const pl=gl.getAttribLocation(glP,'p');gl.enableVertexAttribArray(pl);gl.vertexAttribPointer(pl,2,gl.FLOAT,false,0,0);
    for(const n of ['bg','fld','res','cam','sc','br','tint'])glU[n]=gl.getUniformLocation(glP,n);
    const mk=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t};
    glBg=mk();glF=mk();gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    gl.uniform1i(glU.bg,0);gl.uniform1i(glU.fld,1);
  }catch(e){gl=null}
}
function glUploadBg(){if(!gl)return;try{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,glBg);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bgC)}catch(e){}}
const LENS=300;
function drawSpace(){
  if(!gl)return false;
  for(let j=0;j<WY;j++){const ym=j?-WX:0,yp=j<WY-1?WX:0;for(let i=0;i<WX;i++){const k=j*WX+i,xm=i?k-1:k,xp=i<WX-1?k+1:k,p=k*4;
    let ox=-(wh[xp]-wh[xm])/(2*WC)*LENS,oy=-(wh[k+yp]-wh[k+ym])/(2*WC)*LENS,h=wh[k];
    ox=ox>62?62:ox<-62?-62:ox;oy=oy>62?62:oy<-62?-62:oy;h=h>49?49:h<-49?-49:h;
    fbuf[p]=128+ox*2;fbuf[p+1]=128+oy*2;fbuf[p+2]=128+h*2.5;fbuf[p+3]=255}}
  gl.viewport(0,0,spaceCv.width,spaceCv.height);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,glF);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,WX,WY,0,gl.RGBA,gl.UNSIGNED_BYTE,fbuf);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,glBg);
  gl.uniform2f(glU.res,SW,SH);gl.uniform2f(glU.cam,camX-shX/SCALE,camY-shY/SCALE);gl.uniform1f(glU.sc,SCALE);
  gl.uniform4f(glU.br,-BGM,-BGM,W+2*BGM,H+2*BGM);gl.uniform3f(glU.tint,tint[0]/255,tint[1]/255,tint[2]/255);
  gl.drawArrays(gl.TRIANGLES,0,3);
  return true;
}

// ---- fabric mesh: lines pinch toward wells and fade as they sink
const GLS=40,GNX=W/GLS+1,GNY=H/GLS+1,GNN=GNX*GNY;
const gpx=new Float32Array(GNN),gpy=new Float32Array(GNN),gph=new Float32Array(GNN);
const GA_MIN=[0.04,0.09,0.17],GA_MAJ=[0.09,0.2,0.34];
function drawGrid(color){
  for(let j=0;j<GNY;j++)for(let i=0;i<GNX;i++){
    const x=i*GLS,y=j*GLS,q=j*GNX+i,edge=i===0||j===0||i===GNX-1||j===GNY-1;
    if(edge){gpx[q]=x;gpy[q]=y;gph[q]=0;continue}
    const k=Math.min(WY-1,j*4)*WX+Math.min(WX-1,i*4),h=wh[k];
    const gx=(wh[k+1]-wh[k-1])/(2*WC),gy=(wh[k+WX]-wh[k-WX])/(2*WC);
    gpx[q]=x-clamp(gx*110,-36,36);gpy[q]=y-clamp(gy*110,-36,36);gph[q]=h;
  }
  ctx.strokeStyle=color;
  for(let maj=0;maj<2;maj++)for(let band=0;band<3;band++){
    ctx.globalAlpha=(maj?GA_MAJ:GA_MIN)[band];ctx.lineWidth=maj?1.6:1;ctx.beginPath();
    for(let j=0;j<GNY;j++){if((j%4===0)!==!!maj)continue;for(let i=0;i<GNX-1;i++){const a=j*GNX+i,b=a+1,av=(gph[a]+gph[b])*0.5,bd=av<-3?0:av>3?2:1;if(bd!==band)continue;ctx.moveTo(gpx[a],gpy[a]);ctx.lineTo(gpx[b],gpy[b])}}
    for(let i=0;i<GNX;i++){if((i%4===0)!==!!maj)continue;for(let j=0;j<GNY-1;j++){const a=j*GNX+i,b=a+GNX,av=(gph[a]+gph[b])*0.5,bd=av<-3?0:av>3?2:1;if(bd!==band)continue;ctx.moveTo(gpx[a],gpy[a]);ctx.lineTo(gpx[b],gpy[b])}}
    ctx.stroke();
  }
  ctx.globalAlpha=1;
}
