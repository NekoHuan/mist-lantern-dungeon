/* 投射物外觀稽核：實體投擲物專屬外觀、槍械維持子彈、流星錘鏈球繞身全圓判定 */
import {chromium} from 'playwright-core';
import {readFileSync} from 'fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const meleeSrc=readFileSync(new URL('../js/melee.js',import.meta.url),'utf8');
const fails=[];
for(const m of ['飛盤刃飛行：圓盤直徑約74','紙飛機：白紙飛機','雪球：白雪球','珍珠：深棕珍珠','蜂蜜：琥珀色蜜滴',
  '彩虹糖：旋轉糖果','龍息：火焰彈','彩虹激光：多色光束','彗星：冰藍彗核','時鐘法杖：金色時鐘',
  '吸鐵石：紅白 U 型磁鐵','南瓜爆彈：橘南瓜','毒霧投瓶：旋轉藥瓶','蒼穹裂空劍劍氣：朝飛行方向的月牙光波，不是丟出實體劍','月牙回力刃飛行：與手持同形狀同縮放'])
  if(!src.includes(m))fails.push('缺少 '+m);
if(src.includes("b.wid==='boomerang'||b.wid==='skyblade'"))fails.push('劍氣不可與回力刃共用旋轉實體刃外觀');
for(const m of ['近戰攻擊時武器本身跟著揮動/砸下，不靜止','揮動殘影','投擲武器在空中：手上不重複畫同一把',
  'drawMeleeFx(ctx,p)','meleePoseOf(p.weapon,kk,baseAng)',"w.meleeSpecial==='swordWave'"])
  if(!src.includes(m))fails.push('缺少近戰模組入口 '+m);
for(const m of ['刀劍類統一揮砍＋刀光','劍氣是蒼穹裂空劍的特殊效果、獨立生成',
  '錘鈍器類照元氣騎士錘類','拳套直線彈出','鏈球繞身全圓','投擲類實體飛出回收',
  '刀光只畫刀身已經掃過的軌跡','第一瞬間不先出現完整弧','砸地特效在地板層','連續揮舞相位連貫不停頓','第二顆共用同一相位、正對半圈繞身'])
  if(!meleeSrc.includes(m))fails.push('缺少近戰類型模組 '+m);
if(!meleeSrc.includes('const trail=Math.min(1.04,swept),from=bladeAng-trail')||!meleeSrc.includes('if(swept<.03)return'))
  fails.push('刀光起手不可先畫完整弧，須只畫已掃過軌跡');
if(/meleeWid==='(sword|skyblade|radish|hammer|woodfish|springfist|meteorhammer)'|weapon==='(hammer|radish|woodfish|sword|skyblade)'/.test(src))fails.push('主程式不可散寫近戰武器 id 判斷');
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(600);
await page.click('#btnEnter');await page.waitForTimeout(400);
await page.evaluate(()=>__game.start('normal'));
await page.waitForTimeout(600);
const R=await page.evaluate(async()=>{
  const G=__game,P=G.player,out={};
  const setup=id=>{G.enemies.length=0;G.bullets.length=0;G.eBullets.length=0;G.setObs([]);
    P.x=398;P.y=398;P.hp=99;P.maxHp=99;P.energy=999;P.maxEnergy=999;P.invuln=99;
    P.weapons=[id,null];P.wi=0;P.weapon=id;P.fireCd=0;P.dualT=0;P.moveDx=1;P.moveDy=0;P.aim=0;P.target=null;G.setAtk(false)};
  /* 流星錘：背後敵人也打得到（繞身全圓），且不射劍氣子彈 */
  setup('meteorhammer');
  const behind=G.spawnFoe('chaser',P.x-150,P.y);behind.hp=9999;behind.maxHp=9999;behind.speed=0;
  const front=G.spawnFoe('chaser',P.x+150,P.y);front.hp=9999;front.maxHp=9999;front.speed=0;
  G.shoot();
  out.meteor={behindHp:behind.hp,frontHp:front.hp,bullets:G.bullets.length,wid:P.meleeWid,dur:P.meleeDur};
  /* 劍：自動瞄準最近敵人揮砍，扇形外（瞄準反方向）打不到 */
  setup('sword');
  const f2=G.spawnFoe('chaser',P.x+110,P.y);f2.hp=9999;f2.maxHp=9999;f2.speed=0;
  const b2=G.spawnFoe('chaser',P.x-130,P.y);b2.hp=9999;b2.maxHp=9999;b2.speed=0;
  G.shoot();out.swordBehindHp=b2.hp;
  /* 飛盤：回旋投射物 wid 正確 */
  setup('frisbee');G.shoot();
  out.frisbee=G.bullets[0]&&{wid:G.bullets[0].wid,ret:G.bullets[0].ret};
  /* 蒼穹裂空劍：近戰揮砍＋一道朝前劍氣，不回旋、不丟劍 */
  setup('skyblade');G.shoot();
  out.skyblade={meleeWid:P.meleeWid,bullets:G.bullets.map(b=>({wid:b.wid,ret:b.ret,vx:b.vx,vy:b.vy,pierce:b.pierce}))};
  /* 月牙回力刃仍是實體投擲並回旋 */
  setup('boomerang');G.shoot();
  out.boomerang=G.bullets[0]&&{wid:G.bullets[0].wid,ret:G.bullets[0].ret};
  /* 近戰類型逐把套用：刀劍/錘鈍器/拳套/鏈球/投擲，特殊劍氣只有裂空劍 */
  out.meleeAudit=Object.values(G.WEAPONS).filter(w=>w.tags&&w.tags.includes('melee')).map(w=>{
    const type=G.meleeTypeIdOf(w.id),def=G.MELEE_TYPES[type];
    const p0=G.meleePoseOf(w.id,0,0),p1=G.meleePoseOf(w.id,1,0);
    setup(w.id);G.shoot();
    return {id:w.id,type,special:w.meleeSpecial||null,held:def.held,fullCircle:!!def.fullCircle,
      poseSwing:p0&&p1?Math.abs(p1.ang-p0.ang):0,meleeWid:P.meleeWid,meleeType:P.meleeType,
      bullets:G.bullets.map(b=>({wid:b.wid,ret:!!b.ret}))};
  });
  /* 錘子照元氣騎士：砸地地面衝擊波全圓傷敵（背後也打得到）、生成地面震波 */
  setup('hammer');
  const hb=G.spawnFoe('chaser',P.x-100,P.y); /* 貼身背後仍被落點震波掃到 */hb.hp=9999;hb.maxHp=9999;hb.speed=0;
  const hf=G.spawnFoe('chaser',P.x+90,P.y);hf.hp=9999;hf.maxHp=9999;hf.speed=0;
  G.groundFx.length=0;G.shoot();
  out.hammer={behindHp:hb.hp,frontHp:hf.hp,groundFx:G.groundFx.length,
    impactDx:P.meleeImpactX-P.x,frontXAfter:hf.x-P.x,kbVx:hf.kbVx||0,fxDx:G.groundFx[0]&&G.groundFx[0].x-P.x,frontDx:90,
    fxDelay:G.groundFx[0]&&G.groundFx[0].delay,fullCircle:G.MELEE_TYPES.smash.fullCircle,
    critStun:G.MELEE_TYPES.smash.critStun,poseScaleMax:Math.max(...[0,.25,.5,.75,1].map(k=>G.meleePoseOf('hammer',k,0).scale))};
  /* 劍氣自動瞄準：敵人在320外斜向，揮砍自動轉向、劍氣朝敵人直線飛（不追蹤） */
  setup('skyblade');const sf=G.spawnFoe('chaser',P.x+495,P.y-495);sf.hp=9999;sf.maxHp=9999;sf.speed=0;
  P.aim=0;P.moveDx=1;P.moveDy=0;G.updateAim();const aimBefore=P.aim;G.shoot();
  const wave=G.bullets.find(b=>b.wid==='skyblade');
  out.swordAim={aimBefore,waveAng:wave?Math.atan2(wave.vy,wave.vx):null,meleeAng:P.meleeAng,
    poseMidAng:G.meleePoseOf('skyblade',.5,P.meleeAng).ang};
  /* 雙持斜向照原作：兩手各一把、第二把微小時間差跟上，同角度揮砍，
     劍氣同一直線前後跟隨（不是上下平行分開、不是角度岔開） */
  setup('skyblade');const df=G.spawnFoe('chaser',P.x+495,P.y-495);df.hp=9999;df.maxHp=9999;df.speed=0;
  P.dualT=5;P.aim=Math.PI;G.shoot();
  const wavesAtShoot=G.bullets.filter(b=>b.wid==='skyblade').length;
  const pendAtShoot=(P.dualPend||[]).length;
  await new Promise(r=>setTimeout(r,190)); /* 等第二把跟上 */
  const dw=G.bullets.filter(b=>b.wid==='skyblade');
  out.dualSwordAim={meleeAng:P.meleeAng,wavesAtShoot,pendAtShoot,
    waveAngs:dw.map(b=>Math.atan2(b.vy,b.vx)),
    /* 兩道劍氣沿飛行方向的間距（前後）與垂直間距（上下分開程度） */
    along:dw.length===2?Math.abs((dw[0].x-dw[1].x)*Math.cos(dw[0].vx?Math.atan2(dw[0].vy,dw[0].vx):0)+(dw[0].y-dw[1].y)*Math.sin(Math.atan2(dw[0].vy,dw[0].vx))):0,
    perp:dw.length===2?Math.abs(-(dw[0].x-dw[1].x)*Math.sin(Math.atan2(dw[0].vy,dw[0].vx))+(dw[0].y-dw[1].y)*Math.cos(Math.atan2(dw[0].vy,dw[0].vx))):99};
  /* 劍氣固定射程：同位置敵人在不同幀率下結果必須一致（舊版到期幀不判碰撞、
     只判幀末位置，射程邊緣時打得到時打不到）。495在射程內必中、515在射程外必不中 */
  out.swordRange=[];
  for(const dist of [495,515])for(const dt of [1/120,1/60,1/30,.05,.021]){
    setup('skyblade');P.x=200;P.y=398;
    const re=G.spawnFoe('chaser',P.x+dist,P.y);re.hp=9999;re.maxHp=9999;re.speed=0;
    G.shoot();
    for(let i=0;i<300&&G.bullets.length;i++)G.updateBullets(dt);
    out.swordRange.push({dist,dt:+dt.toFixed(4),hit:re.hp<9999});
  }
  /* 全部40把雙持盤點：任何武器雙持都變兩把（兩手各一把），
     射擊類兩倍彈量、近戰第二揮跟上、投擲兩把實體、劍氣兩道 */
  out.dualAudit=[];
  for(const id of Object.keys(G.WEAPONS)){
    setup(id);P.dualT=9;P.aim=0;G.shoot();
    const w=G.WEAPONS[id];
    const pend=(P.dualPend||[]).length;
    if(w.melee)await new Promise(r=>setTimeout(r,170));
    out.dualAudit.push({id,melee:!!w.melee,pellets:w.pellets||0,pend,
      bullets:G.bullets.filter(b=>b.wid===id).length,meleeWid:P.meleeWid});
  }
  /* 錘子擊退實際位移（真速度敵人會往回追）：貼身50與前方110都要明顯滑開，
     不是只給速度數字、實際被走回來抵消（2027-01-02 實機回歸） */
  out.hammerKb=[];
  for(const d0 of [50,110]){
    setup('hammer');P.x=352;P.y=352;
    const ke=G.spawnFoe('chaser',P.x+d0,P.y);ke.hp=9999;ke.maxHp=9999; /* 不歸零速度 */
    const kx0=ke.x;G.shoot();let peak=0;
    for(let i=0;i<8;i++){await new Promise(r=>setTimeout(r,50));peak=Math.max(peak,ke.x-kx0)}
    out.hammerKb.push({d0,peak:Math.round(peak),net:Math.round(ke.x-kx0)});
  }
  /* 流星錘連續兩圈：動畫時間=攻擊間隔、第二圈起始相位接第一圈結束 */
  setup('meteorhammer');G.shoot();
  const chain1={dur:P.meleeDur,cd:P.fireCd,start:P.meleeStartAng};
  P.fireCd=0;G.shoot();
  out.chain={dur:chain1.dur,cd:chain1.cd,start1:chain1.start,start2:P.meleeStartAng,
    phaseGap:Math.abs((P.meleeStartAng-chain1.start)-Math.PI*2)};
  /* 雙持流星錘：第二下只補傷害，不重置相位/動畫時間（舊版兩顆球每圈跳角度、卡又怪）；
     下一圈起始相位仍接第一圈結束，第二顆球由半圈偏移共用同一相位正對繞身 */
  setup('meteorhammer');P.chainAng=null;P.dualT=9;
  const cf=G.spawnFoe('chaser',P.x+70,P.y); /* 近一點：第一下擊退後第二下仍在繞身判定內 */cf.hp=9999;cf.maxHp=9999;cf.speed=0;
  G.shoot();
  const dualStart=P.meleeStartAng,hpAfter1=cf.hp;
  await new Promise(r=>setTimeout(r,200)); /* 等雙持第二下跟上 */
  const startAfterDual=P.meleeStartAng,tAfterDual=P.meleeT,hpAfter2=cf.hp;
  P.fireCd=0;G.shoot();
  out.dualChain={dualStart,startAfterDual,tAfterDual,dur:P.meleeDur,hpAfter1,hpAfter2,
    nextGap:Math.abs((P.meleeStartAng-dualStart)-Math.PI*2)};
  return out;
});
console.log(JSON.stringify(R));
const ok=(n,c)=>{if(!c)fails.push(n)};
ok('流星錘打背後',R.meteor.behindHp<9999);
ok('流星錘打前方',R.meteor.frontHp<9999);
ok('流星錘不射劍氣',R.meteor.bullets===0);
ok('流星錘繞身時間',R.meteor.dur>.3);
ok('劍扇形不打背後',R.swordBehindHp===9999);
ok('飛盤回旋',R.frisbee&&R.frisbee.wid==='frisbee'&&R.frisbee.ret);
ok('裂空劍近戰揮砍',R.skyblade.meleeWid==='skyblade');
ok('裂空劍一道朝前劍氣',R.skyblade.bullets.length===1&&R.skyblade.bullets[0].wid==='skyblade'&&R.skyblade.bullets[0].vx>0&&Math.abs(R.skyblade.bullets[0].vy)<1);
ok('裂空劍氣不回旋',R.skyblade.bullets[0]&&!R.skyblade.bullets[0].ret&&R.skyblade.bullets[0].pierce===99);
ok('回力刃實體回旋',R.boomerang&&R.boomerang.wid==='boomerang'&&R.boomerang.ret);
const expectedMelee={sword:'blade',skyblade:'blade',radish:'blade',hammer:'smash',woodfish:'smash',
  springfist:'fist',meteorhammer:'chain',blade:'thrown',boomerang:'thrown',frisbee:'thrown'};
ok('近戰十把齊全',R.meleeAudit.length===10);
for(const a of R.meleeAudit){
  ok(a.id+'類型',a.type===expectedMelee[a.id],a);
  if(a.type==='blade'||a.type==='smash'){
    ok(a.id+'手持揮動',a.held&&a.poseSwing>1.5&&a.meleeWid===a.id&&a.meleeType===a.type,a);
  }
  if(a.type==='fist')ok(a.id+'拳套彈出不重複手持',!a.held&&a.meleeWid===a.id&&a.bullets.length===0,a);
  if(a.type==='chain')ok(a.id+'鏈球全圓',!a.held&&a.fullCircle&&a.meleeWid===a.id&&a.bullets.length===0,a);
  if(a.type==='thrown')ok(a.id+'投擲回旋',!a.held&&a.bullets.length===1&&a.bullets[0].wid===a.id&&a.bullets[0].ret,a);
  ok(a.id+'特殊劍氣獨立',a.id==='skyblade'?a.special==='swordWave'&&a.bullets.length===1:!a.special,a);
}
if(errs.length)fails.push('pageerror '+errs.join(';'));
await browser.close();
ok('錘子震波打貼身背後',R.hammer.behindHp<9999,R.hammer);
ok('錘子擊退實際滑開明顯',R.hammerKb.every(k=>k.peak>75),R.hammerKb);
ok('錘子擊退滑行不瞬移',Math.abs(R.hammer.frontXAfter-90)<3&&R.hammer.kbVx>200,R.hammer);
ok('刀劍劍氣自動瞄準敵人方向',Math.abs(R.swordAim.aimBefore+Math.PI/4)<.05&&Math.abs(R.swordAim.waveAng+Math.PI/4)<.05&&Math.abs(R.swordAim.meleeAng+Math.PI/4)<.05,R.swordAim);
ok('揮砍中段刀身正對劍氣方向',Math.abs(R.swordAim.poseMidAng-R.swordAim.waveAng)<.001,R.swordAim);
ok('雙持第二把延遲跟上',R.dualSwordAim.wavesAtShoot===1&&R.dualSwordAim.pendAtShoot===1,R.dualSwordAim);
ok('雙持劍氣同角度前後跟隨不上下分開',R.dualSwordAim.waveAngs.length===2&&Math.abs(R.dualSwordAim.waveAngs[0]-R.dualSwordAim.waveAngs[1])<.001&&R.dualSwordAim.along>30&&R.dualSwordAim.perp<6,R.dualSwordAim);
ok('劍氣射程內同位置不同幀率必中',R.swordRange.filter(s=>s.dist===495).every(s=>s.hit),R.swordRange);
ok('劍氣射程外同位置不同幀率必不中',R.swordRange.filter(s=>s.dist===515).every(s=>!s.hit),R.swordRange);
ok('全部40把雙持盤點',R.dualAudit.length===40,R.dualAudit.length);
for(const a of R.dualAudit){
  if(a.melee)ok(a.id+'雙持第二揮跟上',a.pend===1&&a.meleeWid===a.id,a);
  else ok(a.id+'雙持兩倍彈量',a.bullets===a.pellets*2,a);
  if(a.id==='skyblade')ok('裂空劍雙持兩道劍氣',a.bullets===2,a);
}
ok('錘子落點在敵人附近不在腳下',R.hammer.impactDx>50&&Math.abs(R.hammer.fxDx-R.hammer.impactDx)<2&&R.hammer.frontDx-R.hammer.impactDx<60,R.hammer);
ok('錘子震波打前方',R.hammer.frontHp<9999,R.hammer);
ok('錘子生成地面震波',R.hammer.groundFx===1&&R.hammer.fxDelay>0,R.hammer);
ok('錘子全圓+暴擊暈眩',R.hammer.fullCircle&&R.hammer.critStun,R.hammer);
ok('錘子殘影不突然放大',R.hammer.poseScaleMax<=1.32,R.hammer);
ok('流星錘動畫=攻擊間隔',Math.abs(R.chain.dur-R.chain.cd)<.001,R.chain);
ok('流星錘相位連貫',R.chain.phaseGap<.001,R.chain);
ok('雙持流星錘第二下不重置相位',Math.abs(R.dualChain.startAfterDual-R.dualChain.dualStart)<.001,R.dualChain);
ok('雙持流星錘第二下不重置動畫時間',R.dualChain.tAfterDual<R.dualChain.dur-.08,R.dualChain);
ok('雙持流星錘兩下都有傷害',R.dualChain.hpAfter1<9999&&R.dualChain.hpAfter2<R.dualChain.hpAfter1,R.dualChain);
ok('雙持流星錘下一圈相位接續',R.dualChain.nextGap<.001,R.dualChain);
console.log('projectile-visual OK');

if(fails.length){console.error('FAIL',fails);process.exit(1)}
console.log('PASS projectile-visual dual-audit');
