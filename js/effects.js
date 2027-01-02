/* 霧燈地牢模組：特效（STYLE 視覺參數唯一來源＋柔和面板/膠囊/光暈＋粒子/火花/浮字）
   原則（2026-12-30 使用者定案）：特效/框線自行判斷清除或羽化模糊半透明，不留死硬線條。
   parts/floats/rand/TAU 為主程式全域，呼叫時才存取。 */
/* ================= 視覺風格模組 STYLE（唯一參數來源，勿逐處補丁） =================
   原則（2026-12-30 使用者定案）：特效/框線/邊框一律自行判斷——
   不必要的清除；需要的羽化、模糊、半透明融入背景，不留死硬線條。
   - 面板/膠囊/卡片/按鈕：半透明漸層底＋柔和陰影，不描硬框（邊框透明度 ≤.22）
   - 牆體/地面：明暗與陰影分界，不用描邊線；地磚不畫格線
   - 特殊地面（冰面/餘燼圈等）：只用羽化圖案，不寫文字
   - 特效：半透明羽化融入世界，預警圈可辨識但不死硬
   新內容一律引用 STYLE 參數與 softPanel/softCapsule/softGlow，交付前逐畫面自檢硬框殘留。 */
const STYLE={
  borderA:.16,        /* 一般邊框透明度上限 */
  borderHiA:.38,      /* 強調/選中/靠近狀態邊框透明度上限 */
  borderW:1.5,        /* 邊框寬度上限 */
  panelA:.62,         /* 面板底透明度 */
  capsuleA:.6,        /* 膠囊底透明度 */
  shadow:'rgba(0,0,0,.32)', shadowBlur:18,
  feather:5,          /* 羽化層數 */
  fxA:.5,             /* 特效主體透明度基準 */
  warnA:.5,           /* 預警圈透明度 */
  floorTile:54, floorVar:.07, /* 地面紋理：磚大小/明暗變化幅度 */
};
function rgba(hex,a){const n=parseInt(hex.slice(1),16);
  return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')'}
/* 柔和面板：半透明漸層底＋柔影，無硬框（強調時才加淡邊） */
function softPanel(c,x,y,w,h,r,top,bottom,hi){
  c.save();c.shadowColor=STYLE.shadow;c.shadowBlur=STYLE.shadowBlur;c.shadowOffsetY=4;
  const g=c.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,top);g.addColorStop(1,bottom);
  c.fillStyle=g;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  c.shadowBlur=0;c.shadowOffsetY=0;
  if(hi){c.strokeStyle='rgba(255,243,196,'+STYLE.borderHiA+')';c.lineWidth=STYLE.borderW;
    c.beginPath();c.roundRect(x,y,w,h,r);c.stroke()}
  c.restore();
}
/* 柔和膠囊提示：半透明底＋柔影，無描邊 */
function softCapsule(c,cx,cy,tw,h,fill){
  c.save();c.shadowColor=STYLE.shadow;c.shadowBlur=12;c.shadowOffsetY=3;
  c.fillStyle=fill||('rgba(8,16,44,'+STYLE.capsuleA+')');
  c.beginPath();c.roundRect(cx-tw/2,cy-h/2,tw,h,h/2);c.fill();c.restore();
}
/* 羽化光暈：放射漸層半透明融入背景 */
function softGlow(c,x,y,r,col,a){
  const g=c.createRadialGradient(x,y,2,x,y,r);
  g.addColorStop(0,'rgba('+col+','+a+')');g.addColorStop(1,'rgba('+col+',0)');
  c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}

/* 地面震波（錘鈍器照元氣騎士：不直接揮砍傷人，砸地打出地面衝擊波）
   畫在地板層、角色與敵人之下：落點先出現壓暗陰影，砸下後三圈橢圓波紋
   一波波往外擴（透視壓扁貼地）、地面裂紋、塵土與碎石，羽化淡出不留硬線。
   計時只在 updateTimers 遞減（updateGroundFx 由它呼叫），上限 10 個防累積。 */
let groundFx=[];
function clearGroundFx(){groundFx.length=0}
function spawnGroundSmash(x,y,color,power,delay,reach){
  if(groundFx.length>10)groundFx.splice(0,groundFx.length-10);
  const cracks=[],pebbles=[],dust=[];
  for(let i=0;i<9;i++){const a=i/9*TAU+Math.random()*.5,len=(52+Math.random()*58)*(power||1);
    cracks.push({a,len,j1:(Math.random()-.5)*.55,j2:(Math.random()-.5)*.55})}
  for(let i=0;i<16;i++){const a=Math.random()*TAU,sp=90+Math.random()*210;
    pebbles.push({a,sp,up:120+Math.random()*190,size:2.5+Math.random()*4.5,spin:Math.random()*TAU})}
  for(let i=0;i<14;i++)dust.push({a:i/14*TAU+Math.random()*.35,r:.55+Math.random()*.5,size:16+Math.random()*26});
  groundFx.push({x,y,color:color||'#ffd23c',power:power||1,reach:reach||150,
    delay:delay||0,t:-(delay||0),life:.78,cracks,pebbles,dust,
    shook:false,shook2:false,seed:Math.random()*100});
}
function updateGroundFx(dt){
  if(!groundFx.length)return;
  for(const f of groundFx){
    const prev=f.t;f.t+=dt;
    /* 砸下瞬間震屏＋低沉悶響，第二圈波紋到時再小震一下，一波波的節奏 */
    if(prev<0&&f.t>=0&&!f.shook){f.shook=true;
      if(typeof shake!=='undefined'&&typeof roomType!=='undefined'&&roomType!=='lobby')
        shake=Math.max(shake,4.6*f.power);
      if(typeof beep==='function'){beep(120,42,.22,'sine',.14);beep(64,34,.3,'triangle',.12)}
      if(typeof noiseBurst==='function')noiseBurst(.16,.07,520);
    }
    if(prev<.13&&f.t>=.13&&!f.shook2){f.shook2=true;
      if(typeof shake!=='undefined'&&typeof roomType!=='undefined'&&roomType!=='lobby')
        shake=Math.max(shake,2.1*f.power);}
  }
  groundFx=groundFx.filter(f=>f.t<f.life);
}
function drawGroundFx(c){
  for(const f of groundFx){
    const R=f.reach*f.power;
    if(f.t<0){ /* 砸下前：落點陰影逐漸壓暗收緊，看得出錘子要砸在地面哪裡 */
      const k=1-Math.min(1,-f.t/.16),rx=(64-k*22)*f.power;
      c.save();c.translate(f.x,f.y);c.scale(1,.66);
      const g=c.createRadialGradient(0,0,2,0,0,rx);
      g.addColorStop(0,'rgba(0,0,0,'+(.16+.3*k)+')');g.addColorStop(1,'rgba(0,0,0,0)');
      c.fillStyle=g;c.beginPath();c.arc(0,0,rx,0,TAU);c.fill();c.restore();continue;
    }
    const k=Math.min(1,f.t/f.life),fade=1-k;
    c.save();c.translate(f.x,f.y);
    /* 落點凹陷：中心壓暗的橢圓漸層，貼在地板上 */
    c.save();c.scale(1,.66);
    const dg=c.createRadialGradient(0,0,2,0,0,R*.62);
    dg.addColorStop(0,'rgba(12,8,4,'+(.42*fade)+')');
    dg.addColorStop(.65,'rgba(20,14,8,'+(.22*fade)+')');dg.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=dg;c.beginPath();c.arc(0,0,R*.62,0,TAU);c.fill();c.restore();
    /* 地面裂紋：由落點往外鋸齒延伸（y 壓扁 .5 貼地透視），先深色溝、再淡色邊 */
    const crackK=Math.min(1,f.t/.14),crackA=.55*Math.min(1,fade*1.8);
    if(crackA>0)for(const cr of f.cracks){
      const pts=[[0,0]];
      for(let s=1;s<=3;s++){const d=cr.len*crackK*s/3,a=cr.a+(s===1?cr.j1:s===2?cr.j2:cr.j1*.4);
        pts.push([Math.cos(a)*d,Math.sin(a)*d*.66])}
      for(const pass of[[3.4,'rgba(16,10,6,'+crackA+')',0],[1.4,'rgba(235,220,190,'+(crackA*.4)+')',1.6]]){
        c.strokeStyle=pass[1];c.lineWidth=pass[0];c.lineCap='round';c.lineJoin='round';
        c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]+pass[2]):c.moveTo(p[0],p[1]+pass[2]));c.stroke();
      }
    }
    /* 三圈震波：一波波往外擴，橢圓壓扁 .44 貼地；多層羽化描邊，不用亮色硬圈 */
    const waves=[{delay:0,max:R*.58,w:14,a:.8},{delay:.11,max:R*.84,w:11,a:.62},{delay:.23,max:R*1.08,w:9,a:.46}];
    for(const wv of waves){
      const q=(f.t-wv.delay)/.42;if(q<=0||q>=1)continue;
      const ease=1-Math.pow(1-q,2.4),rx=16+ease*wv.max,alpha=wv.a*(1-q)*(1-q*.35);
      /* 分段羽化弧而非完整細圈：像地面被震起的塵土前緣，不像浮空軌道環 */
      for(let layer=0;layer<3;layer++){
        c.strokeStyle=layer===1?'rgba(245,232,205,'+(alpha*.8)+')':'rgba(190,165,125,'+(alpha*.48)+')';
        c.lineWidth=Math.max(1.4,wv.w*(1-q*.6)-layer*3.2);c.lineCap='round';
        for(let seg=0;seg<26;seg++){
          if(((seg*7+Math.floor(f.seed)+layer*3)%5)===0)continue; /*  deterministic 缺口 */
          const a0=seg/26*TAU,a1=a0+TAU/26*.82;
          c.beginPath();c.ellipse(0,0,rx+layer*3.5,(rx+layer*3.5)*.66,0,a0,a1);c.stroke();
        }
      }
      /* 武器色只淡淡染最內圈，不搶地面感 */
      if(wv.delay===0){c.strokeStyle=rgba(f.color,alpha*.4);c.lineWidth=3.5;
        c.beginPath();c.ellipse(0,0,rx*.92,rx*.92*.66,0,0,TAU);c.stroke()}
    }
    /* 塵土：沿震波前緣的貼地橢圓塵團，往外推開並淡出 */
    const dustK=Math.min(1,f.t/.5);
    for(const d of f.dust){
      const rr=(26+dustK*R*1.05)*d.r,px=Math.cos(d.a)*rr,py=Math.sin(d.a)*rr*.66;
      const sz=d.size*(0.7+dustK*.9)*f.power,a=.32*(1-dustK)*(1-dustK);
      if(a<=0)continue;
      c.save();c.translate(px,py);c.scale(1,.5);
      const g=c.createRadialGradient(0,0,1,0,0,sz);
      g.addColorStop(0,'rgba(205,185,150,'+a+')');g.addColorStop(1,'rgba(205,185,150,0)');
      c.fillStyle=g;c.beginPath();c.arc(0,0,sz,0,TAU);c.fill();c.restore();
    }
    /* 碎石：拋起再落回地面，腳下有小影子，不像浮在螢幕上的粒子 */
    for(const pb of f.pebbles){
      const tt=f.t;if(tt>.62)continue;
      const gx=Math.cos(pb.a)*pb.sp*tt,gy=Math.sin(pb.a)*pb.sp*tt*.66;
      const h=Math.max(0,pb.up*tt-430*tt*tt);
      c.fillStyle='rgba(0,0,0,'+(.3*(1-tt/.62))+')';
      c.beginPath();c.ellipse(gx,gy,pb.size*1.15,pb.size*.45,0,0,TAU);c.fill();
      c.save();c.translate(gx,gy-h);c.rotate(pb.spin+tt*9);
      c.fillStyle='rgba(150,128,98,'+(.95*(1-tt/.7))+')';
      c.beginPath();c.moveTo(-pb.size,0);c.lineTo(0,-pb.size*.8);c.lineTo(pb.size,0);c.lineTo(0,pb.size*.8);
      c.closePath();c.fill();c.restore();
    }
    c.restore();
  }
}
function burst(x,y,color,n,spd){
  if(parts.length>220)return; /* 粒子上限，防累積卡頓 */
  for(let i=0;i<n;i++){const a=rand(0,TAU),s=rand(spd*.3,spd);
    parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:rand(.3,.7),max:.7,color,size:rand(2,5)});}
}
function sparks(x,y,ang,color,n){ /* 命中火花：沿彈道方向噴濺 */
  if(parts.length>220)return;
  for(let i=0;i<n;i++){const a=ang+rand(-.9,.9),sp=rand(140,340);
    parts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,t:rand(.12,.3),max:.3,color,size:rand(2,4)})}
}
function floatText(x,y,txt,color){
  /* 浮字節流：同文字已在畫面上只刷新位置/時間，不疊字（護盾擋下/打掉子彈/撿取等同類） */
  const exist=floats.find(f=>f.txt===txt&&f.t>.15);
  if(exist){exist.x=x;exist.y=y;exist.t=.8;return}
  if(floats.length>24)floats.splice(0,floats.length-24); /* 浮字上限 */
  floats.push({x,y,txt,color:color||'#fff',t:.8});
}
function hurtPlayer(dmg,fromX,fromY,opts){
  if(isHard())dmg+=1; /* 挑戰照吊炸天：玩家受到所有傷害 +1（敵彈/接觸/地面/Boss 統一入口） */
  if(player.invuln>0||player.dashT>0||state!=='play')return;
  if(player.statueShieldT>0){ /* 聖盾雕像力場：擋下一次傷害（照元氣騎士聖騎士雕像） */
    player.statueShieldT=0;player.invuln=Math.max(player.invuln,.6);
    floatText(player.x,player.y-44,'力場擋下！','#fff3c4');
    burst(player.x,player.y,'#fff3c4',20,220);beep(1000,1400,.14,'sine',.09);updateHUD();return}
  if(opts&&opts.fire&&(player.fireImmune||player.immuneFire)){ /* 機關師被動/燼火護符照元氣騎士：免疫火焰 */
    floatText(player.x,player.y-40,'火焰免疫','#ffb84d');player.invuln=Math.max(player.invuln,.5);return}
  if(opts&&opts.poison&&player.immunePoison){floatText(player.x,player.y-40,'毒氣免疫','#9fe870');player.invuln=Math.max(player.invuln,.5);return}
  if(opts&&opts.contact&&player.immuneTrap){floatText(player.x,player.y-40,'碰撞免疫','#ffd97a');player.invuln=Math.max(player.invuln,.5);return}
  if(opts&&opts.explosion&&player.immuneFire)dmg=Math.max(1,Math.ceil(dmg*.4)); /* 防爆：爆炸傷害降低（原作 5→2） */
  if(typeof ensureRunTrack==='function'){const t=ensureRunTrack();t.hurt++;if(roomType==='boss')t.bossHurt++} /* 成就無傷追蹤：護盾擋下也算受擊，免疫/力場擋下不算 */
  player.lastHurtT=timeNow;player.shieldRegenT=0;
  if(player.shield>0){
    const over=dmg-player.shield;
    player.shield=Math.max(0,player.shield-dmg);
    if(player.shield<=0&&player.shieldBlast){ /* 護盾衝擊（照元氣騎士）：護盾打空釋放衝擊波清敵彈 */
      for(const b of eBullets)if(Math.hypot(b.x-player.x,b.y-player.y)<200)b.t=0;
      for(const e of[...enemies])if(Math.hypot(e.x-player.x,e.y-player.y)<200+e.r)
        damageFoe(e,5,Math.atan2(e.y-player.y,e.x-player.x),{noCrit:true});
      rings.push({x:player.x,y:player.y,r:30,t:.35,max:.35,color:'126,232,216',w:6});
      floatText(player.x,player.y-52,'護盾衝擊！','#7ee8d8');beep(300,900,.2,'sine',.1)}
    if(over>0&&!player.armorBlock)player.hp-=over; /* 騎士被動：單次傷害大於護盾時護盾全抵、不扣血 */
    floatText(player.x,player.y-40,'護盾擋下','#9ff5e4');
    burst(player.x,player.y,'#7fe8d8',14,170);beep(900,520,.14,'sine',.09);
  }else{
    player.hp-=dmg;burst(player.x,player.y,'#ff5a6e',14,170);
  }
  player.invuln=(typeof isMainNormal==='function'&&isMainNormal())?MAIN_NORMAL_TUNING.invuln:.95;shake=Math.max(shake,7);SFX.hurt();hurtFlashT=.45;hitstopT=Math.max(hitstopT,.05);
  const a=Math.atan2(player.y-fromY,player.x-fromX);
  player.x+=Math.cos(a)*26;player.y+=Math.sin(a)*26;
  updateHUD();
  if(player.hp<=0)endGame(false);
}
function dropCoins(x,y,total){
  let left=Math.round(total*(isHard()?1.5:1)*(hasFactor('coinDouble')?2:1)); /* 挑戰金幣×1.5，每日因子金幣雙倍 */
  while(left>0){const v=Math.min(left,Math.round(rand(2,5)));left-=v;
    drops.push({x:x+rand(-26,26),y:y+rand(-20,20),kind:'coin',val:v,bob:rand(0,6),vx:0,vy:0});}
}
