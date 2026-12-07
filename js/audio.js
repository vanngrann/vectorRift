// Vector Rift · Audio engine: sample playback from the manifest, synth fallback, music
'use strict';

// ================= audio
// Every sound goes through playKey(key). If a file for that key is listed in
// sound-manifest.js and loads, it plays; otherwise the built-in synth version plays.
const Snd={ac:null,master:null,sfx:null,mus:null,noise:null,muted:store.get('muted',false),last:{}};
const SOUNDS=window.VR_SOUNDS||{}, MUSIC=window.VR_MUSIC||{};
// Overall loudness of all music (0 to 1). Each track's own level is "vol" in sound-manifest.js.
const MUSIC_LEVEL=0.6;

const Samples={};
// several keys can share one file (e.g. every sector uses the same loop); each file loads once
const fileEntries={}, fileKeys={};
function decodeSample(k){
  const s=Samples[k]; if(!s||!s.ab||s.buf||s.decoding||!Snd.ac)return; s.decoding=true;
  Snd.ac.decodeAudioData(s.ab).then(buf=>{if(s.gone)return;s.buf=buf;s.ab=null;for(const kk of fileKeys[s.file]||[k])musSampleReady(kk)}).catch(()=>{s.bad=true});
}
// Sound effects are small and all load up front. Music loads on demand: only the tracks
// the current sector needs are fetched and decoded, and the rest are released, so memory
// holds three or four decoded loops instead of all eleven.
const fromDisk=location.protocol==='file:';
function loadEntry(k,v){
  if(!v||!v.file)return;
  const ks=fileKeys[v.file]=fileKeys[v.file]||[]; if(!ks.includes(k))ks.push(k);
  if(fileEntries[v.file]){Samples[k]=fileEntries[v.file].ready?fileEntries[v.file]:Samples[k];return}
  const entry=fileEntries[v.file]={file:v.file};
  const publish=()=>{entry.ready=true;for(const kk of fileKeys[v.file])Samples[kk]=entry};
  if(fromDisk){
    // opened straight from disk: browsers block fetch() for file:// pages, so use <audio> elements
    const a=new Audio();a.preload='auto';a.src=v.file;
    a.addEventListener('canplaythrough',()=>{if(entry.el||entry.gone)return;entry.el=a;publish();for(const kk of fileKeys[v.file])musSampleReady(kk)},{once:true});return;
  }
  fetch(v.file).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()}).then(ab=>{if(entry.gone)return;entry.ab=ab;publish();decodeSample(k)}).catch(()=>{});
}
function loadSamples(){
  if(window.VR_INLINE)return;
  for(const [k,v] of Object.entries(SOUNDS))loadEntry('sfx:'+k,v);
  musNeed(['title','sector1','boss1']);
}
// keep only these music tracks (plus whatever is playing) in memory
function musNeed(keys){
  if(window.VR_INLINE)return;
  const keep=new Set(keys.map(k=>(MUSIC[k]||{}).file).filter(Boolean));
  if(typeof musCur!=='undefined'&&musCur&&musCur.file)keep.add(musCur.file);
  for(const [k,v] of Object.entries(MUSIC)){
    if(!v||!v.file)continue;
    if(keep.has(v.file)){if(keys.includes(k))loadEntry('mus:'+k,v);continue}
    const e=fileEntries[v.file]; if(!e)continue;
    e.gone=true;e.buf=null;e.ab=null;if(e.el){try{e.el.pause();e.el.removeAttribute('src');e.el.load()}catch(_){}e.el=null}
    delete fileEntries[v.file];for(const kk of fileKeys[v.file]||[])delete Samples[kk];
  }
}
function ensureAudio(){
  if(Snd.ac){if(Snd.ac.state==='suspended')Snd.ac.resume();return}
  try{
    const AC=window.AudioContext||window.webkitAudioContext; if(!AC)return;
    const ac=new AC(); Snd.ac=ac;
    const comp=ac.createDynamicsCompressor(); comp.threshold.value=-12; comp.ratio.value=5; comp.connect(ac.destination);
    Snd.master=ac.createGain(); Snd.master.gain.value=Snd.muted?0:0.75; Snd.master.connect(comp);
    Snd.sfx=ac.createGain(); Snd.sfx.gain.value=0.9*OPT.sfx; Snd.sfx.connect(Snd.master);
    Snd.mus=ac.createGain(); Snd.mus.gain.value=MUSIC_LEVEL*OPT.music;
    Snd.musLP=ac.createBiquadFilter(); Snd.musLP.type='lowpass'; Snd.musLP.frequency.value=20000; Snd.musLP.Q.value=0.5;
    Snd.musMenu=ac.createGain(); Snd.musDuck=ac.createGain();
    Snd.mus.connect(Snd.musLP); Snd.musLP.connect(Snd.musMenu); Snd.musMenu.connect(Snd.musDuck); Snd.musDuck.connect(Snd.master);
    Snd.noise=makeNoise(ac);
    for(const k in Samples)decodeSample(k);
  }catch(e){Snd.ac=null}
}
function makeNoise(ac){const len=ac.sampleRate;const buf=ac.createBuffer(1,len,ac.sampleRate);const d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;return buf}
function can(k,gap){const t=performance.now()/1000;if(Snd.last[k]&&t-Snd.last[k]<gap)return false;Snd.last[k]=t;return true}
function osc(type,f1,f2,dur,vol,dest,when=0,att=0.004){
  const ac=Snd.ac; if(!ac||Snd.muted)return; const t=ac.currentTime+Math.max(0,when);
  const o=ac.createOscillator(),g=ac.createGain(); o.type=type; o.frequency.setValueAtTime(f1,t);
  if(f2&&f2!==f1)o.frequency.exponentialRampToValueAtTime(Math.max(1,f2),t+dur);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+att); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g); g.connect(dest||Snd.sfx); o.start(t); o.stop(t+dur+0.03);
}
function nz(dur,vol,f1,f2,ft='lowpass',q=0.8,dest,when=0){
  const ac=Snd.ac; if(!ac||!Snd.noise||Snd.muted)return; const t=ac.currentTime+Math.max(0,when);
  const s=ac.createBufferSource(); s.buffer=Snd.noise; s.loop=true;
  const f=ac.createBiquadFilter(); f.type=ft; f.Q.value=q; f.frequency.setValueAtTime(f1,t); if(f2&&f2!==f1)f.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+dur);
  const g=ac.createGain(); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+0.005); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  s.connect(f); f.connect(g); g.connect(dest||Snd.sfx); s.start(t,Math.random()*0.5); s.stop(t+dur+0.03);
}
function synth(type,freq,dur,vol,cut,when,dest){
  const ac=Snd.ac; if(!ac||Snd.muted)return; const t=ac.currentTime+Math.max(0,when);
  const o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain(); o.type=type; o.frequency.value=freq;
  f.type='lowpass'; f.Q.value=6; f.frequency.setValueAtTime(cut*3,t); f.frequency.exponentialRampToValueAtTime(cut,t+dur*0.7);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+0.006); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(f); f.connect(g); g.connect(dest||Snd.mus); o.start(t); o.stop(t+dur+0.03);
}
let beamLoop=null,beamSeen=0;
function playKey(key,fallback){
  if(Snd.muted)return; const s=Samples['sfx:'+key],m=SOUNDS[key]||{vol:0.5};
  if(s&&Snd.ac&&s.buf){const src=Snd.ac.createBufferSource(),g=Snd.ac.createGain();src.buffer=s.buf;g.gain.value=m.vol;src.connect(g);g.connect(Snd.sfx);src.start();return src}
  if(s&&s.el){const a=s.el.cloneNode();a.volume=clamp(m.vol*0.7,0,1);a.play().catch(()=>{});return null}
  if(Snd.ac)fallback();
  return null;
}
// the synth recipe for each sound key (also used to render the placeholder files)
const sfx={
  shoot(){if(can('shoot',0.065))playKey('shoot',()=>osc('square',1300,640,0.045,0.016))},
  beam(){beamSeen=performance.now();const s=Samples['sfx:beam'];
    if(s&&s.buf&&Snd.ac){if(!beamLoop&&!Snd.muted){const src=Snd.ac.createBufferSource(),g=Snd.ac.createGain();src.buffer=s.buf;src.loop=true;g.gain.value=(SOUNDS.beam||{vol:0.5}).vol;src.connect(g);g.connect(Snd.sfx);src.start();beamLoop=src}return}
    if(can('beam',0.11))playKey('beam',()=>{osc('sawtooth',96,92,0.13,0.05);osc('square',192,188,0.13,0.014)})},
  enemy_hit(){if(can('enemy_hit',0.04))playKey('enemy_hit',()=>osc('square',420,260,0.035,0.03))},
  enemy_kill(){if(can('enemy_kill',0.035))playKey('enemy_kill',()=>{nz(0.28,0.12,3200,180);osc('sawtooth',240,40,0.16,0.05)})},
  enemy_kill_big(){if(can('enemy_kill_big',0.05))playKey('enemy_kill_big',()=>{nz(0.5,0.22,3200,180);osc('sawtooth',160,40,0.35,0.09)})},
  kill(big){big?this.enemy_kill_big():this.enemy_kill()},
  shard(){if(can('shard',0.028))playKey('shard',()=>osc('sine',1700+Math.random()*500,2600,0.05,0.035))},
  powerup(){playKey('powerup',()=>[0,4,7,12].forEach((n,i)=>osc('square',523*Math.pow(2,n/12),0,0.12,0.05,null,i*0.06)))},
  shield_up(){playKey('shield_up',()=>{[0,7,12].forEach((n,i)=>osc('triangle',660*Math.pow(2,n/12),0,0.2,0.06,null,i*0.05));osc('sine',300,900,0.35,0.05)})},
  shield_break(){playKey('shield_break',()=>{nz(0.6,0.3,8000,900,'highpass',0.8);osc('triangle',1800,200,0.5,0.1);osc('sine',220,60,0.4,0.2)})},
  extra_life(){playKey('extra_life',()=>[0,4,7,12,16,19].forEach((n,i)=>osc('triangle',440*Math.pow(2,n/12),0,0.16,0.09,null,i*0.07)))},
  bomb(){playKey('bomb',()=>{nz(2.0,0.5,6000,40);osc('sine',70,22,1.6,0.7);osc('sawtooth',220,30,1.2,0.12)})},
  black_hole(){playKey('black_hole',()=>{osc('sine',300,40,1.2,0.25);nz(1.0,0.15,800,60)})},
  black_hole_end(){playKey('black_hole_end',()=>{nz(0.6,0.2,300,3000,'bandpass',2);osc('sine',40,220,0.5,0.2)})},
  player_death(){playKey('player_death',()=>{nz(1.6,0.5,4000,60);osc('sawtooth',600,40,1.4,0.18);osc('sine',120,30,1.2,0.5)})},
  respawn(){playKey('respawn',()=>{osc('sine',200,900,0.4,0.08);osc('triangle',400,1200,0.3,0.04,null,0.08)})},
  enemy_spawn(){if(can('enemy_spawn',0.25))playKey('enemy_spawn',()=>osc('sine',200,700,0.18,0.04))},
  enemy_shot(){if(can('enemy_shot',0.1))playKey('enemy_shot',()=>osc('triangle',520,300,0.08,0.03))},
  enemy_shield_hit(){if(can('enemy_shield_hit',0.045))playKey('enemy_shield_hit',()=>osc('sine',1100,1500,0.07,0.035))},
  enemy_shield_break(){playKey('enemy_shield_break',()=>{nz(0.45,0.22,7000,1800,'highpass',0.8);osc('triangle',2100,500,0.35,0.07)})},
  deflect(){if(can('deflect',0.05))playKey('deflect',()=>{osc('triangle',2600,2300,0.08,0.05);osc('square',3900,3700,0.03,0.015)})},
  bounce(){if(can('bounce',0.05))playKey('bounce',()=>{osc('triangle',1900,2400,0.06,0.045);osc('sine',950,1200,0.05,0.02)})},
  armor_crack(){playKey('armor_crack',()=>{nz(0.35,0.28,1600,180);osc('sawtooth',95,40,0.3,0.12)})},
  armor_block(){if(can('armor_block',0.06))playKey('armor_block',()=>osc('triangle',2200,1600,0.03,0.025))},
  singularity_collapse(){playKey('singularity_collapse',()=>{nz(0.9,0.35,200,4000,'bandpass',1.5);osc('sine',50,300,0.6,0.25);osc('sawtooth',160,40,0.5,0.08)})},
  boss_warning(){return startAlarm()},
  boss_arrive(){playKey('boss_arrive',()=>{nz(1.4,0.45,2200,50);osc('sine',95,26,1.0,0.55);osc('sawtooth',70,30,0.8,0.12)})},
  boss_hit(){if(can('boss_hit',0.05))playKey('boss_hit',()=>osc('square',190,130,0.045,0.035))},
  boss_part_destroyed(){if(can('boss_part_destroyed',0.08))playKey('boss_part_destroyed',()=>{nz(0.6,0.3,2600,120);osc('sawtooth',180,35,0.45,0.1);osc('sine',80,30,0.4,0.25)})},
  boss_laser(){playKey('boss_laser',()=>{nz(1.5,0.18,900,1400,'bandpass',4);osc('sawtooth',110,100,1.5,0.06)})},
  boss_lunge(){playKey('boss_lunge',()=>osc('sawtooth',200,600,0.4,0.08))},
  boss_pulse(){if(can('boss_pulse',0.2))playKey('boss_pulse',()=>{osc('sine',160,50,0.5,0.25);nz(0.4,0.1,1200,200,'bandpass',2)})},
  boss_explosion(){if(can('boss_explosion',0.08))playKey('boss_explosion',()=>{nz(0.5,0.22,3200,180);osc('sawtooth',160,40,0.35,0.09)})},
  boss_destroyed(){playKey('boss_destroyed',()=>{nz(1.4,0.45,2200,50);osc('sine',95,26,1.0,0.55);osc('sawtooth',70,30,0.8,0.12)})},
  sector_clear(){playKey('sector_clear',()=>[0,3,7,10,12,15].forEach((n,i)=>osc('triangle',392*Math.pow(2,n/12),0,0.3,0.08,null,i*0.09)))},
  ui_select(){if(can('ui_select',0.05))playKey('ui_select',()=>{osc('sine',880,1320,0.07,0.05);osc('triangle',1760,1760,0.05,0.015,null,0.03)})},
};
// ---- Boss warning alarm
// The alarm repeats back to back and the on-screen warning lasts exactly that many
// whole repeats, so both end together and the last repeat always plays to the end.
const WARNING_TARGET=3.4;   // roughly how long the warning should last, in seconds
const WARNING_MIN_REPEATS=2;   // the alarm always plays at least this many times
const WARNING_MAX_REPEATS=8;
const SYNTH_ALARM_LEN=2.4;   // length of the built-in alarm (6 beeps)
let alarm=null;
function alarmLength(){
  const s=Samples['sfx:boss_warning'];
  if(s&&s.buf)return s.buf.duration;
  if(s&&s.el&&isFinite(s.el.duration)&&s.el.duration>0)return s.el.duration;
  return SYNTH_ALARM_LEN;
}
// Starts the alarm and returns how long the warning should last.
function startAlarm(target=WARNING_TARGET,resumeReps=false){
  stopAlarm(); musDuck(true);
  const len=alarmLength(), reps=clamp(Math.round(target/len),resumeReps?1:WARNING_MIN_REPEATS,WARNING_MAX_REPEATS), total=len*reps;
  if(Snd.muted||!Snd.ac)return total;
  const s=Samples['sfx:boss_warning'], vol=(SOUNDS.boss_warning||{vol:0.5}).vol;
  if(s&&s.buf){
    // one looping source, stopped on the exact sample where the last repeat ends
    const src=Snd.ac.createBufferSource(),g=Snd.ac.createGain(),t=Snd.ac.currentTime+0.01;
    src.buffer=s.buf;src.loop=true;g.gain.value=vol;src.connect(g);g.connect(Snd.sfx);src.start(t);src.stop(t+total);
    alarm={src,end:t+total};
  }else if(s&&s.el){
    let left=reps;const el=s.el.cloneNode();el.volume=clamp(vol*0.7,0,1);
    const again=()=>{if(!alarm||alarm.el!==el)return;if(--left>0){el.currentTime=0;el.play().catch(()=>{})}else alarm.finished=true};
    el.addEventListener('ended',again);el.play().catch(()=>{});
    alarm={el,finished:false,stop(){el.removeEventListener('ended',again);el.pause()}};
  }else{
    // built-in synth alarm, repeated
    const bus=Snd.ac.createGain();bus.connect(Snd.sfx);
    for(let r=0;r<reps;r++)for(let i=0;i<6;i++)osc('square',i%2?440:330,0,0.38,0.06,bus,r*len+i*0.4);
    alarm={bus,end:Snd.ac.currentTime+total};
  }
  return total;
}
function stopAlarm(){
  musDuck(false);
  if(!alarm)return;
  try{if(alarm.src)alarm.src.stop();else if(alarm.bus)alarm.bus.disconnect();else if(alarm.stop)alarm.stop()}catch(e){}
  alarm=null;
}
// Seconds of warning left. Follows the audio clock so the banner ends on the alarm's last sample.
function alarmRemaining(fallback){
  if(alarm&&alarm.end!=null&&Snd.ac)return alarm.end-Snd.ac.currentTime;
  // <audio> element (page opened from disk): end when its last repeat finishes,
  // with a safety cut-off a second late in case playback never started
  if(alarm&&alarm.el)return alarm.finished||fallback<-1?0:Math.max(0.001,fallback);
  return fallback;
}
// The alarm has finished on its own: forget it without cutting anything.
function alarmDone(){alarm=null;musDuck(false)}

// ================= music director
// Tracks crossfade instead of cutting. When the playing track and the next one both
// list a "bpm" in sound-manifest.js, the switch waits for the next bar line of the
// playing track and starts the new one on its first downbeat, so the kicks stay locked.
// How one track hands over to the next:
//   'cut'       — a clean edit on the downbeat: the new track takes over in the same bar
//                 position, so it sounds like the song continuing into a new section
//   'crossfade' — the old track fades out while the new one fades in
const MUSIC_TRANSITION='cut';
const MUSIC_SWITCH_BARS=1;    // switch on every bar (1), or wait for a phrase boundary (2, 4 ...)
const MUSIC_FADE=2.0;         // crossfade length in seconds (crossfade mode)
const MUSIC_FADE_FAST=0.8;    // crossfade used when quitting or on game over (crossfade mode)
const MUSIC_SPLICE=0.012;     // length of the tiny overlap that hides the edit in cut mode (seconds)
const MUSIC_MENU_CUTOFF=900;  // menu "muffle": low-pass frequency while a menu is open (Hz)
const MUSIC_MENU_LEVEL=0.45;  // menu "muffle": volume while a menu is open (0 to 1)
const MUSIC_ALARM_DUCK=0.55;  // music volume while the boss alarm sounds
const Mus={on:false,step:0,next:0,tempo:120,root:45,boss:0,title:0,timer:null,out:null};
const PROG=[0,0,-4,-2], BASS=[0,-1,0,12, -1,0,12,-1, 0,-1,0,10, -1,7,-1,12], ARP=[0,7,12,15,19,15,12,7];
const mtof=m=>440*Math.pow(2,(m-69)/12);
let musCur=null,musKey=null,musCfg=null,musMenuOn=false,musDuckOn=false;
const musFadeOuts=new Set();
function musInfo(key){const m=MUSIC[key]||{};return{bpm:m.bpm||0,bar:m.bpm?60/m.bpm*(m.beatsPerBar||4):0,first:m.firstBeat||0,ls:m.loopStart,le:m.loopEnd,vol:m.vol!=null?m.vol:0.8,file:m.file||''}}
function eqCurve(up,n=64){const c=new Float32Array(n);for(let i=0;i<n;i++){const t=i/(n-1);c[i]=up?Math.sin(t*Math.PI/2):Math.cos(t*Math.PI/2)}return c}
// one-shot equal-power fade on a gain node that has no other automation
function fadeNode(g,from,to,at,dur){
  const p=g.gain;
  if(dur<=0.01){p.setValueAtTime(to,at);return}
  const c=new Float32Array(48);
  for(let i=0;i<48;i++){const t=i/47,e=to>from?Math.sin(t*Math.PI/2):1-Math.cos(t*Math.PI/2);c[i]=from+(to-from)*e}
  try{p.setValueAtTime(from,at);p.setValueCurveAtTime(c,at+0.001,dur)}catch(e){try{p.linearRampToValueAtTime(to,at+dur)}catch(_){p.value=to}}
}
// smooth glide for nodes that get moved again and again (menus, ducking)
function glide(param,to,dur){const t=Snd.ac.currentTime;param.cancelScheduledValues(t);param.setValueAtTime(param.value,t);param.setTargetAtTime(to,t,Math.max(0.01,dur/3))}
// position of the bar grid for a playing buffer track
function nextBarTime(t,ac){
  if(!t||!t.info.bar||t.kind!=='buf')return ac.currentTime+0.05;
  const {bar,first}=t.info, now=ac.currentTime+0.06;
  const pos=now-t.zero;                 // seconds since the track's position 0 (loops keep the grid when loop points sit on bar lines)
  const unit=bar*Math.max(1,MUSIC_SWITCH_BARS);
  const n=Math.ceil((pos-first)/unit);
  return t.zero+first+Math.max(n,0)*unit;
}
// where a playing track will be (seconds into its file) at audio-clock time `time`
function posInLoop(t,time){
  const p=time-t.zero, ls=t.src.loopStart, le=t.src.loopEnd||t.src.buffer.duration;
  return p<le?p:ls+((p-ls)%(le-ls));
}
function makeBufTrack(key,s,at,info,fadeIn,offset){
  const ac=Snd.ac,src=ac.createBufferSource(),g=ac.createGain();
  src.buffer=s.buf;src.loop=true;
  const dur=s.buf.duration;
  src.loopStart=info.ls!=null?clamp(info.ls,0,dur):0;
  src.loopEnd=info.le!=null?clamp(info.le,0,dur):dur;
  if(src.loopEnd<=src.loopStart){src.loopStart=0;src.loopEnd=dur}
  const gOut=ac.createGain();
  g.gain.value=0;src.connect(g);g.connect(gOut);gOut.connect(Snd.mus);
  // start on the first downbeat when bars are known, or at a given position (position-locked switch)
  const startOffset=offset!=null?offset:(info.bpm?info.first:0);
  src.start(at,startOffset);
  fadeNode(g,0,info.vol,at,fadeIn);
  return{key,kind:'buf',src,g,gOut,info,zero:at-startOffset,file:info.file};
}
function makeElTrack(key,s,info,fadeIn){
  const el=s.el;el.loop=true;el.muted=Snd.muted;el.currentTime=0;
  const t={key,kind:'el',el,info,file:info.file,level:0,target:info.vol,fadeT:fadeIn};
  el.volume=0;el.play().catch(()=>{});return t;
}
function makeSynthTrack(key,cfg,fadeIn){
  const ac=Snd.ac;
  if(!Mus.out){Mus.out=ac.createGain();Mus.out.gain.value=0;Mus.out.connect(Snd.mus)}
  Mus.tempo=cfg.tempo;Mus.root=cfg.root;Mus.boss=cfg.boss;Mus.title=cfg.title||0;
  if(!Mus.on){Mus.on=true;Mus.step=0;Mus.next=ac.currentTime+0.06;clearInterval(Mus.timer);Mus.timer=setInterval(musTick,25)}
  glide(Mus.out.gain,1,fadeIn);
  return{key,kind:'synth',file:''};
}
function fadeOutTrack(t,at,dur){
  if(!t||t.dying)return; t.dying=true; const ac=Snd.ac;
  if(t.kind==='buf'){fadeNode(t.gOut,1,0,at,dur);try{t.src.stop(at+dur+0.05)}catch(e){}}
  else if(t.kind==='el'){t.target=0;t.fadeT=dur;musFadeOuts.add(t)}
  else if(t.kind==='synth'&&Mus.out){glide(Mus.out.gain,0,dur);setTimeout(()=>{if(!musCur||musCur.kind!=='synth'){Mus.on=false;clearInterval(Mus.timer);Mus.timer=null}},(at-ac.currentTime+dur)*1000+60)}
}
// <audio> element tracks (page opened from disk) fade by stepping their volume
setInterval(()=>{
  const step=(t)=>{if(!t||t.kind!=='el')return;const lvl=MUSIC_LEVEL*(musMenuOn?MUSIC_MENU_LEVEL:1)*(musDuckOn?MUSIC_ALARM_DUCK:1)*0.75;
    const k=t.fadeT>0?Math.min(1,0.05/t.fadeT):1;t.level+=(t.target-t.level)*k*2.2;if(Math.abs(t.target-t.level)<0.01)t.level=t.target;
    t.el.volume=clamp(t.level*lvl,0,1);t.el.muted=Snd.muted;
    if(t.dying&&t.target===0&&t.level<=0.001){t.el.pause();musFadeOuts.delete(t)}};
  step(musCur);for(const t of musFadeOuts)step(t);
},50);
function musPlayKey(key,cfg,opts={}){
  ensureAudio(); if(!Snd.ac)return;
  musCfg=cfg;
  if(musKey===key&&musCur){if(opts.menu!==undefined)musMenu(opts.menu);return}
  const info=musInfo(key),s=Samples['mus:'+key],ac=Snd.ac;
  if(opts.menu!==undefined)musMenu(opts.menu);
  // same file under another name (e.g. every sector uses one track): keep it playing
  if(musCur&&info.file&&musCur.file===info.file&&(s&&(s.buf||s.el))){musKey=key;musCur.key=key;return}
  const fade=opts.fade!=null?opts.fade:MUSIC_FADE;
  const prev=musCur; musKey=key;
  if(s&&s.buf){
    const sync=prev&&prev.kind==='buf'&&prev.info.bar&&info.bar&&!opts.now;
    const cut=MUSIC_TRANSITION==='cut';
    let at=sync?nextBarTime(prev,ac):ac.currentTime+0.03;
    // cut: a splice a few milliseconds wide, centred just ahead of the downbeat so the kick lands at full strength
    // crossfade: whole bars of the new track when tempos are known
    const xf=cut?(prev?MUSIC_SPLICE:0.02):(info.bar&&sync?Math.max(info.bar,Math.round(fade/info.bar)*info.bar):fade);
    const lead=cut&&sync?MUSIC_SPLICE/2:0;
    // Tracks with the same tempo and loop length are treated as one piece of music:
    // the new track picks up at the same bar the old one is on, so the switch sounds
    // like the arrangement changing rather than a new song starting.
    let offset=null;
    if(sync&&prev.info.bpm===info.bpm&&Math.abs((prev.src.loopEnd-prev.src.loopStart)-((info.le!=null?info.le:s.buf.duration)-(info.ls||0)))<0.01)
      offset=posInLoop(prev,at)-(prev.src.loopStart-(info.ls||0));
    if(offset!=null)offset=clamp(offset-lead,0,s.buf.duration-0.01);
    else if(lead)offset=Math.max(0,(info.bpm?info.first:0)-lead);
    at-=lead;
    musCur=makeBufTrack(key,s,at,info,xf,offset);
    fadeOutTrack(prev,at,xf);
  }else if(s&&s.el){
    // page opened from disk: no sample-accurate timing, so use a short blend instead of a hard edit
    const f=MUSIC_TRANSITION==='cut'?0.25:fade;
    musCur=makeElTrack(key,s,info,f);fadeOutTrack(prev,ac.currentTime,f);
  }else{
    if(prev&&prev.kind==='synth'){musCur=prev;musCur.key=key;Mus.tempo=cfg.tempo;Mus.root=cfg.root;Mus.boss=cfg.boss;Mus.title=cfg.title||0;return}
    fadeOutTrack(prev,ac.currentTime,fade);musCur=makeSynthTrack(key,cfg,fade);
  }
}
// called when a music file finishes loading after its track already started on the synth
function musSampleReady(k){if(musCur&&'mus:'+musCur.key===k&&musCur.kind==='synth'&&musCfg){const key=musCur.key;musKey=null;musPlayKey(key,musCfg,{fade:MUSIC_FADE})}}
function musStart(i,isBoss,opts){const L=LEVELS[i];musPlayKey((isBoss?'boss':'sector')+(i+1),{tempo:L.tempo+(isBoss?10:0),root:L.root,boss:isBoss?1:0},Object.assign({menu:false},opts))}
function musTitle(opts){musPlayKey('title',{tempo:96,root:45,boss:0,title:1},Object.assign({menu:false},opts))}
// fade everything out (used rarely; most screens crossfade to another track instead)
function musStop(dur=MUSIC_FADE_FAST){if(!Snd.ac){musCur=null;musKey=null;return}fadeOutTrack(musCur,Snd.ac.currentTime,dur);musCur=null;musKey=null}
// menus: muffle the music (low-pass + lower volume) instead of stopping it
function musMenu(on){
  musMenuOn=!!on; if(!Snd.ac||!Snd.musLP)return;
  glide(Snd.musLP.frequency,on?MUSIC_MENU_CUTOFF:20000,on?0.35:0.7);
  glide(Snd.musMenu.gain,on?MUSIC_MENU_LEVEL:1,on?0.35:0.7);
}
// lower the music while the boss alarm plays
function musDuck(on){musDuckOn=!!on;if(!Snd.ac||!Snd.musDuck)return;glide(Snd.musDuck.gain,on?MUSIC_ALARM_DUCK:1,on?0.25:0.8)}
function musTick(){
  if(!Mus.on||!Snd.ac)return; const ac=Snd.ac;
  if(paused&&!musMenuOn){Mus.next=ac.currentTime+0.06;return}
  while(Mus.next<ac.currentTime+0.12){playStep(Mus.step,Mus.next-ac.currentTime);Mus.next+=60/Mus.tempo/4;Mus.step++}
}
function playStep(s,w){
  if(Snd.muted)return; const st=s%16,bar=(s>>4)%4,r=Mus.root+PROG[bar];
  if(!Mus.title){
    if(st%4===0){osc('sine',150,42,0.28,0.55,Mus.out||Snd.mus,w,0.002)}
    if(st%4===2)nz(0.05,0.07,7000,7000,'highpass',0.7,Mus.out||Snd.mus,w); else if(Mus.boss&&st%2===1)nz(0.03,0.04,9000,9000,'highpass',0.7,Mus.out||Snd.mus,w);
    if(Mus.boss&&(st===4||st===12))nz(0.16,0.16,2400,900,'bandpass',1.2,Mus.out||Snd.mus,w);
  }
  const b=BASS[st]; if(b>=0&&(!Mus.title||st%4===0))synth('sawtooth',mtof(r+b-12),Mus.title?0.6:0.18,0.16,320+Mus.boss*200,w,Mus.out||Snd.mus);
  if(Mus.boss||st%2===0){const n=ARP[(s>>(Mus.boss?0:1))%8];synth('square',mtof(r+n+12),Mus.title?0.3:0.11,Mus.boss?0.045:0.03,Mus.title?1200:1800,w)}
  if(st===0&&(bar%2===0||Mus.title))synth('triangle',mtof(r+24),1.6,Mus.title?0.05:0.03,2400,w,Mus.out||Snd.mus);
}
loadSamples();
