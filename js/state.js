// Vector Rift · Game state and the player object
'use strict';

// ================= state
let mode='title',paused=false,lvl=0,levelT=0,introT=0,warnT=0,clearT=0,gameOverT=0,loop=0,dl=0;
const INTRO_T=1.6;
let runs=store.get('runs',0);
let score=0,mult=1,lives=3,bombs=3,nextLife=75000,peakMult=1,lastBonus=0;
let enemies=[],bullets=[],ebullets=[],shards=[],powerups=[],rings=[],popups=[],srings=[];
let boss=null,boss2=null,bossPause=0,timeScale=1,slowT=0,flash=0,trickleT=0,eventT=0,puT=10,shake=0,shX=0,shY=0,camX=W/2,camY=H/2,attractT=0,uiTime=0;
const P={x:W/2,y:H/2,vx:0,vy:0,a:-Math.PI/2,r:11,alive:true,inv:0,fireT:0,weapon:null,weaponT:0,shieldT:0,respawnT:0,size:0,bounceT:0,pierceT:0,bh:1,beamTick:0};
let lastAim={x:0,y:-1};
