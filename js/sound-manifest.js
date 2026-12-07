// Vector Rift sound manifest
// Every sound in the game, by key. To use your own audio, replace the file at the
// same path (same name), or change "file" to point at a new one (.wav, .mp3 and .ogg all work).
// "vol" is the playback level for a normalized file (0 to 1).
// If a file is missing or fails to load, the game plays its built-in synth version instead.
window.VR_SOUNDS={
  // Player
  shoot:{file:'audio/sfx/shoot.wav',vol:0.1,label:'Player fires a volley (Standard, Spread, Rapid)'},
  beam:{file:'audio/sfx/beam.wav',vol:0.04,label:'Beam weapon hum. Loops while the beam is firing'},
  bounce:{file:'audio/sfx/bounce.wav',vol:0.063,label:'A bouncing bullet ricochets off a wall or target'},
  bomb:{file:'audio/sfx/bomb.wav',vol:1.0,label:'Bomb detonates'},
  black_hole:{file:'audio/sfx/black_hole.wav',vol:0.319,label:'Black hole deployed'},
  black_hole_end:{file:'audio/sfx/black_hole_end.wav',vol:0.241,label:'Black hole collapses'},
  shield_up:{file:'audio/sfx/shield_up.wav',vol:0.116,label:'Shield picked up and raised'},
  shield_break:{file:'audio/sfx/shield_break.wav',vol:0.635,label:'Shield absorbs a hit and breaks'},
  player_death:{file:'audio/sfx/player_death.wav',vol:0.957,label:'Player ship destroyed'},
  respawn:{file:'audio/sfx/respawn.wav',vol:0.087,label:'Player ship respawns'},
  // Pickups
  shard:{file:'audio/sfx/shard.wav',vol:0.058,label:'Multiplier shard collected'},
  powerup:{file:'audio/sfx/powerup.wav',vol:0.09,label:'Weapon or modifier power-up collected'},
  extra_life:{file:'audio/sfx/extra_life.wav',vol:0.1,label:'Extra life earned (score milestone)'},
  // Enemies
  enemy_spawn:{file:'audio/sfx/enemy_spawn.wav',vol:0.042,label:'A wave of enemies warps in'},
  enemy_hit:{file:'audio/sfx/enemy_hit.wav',vol:0.029,label:'Shot lands on an enemy without killing it'},
  enemy_kill:{file:'audio/sfx/enemy_kill.wav',vol:0.105,label:'Small enemy destroyed'},
  enemy_kill_big:{file:'audio/sfx/enemy_kill_big.wav',vol:0.194,label:'Large or armored enemy destroyed'},
  enemy_shot:{file:'audio/sfx/enemy_shot.wav',vol:0.032,label:'An enemy or guardian fires a bullet'},
  enemy_shield_hit:{file:'audio/sfx/enemy_shield_hit.wav',vol:0.038,label:"A shielded enemy's ring takes a hit"},
  enemy_shield_break:{file:'audio/sfx/enemy_shield_break.wav',vol:0.319,label:"A shielded enemy's ring shatters"},
  deflect:{file:'audio/sfx/deflect.wav',vol:0.065,label:'Phalanx deflects a shot off its front'},
  armor_crack:{file:'audio/sfx/armor_crack.wav',vol:0.185,label:'Juggernaut loses an armor plate'},
  armor_block:{file:'audio/sfx/armor_block.wav',vol:0.026,label:'Shot blocked by armor (guardian plates, serpent tails)'},
  singularity_collapse:{file:'audio/sfx/singularity_collapse.wav',vol:0.291,label:'A gravity well overloads and bursts'},
  // Guardians
  boss_warning:{file:'audio/sfx/boss_warning.wav',vol:0.066,label:'Warning siren before a guardian arrives'},
  boss_arrive:{file:'audio/sfx/boss_arrive.wav',vol:0.825,label:'Guardian slams into the arena'},
  boss_hit:{file:'audio/sfx/boss_hit.wav',vol:0.033,label:'Guardian core takes damage'},
  boss_part_destroyed:{file:'audio/sfx/boss_part_destroyed.wav',vol:0.414,label:'Guardian plate or drone destroyed, Prism splits'},
  boss_laser:{file:'audio/sfx/boss_laser.wav',vol:0.086,label:'Prism fires its lasers'},
  boss_lunge:{file:'audio/sfx/boss_lunge.wav',vol:0.082,label:'Coil lunges'},
  boss_pulse:{file:'audio/sfx/boss_pulse.wav',vol:0.293,label:'Null emits a shockwave ring'},
  boss_explosion:{file:'audio/sfx/boss_explosion.wav',vol:0.217,label:'Chain explosions as a guardian dies'},
  boss_destroyed:{file:'audio/sfx/boss_destroyed.wav',vol:0.869,label:'Final guardian explosion'},
  // Interface
  sector_clear:{file:'audio/sfx/sector_clear.wav',vol:0.099,label:'Sector cleared jingle'},
  ui_select:{file:'audio/sfx/ui_select.wav',vol:0.055,label:'Menu button pressed'},
};

// Music loops. Each track loops seamlessly; replace with your own loops of any length.
window.VR_MUSIC={
  title:{file:'audio/music/title.ogg',vol:0.75,label:'Title screen'},
  sector1:{file:'audio/music/sector1.ogg',vol:0.682,label:'Sector 1 (Perimeter) gameplay loop'},
  sector2:{file:'audio/music/sector2.ogg',vol:0.658,label:'Sector 2 (Foundry) gameplay loop'},
  sector3:{file:'audio/music/sector3.ogg',vol:0.66,label:'Sector 3 (Nest) gameplay loop'},
  sector4:{file:'audio/music/sector4.ogg',vol:0.698,label:'Sector 4 (Fracture) gameplay loop'},
  sector5:{file:'audio/music/sector5.ogg',vol:0.645,label:'Sector 5 (Null) gameplay loop'},
  boss1:{file:'audio/music/boss1.ogg',vol:0.689,label:'Sector 1 guardian fight loop (Warden)'},
  boss2:{file:'audio/music/boss2.ogg',vol:0.674,label:'Sector 2 guardian fight loop (The Hive)'},
  boss3:{file:'audio/music/boss3.ogg',vol:0.662,label:'Sector 3 guardian fight loop (Coil)'},
  boss4:{file:'audio/music/boss4.ogg',vol:0.694,label:'Sector 4 guardian fight loop (Prism)'},
  boss5:{file:'audio/music/boss5.ogg',vol:0.665,label:'Sector 5 guardian fight loop (Null)'},
};
