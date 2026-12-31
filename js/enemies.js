/* 霧燈地牢模組：敵人基礎數值表（血量/速度/體型；大關成長倍率在 index spawnFoe） */
/* 比例（邏輯高600，參考元氣騎士）：玩家圖69x69=11.5%畫面高；
   小怪圖高54-61=9-10.2%、寬收窄至65-80（與玩家同級，不再橫向大球）；
   精英圖放大ELITE_SCALE約1.24倍（高約11.2-12.7%）；Boss圖高210-225=35-37.5%、約玩家3-3.25倍。
   sc=高度繪圖倍率；ws=寬度倍率（小怪非等比收窄）；r=判定半徑（Boss視覺放大、判定刻意小於圖面，玩家繞得過去）。 */
const ELITE_SCALE=1.24;
/* 敵人頭上顯示（照元氣騎士：小怪/精英不寫名字，精英靠放大體型＋光圈＋小圖示辨識；
   血條受傷後才出現、細條不擋畫面；Boss 不在頭上顯示、只用頂部長血條；
   狀態以小圖示呈現：中毒/燃燒/減速/暈眩） */
const FOE_DISPLAY={
  nameOverhead:false,
  eliteIcon:'★',eliteIconSize:17,
  hpBar:{showWhen:'damaged',w:56,eliteW:72,h:6,offset:13,bg:'rgba(6,13,42,.65)',fg:'#ff5a6e'},
  statusIcons:{poison:'🧪',burn:'🔥',slow:'❄️',stun:'💫'},
};
const FOE={
  chaser:{name:'追擊墨團',hp:9,r:28,speed:140,dmg:1,spr:'chaser',sc:2.15,ws:.82},
  spitter:{name:'吐彈霧蛾',hp:8,r:28,speed:92,dmg:1,spr:'spitter',sc:2.0,ws:.86},
  dasher:{name:'衝刺影刺獸',hp:11,r:29,speed:120,dmg:1,spr:'dasher',sc:2.25,ws:.74},
  boss:{hp:230,r:72,speed:82,dmg:1,spr:'boss',sc:2.47,ws:1},
  shield:{name:'盾面石傀',hp:20,r:32,speed:64,dmg:1,spr:'shield',sc:1.7,ws:.95},
  splitter:{name:'裂霧團',hp:14,r:29,speed:128,dmg:1,spr:'splitter',sc:2.0,ws:.86},
  mini:{name:'小霧團',hp:4,r:19,speed:190,dmg:1,spr:'chaser',sc:1.35,ws:.9},
  sniper:{name:'燼眼射手',hp:12,r:28,speed:98,dmg:1,spr:'sniper',sc:1.65,ws:.95},
  /* 第1大關專屬（霧藍/苔光家族） */
  moth:{name:'燈翼蛾',act:1,hp:8,r:27,speed:105,dmg:1,spr:'moth',sc:1.8,ws:.92,behavior:'moth'},
  moss:{name:'苔蘚射手',act:1,hp:13,r:29,speed:0,dmg:1,spr:'moss',sc:1.65,ws:.95,behavior:'moss',stationary:true},
  sprout:{name:'霧芽傀儡',act:1,hp:12,r:28,speed:125,dmg:1,spr:'sprout',sc:1.8,ws:.92,behavior:'sprout'},
  /* 第2大關專屬（餘燼/灰燼家族） */
  emberbomb:{name:'熔核爆蟲',act:2,hp:10,r:27,speed:150,dmg:1,spr:'emberbomb',sc:1.8,ws:.92,behavior:'emberbomb'},
  ashmage:{name:'灰燼法師',act:2,hp:12,r:28,speed:95,dmg:1,spr:'ashmage',sc:1.65,ws:.95,behavior:'ashmage'},
  cinder:{name:'炭火騎士',act:2,hp:17,r:30,speed:105,dmg:1,spr:'cinder',sc:1.65,ws:.95,behavior:'cinder'},
  /* 第3大關專屬（星霜/虛空家族） */
  iceturret:{name:'冰晶炮台',act:3,hp:18,r:30,speed:0,dmg:1,spr:'iceturret',sc:1.8,ws:.92,behavior:'iceturret',stationary:true},
  tentacle:{name:'虛空觸手',act:3,hp:16,r:29,speed:0,dmg:1,spr:'tentacle',sc:1.65,ws:.95,behavior:'tentacle',stationary:true},
  wraith:{name:'星霜幽靈',act:3,hp:13,r:28,speed:110,dmg:1,spr:'wraith',sc:1.8,ws:.92,behavior:'wraith'},
  boss2:{hp:340,r:74,speed:76,dmg:1,spr:'boss2',sc:2.47,ws:1},
  boss3:{hp:540,r:76,speed:66,dmg:1,spr:'boss3',sc:2.5,ws:1},
  boss1b:{hp:250,r:74,speed:58,dmg:1,spr:'boss1b',sc:2.47,ws:1},
  boss2b:{hp:320,r:68,speed:104,dmg:1,spr:'boss2b',sc:2.4,ws:1},
  boss3b:{hp:520,r:72,speed:72,dmg:1,spr:'boss3b',sc:2.47,ws:1},
};

/* Boss 招式表（照元氣騎士：每隻至少 4 招輪替不重複，半血狂暴加速＋新招；實作在 index updateBoss*） */
const BOSS_MOVES={
  boss:{moves:['ring','dash','aimed','summon'],enrage:['spiral']},       /* 霧團君主 */
  boss1b:{moves:['rocks','ring','boulders','slam','summon'],enrage:['rockrain']}, /* 苔蘚巨像 */
  boss2:{moves:['fan','ember','aimed','summon'],enrage:['nova']},        /* 燼心守衛 */
  boss2b:{moves:['teleport','fan','circles','aimed','summon'],enrage:['nova']}, /* 灰燼女巫 */
  boss3:{moves:['fan','ring','ice','aimed','summon'],enrage:['spiral']}, /* 星霜女王 */
  boss3b:{moves:['ring','laser','aimed','summon','teleport'],enrage:['duallaser']}, /* 虛空眼魔 */
};

/* 精英詞綴（照元氣騎士精英怪：不只是血厚，帶一種明顯特性＋顏色光圈辨識） */
const ELITE_TRAITS=[
  {id:'barrage',name:'彈幕精英',icon:'✦',color:'#ff8a3c'}, /* 週期環形彈幕 */
  {id:'swift',name:'疾行精英',icon:'»',color:'#8fe3ff'},   /* 移速大增 */
  {id:'armored',name:'厚甲精英',icon:'⬢',color:'#ffd23c'}, /* 週期護甲回血 */
];

/* 精英形態（照元氣騎士：精英不只血厚，依怪種改變攻擊；外觀放大 ELITE_SCALE＋詞綴光圈辨識） */
const ELITE_FORM={
  chaser:'週期飛撲',spitter:'三向散射',dasher:'連衝兩次',shield:'盾擊衝撞',
  splitter:'死亡分裂三隻',mini:'疾行',sniper:'雙發狙擊',
  moth:'五向散射',moss:'四連射',sprout:'十向環射',
  emberbomb:'爆炸範圍加大＋環彈',ashmage:'瞬移後環射',cinder:'連衝兩次＋火圈',
  iceturret:'密環射＋瞄準三連',tentacle:'雙地面圈',wraith:'雙追蹤彈',
};

/* ===== 敵人行為模組（分層：定義/參數/行為在此，index 只呼叫 updateEnemyBehavior 共用入口；
   A 為 index 提供的世界介面：player/eBullets/emberCircles/steerDir/losBlocked/beep/burst/
   floatText/clamp/rand/isHard/hasFactor/killFoe/W/H/WALL/TAU，避免行為邏輯散寫進流程） ===== */
function foeBullet(e,ang,speed,color,r,A,extra){
  const sp=speed*(A.isHard()?1.14:1)*(A.hasFactor('ebulletFast')?1.25:1);
  A.eBullets.push(Object.assign({x:e.x,y:e.y,vx:Math.cos(ang)*sp*(A.player.slowBullet||1),vy:Math.sin(ang)*sp*(A.player.slowBullet||1),
    r:r||8,dmg:(A.isHard()&&e.elite)?2:1,t:3.4,color},extra||{}));
}
function foeFan(e,n,spread,speed,color,A){
  const base=Math.atan2(A.player.y-e.y,A.player.x-e.x);
  for(let i=0;i<n;i++)foeBullet(e,base+(n===1?0:(i/(n-1)-.5)*spread),speed,color,8,A);
}
function foeRing(e,n,speed,color,A,gapAng){
  const off=A.rand(0,A.TAU);
  for(let i=0;i<n;i++){const a=off+i/n*A.TAU;
    if(gapAng!==undefined){let da=Math.abs(((a-gapAng)%A.TAU+A.TAU*1.5)%A.TAU-Math.PI);if(da<.34)continue}
    foeBullet(e,a,speed,color,8,A)}
}
function updateEnemyBehavior(e,dt,A){
  const player=A.player,dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
  const slow=e.slowT>0?.55:1,hard=A.isHard();
  /* 延遲射擊佇列（連射/雙發共用） */
  if(e.pending&&e.pending.length){for(const p of e.pending)p.t-=dt;
    const due=e.pending.filter(p=>p.t<=0);e.pending=e.pending.filter(p=>p.t>0);
    for(const p of due){const a=p.track?Math.atan2(player.y-e.y,player.x-e.x):p.ang;
      foeBullet(e,a,p.speed,p.color,p.r,A,p.extra)}}
  const chase=(spd)=>{const [sx,sy]=A.steerDir(e,ux,uy);e.x+=sx*spd*slow*dt;e.y+=sy*spd*slow*dt};
  const keep=(near,far,spd)=>{const blocked=A.losBlocked(e.x,e.y,player.x,player.y);
    if(d>far||blocked)chase(spd);else if(d<near){e.x-=ux*spd*slow*dt;e.y-=uy*spd*slow*dt}
    else{e.x+=-uy*spd*.5*slow*dt*Math.sin(e.t*.9);e.y+=ux*spd*.5*slow*dt*Math.sin(e.t*.9)}
    return blocked};
  const anchor=()=>{e.x+=(e.homeX-e.x)*Math.min(1,dt*3);e.y+=(e.homeY-e.y)*Math.min(1,dt*3)};

  if(e.type==='chaser'||e.type==='splitter'||e.type==='mini'){
    e.stateT-=dt;
    if(e.state==='leap'){e.x+=e.vx*560*dt;e.y+=e.vy*560*dt;
      if(e.stateT<=0){e.state='chase';e.stateT=A.rand(2.2,3)}}
    else{const [sx,sy]=A.steerDir(e,ux,uy),wob=Math.sin(e.t*(e.type==='chaser'?5:7))*(e.type==='chaser'?.35:.3);
      e.x+=(sx-sy*wob)*e.speed*slow*dt;e.y+=(sy+sx*wob)*e.speed*slow*dt;
      if(e.elite&&e.type==='chaser'&&d>170&&d<360&&e.stateT<=0&&!A.losBlocked(e.x,e.y,player.x,player.y)){
        e.state='leap';e.stateT=.34;e.vx=ux;e.vy=uy;A.beep(360,760,.14,'sawtooth',.05)}}
  }else if(e.type==='spitter'){
    const blocked=keep(245,345,e.speed);e.shootCd-=dt;
    if(e.shootCd<=0&&d<650&&!blocked){e.shootCd=A.rand(1.9,2.6)*(hard?.68:1);
      if(e.elite)foeFan(e,3,.5,295,'#7fe8c9',A);else foeBullet(e,Math.atan2(dy,dx),305,'#7fe8c9',8,A);
      A.beep(620,300,.12,'sine',.04)}
  }else if(e.type==='dasher'||e.type==='cinder'){
    e.stateT-=dt;const dashSpd=e.type==='cinder'?560:650;
    if(e.state==='chase'){chase(e.speed);
      if(d<360&&e.stateT<=0&&!A.losBlocked(e.x,e.y,player.x,player.y)){e.state='aim';e.stateT=e.type==='cinder'?.62:.55;e.dashCount=0}}
    else if(e.state==='aim'){e.vx=ux;e.vy=uy;
      if(e.stateT<=0){e.state='dash';e.stateT=.42;e.trailT=0;A.beep(300,900,.16,'sawtooth',.05)}}
    else if(e.state==='dash'){e.x+=e.vx*dashSpd*dt;e.y+=e.vy*dashSpd*dt;
      if(e.type==='cinder'){e.trailT-=dt;
        if(e.trailT<=0){e.trailT=.22;A.emberCircles.push({x:e.x,y:e.y,r:e.elite?56:46,t:.85,boom:0})}}
      if(e.stateT<=0){e.dashCount=(e.dashCount||0)+1;
        if(e.elite&&e.dashCount<2){e.state='aim';e.stateT=.38} /* 精英連衝兩次 */
        else{e.state='chase';e.stateT=A.rand(.9,1.5)*(hard?.8:1)}}}
  }else if(e.type==='shield'){
    e.stateT-=dt;
    if(e.state==='bash'){e.x+=e.vx*520*dt;e.y+=e.vy*520*dt;
      if(e.stateT<=0){e.state='chase';e.stateT=A.rand(2.4,3.2)}}
    else{let da=Math.atan2(dy,dx)-e.faceAng;
      while(da>Math.PI)da-=A.TAU;while(da<-Math.PI)da+=A.TAU;
      e.faceAng+=A.clamp(da,-1.05*dt,1.05*dt);chase(e.speed);
      if(e.elite&&d>150&&d<320&&e.stateT<=0&&!A.losBlocked(e.x,e.y,player.x,player.y)){
        e.state='bash';e.stateT=.36;e.vx=ux;e.vy=uy;A.beep(200,520,.16,'sawtooth',.06)}}
  }else if(e.type==='sniper'){
    e.stateT-=dt;
    if(e.state==='move'){const blocked=keep(400,540,e.speed);
      if(e.stateT<=0&&d<760&&!blocked){e.state='aim';e.stateT=.7;e.aimAng=Math.atan2(dy,dx);A.beep(1400,1400,.08,'square',.04)}
      else if(e.stateT<=0)e.stateT=.5}
    else if(e.state==='aim'){let da=Math.atan2(dy,dx)-e.aimAng;
      while(da>Math.PI)da-=A.TAU;while(da<-Math.PI)da+=A.TAU;
      e.aimAng+=A.clamp(da,-2*dt,2*dt);
      if(e.stateT<=0){foeBullet(e,e.aimAng,640,'#ff7a4d',7,A);
        if(e.elite)e.pending.push({t:.24,ang:e.aimAng,speed:640,color:'#ff7a4d',r:7}); /* 精英雙發 */
        A.beep(1500,500,.14,'sawtooth',.07);e.state='recover';e.stateT=.8;
        const sgn=Math.random()<.5?-1:1;e.vx=-Math.sin(e.aimAng)*sgn;e.vy=Math.cos(e.aimAng)*sgn}}
    else{e.x+=e.vx*250*dt;e.y+=e.vy*250*dt;
      if(e.stateT<=0){e.state='move';e.stateT=A.rand(1.3,2)*(hard?.8:1)}}
  }else if(e.type==='moth'){ /* 燈翼蛾：保持距離橫移，散射光粉 */
    const blocked=keep(290,430,e.speed);e.shootCd-=dt;
    if(e.shootCd<=0&&d<640&&!blocked){e.shootCd=A.rand(2.4,3.1)*(hard?.72:1);
      foeFan(e,e.elite?5:3,e.elite?.85:.55,270,'#ffe9a8',A);A.beep(880,520,.14,'sine',.04)}
  }else if(e.type==='moss'){ /* 苔蘚射手：定點連射種子彈 */
    anchor();e.shootCd-=dt;
    if(e.shootCd<=0&&d<720&&!A.losBlocked(e.x,e.y,player.x,player.y)){
      e.shootCd=A.rand(2.8,3.5)*(hard?.72:1);const n=e.elite?4:2;
      for(let i=0;i<n;i++)e.pending.push({t:i*.2,track:true,speed:360,color:'#a8ffb0',r:7});
      A.beep(520,760,.12,'square',.04)}
  }else if(e.type==='sprout'){ /* 霧芽傀儡：跳步逼近，近身環射孢子 */
    e.stateT-=dt;e.shootCd-=dt;
    if(e.state==='pause'){if(e.stateT<=0){e.state='chase';e.stateT=.72}}
    else{chase(e.speed*1.25);if(e.stateT<=0){e.state='pause';e.stateT=.5}}
    if(e.shootCd<=0&&d<230){e.shootCd=A.rand(2.7,3.4)*(hard?.75:1);
      foeRing(e,e.elite?10:6,235,'#c9ffb0',A);A.beep(700,380,.18,'sine',.05)}
  }else if(e.type==='emberbomb'){ /* 熔核爆蟲：貼近點燃引信，圈預警後自爆 */
    if(e.state==='fuse'){e.stateT-=dt;
      if(e.stateT<=0&&!e.dead){e.dead=true;
        if(e.elite)foeRing(e,6,250,'#ff8a3c',A);
        A.killFoe(e)}}
    else{chase(e.speed*(d<220?1.25:1));
      if(d<112&&e.harmless<=0){e.state='fuse';e.stateT=e.elite?.62:.78;
        A.emberCircles.push({x:e.x,y:e.y,r:e.elite?108:88,t:e.stateT,boom:0,owner:e});
        A.beep(1200,1800,.2,'square',.06)}}
  }else if(e.type==='ashmage'){ /* 灰燼法師：瞬移換位＋三向火彈 */
    const blocked=keep(300,460,e.speed);e.shootCd-=dt;e.stateT-=dt;
    if(e.stateT<=0){e.stateT=A.rand(3,3.8)*(hard?.8:1);
      A.burst(e.x,e.y,'#ff8a6b',18,200);
      let x=e.x,y=e.y,tries=0;
      do{const a=A.rand(0,A.TAU),rr=A.rand(320,470);
        x=A.clamp(player.x+Math.cos(a)*rr,A.WALL+70,A.W-A.WALL-70);
        y=A.clamp(player.y+Math.sin(a)*rr,A.WALL+70,A.H-A.WALL-70);tries++}
      while(tries<24&&(A.hitObs(x,y,44)||Math.hypot(x-player.x,y-player.y)<280));
      e.x=x;e.y=y;e.homeX=x;e.homeY=y;A.burst(e.x,e.y,'#ff8a6b',18,200);A.beep(900,300,.18,'sawtooth',.05);
      if(e.elite)foeRing(e,8,255,'#ff8a6b',A);else foeFan(e,3,.6,320,'#ffb84d',A);
      e.shootCd=Math.max(e.shootCd,1.4)}
    else if(e.shootCd<=0&&d<680&&!blocked){e.shootCd=A.rand(2.5,3.2)*(hard?.72:1);
      foeFan(e,3,.6,320,'#ffb84d',A);A.beep(620,300,.14,'sine',.04)}
  }else if(e.type==='iceturret'){ /* 冰晶炮台：定點環射，朝玩家方向留缺口可躲 */
    anchor();e.shootCd-=dt;
    if(e.shootCd<=0&&d<780){e.shootCd=A.rand(3.1,3.8)*(hard?.74:1);
      foeRing(e,e.elite?12:8,245,'#8fe3ff',A,Math.atan2(dy,dx));
      if(e.elite)for(let i=0;i<3;i++)e.pending.push({t:.35+i*.18,track:true,speed:380,color:'#bffcff',r:7});
      A.beep(1100,1600,.16,'sine',.05)}
  }else if(e.type==='tentacle'){ /* 虛空觸手：定點在玩家腳下開地面圈 */
    anchor();e.shootCd-=dt;
    if(e.shootCd<=0&&d<820){e.shootCd=A.rand(3,3.7)*(hard?.74:1);
      A.emberCircles.push({x:player.x,y:player.y,r:74,t:1.02,boom:0});
      if(e.elite)A.emberCircles.push({x:A.clamp(player.x+A.rand(-190,190),110,A.W-110),
        y:A.clamp(player.y+A.rand(-150,150),110,A.H-110),r:74,t:1.22,boom:0});
      A.beep(300,700,.22,'sine',.06)}
  }else if(e.type==='wraith'){ /* 星霜幽靈：繞行＋慢速追蹤彈（轉向有限，可繞掩體甩掉） */
    const blocked=keep(300,450,e.speed);e.shootCd-=dt;
    if(e.shootCd<=0&&d<700&&!blocked){e.shootCd=A.rand(3,3.7)*(hard?.74:1);
      const mk=(t)=>({t,track:true,speed:245,color:'#e0a8ff',r:9,extra:{homing:.85,t:3.6}});
      e.pending.push(mk(0));if(e.elite)e.pending.push(mk(.45));
      A.beep(980,620,.2,'sine',.05)}
  }
}
