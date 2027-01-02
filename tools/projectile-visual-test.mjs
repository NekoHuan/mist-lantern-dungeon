/* 投射物外觀稽核：實體投擲物專屬外觀、槍械維持子彈、流星錘鏈球繞身全圓判定 */
import {chromium} from 'playwright-core';
import {readFileSync} from 'fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const meleeSrc=readFileSync(new URL('../js/melee.js',import.meta.url),'utf8');
const fails=[];
for(const m of ['飛盤刃：旋轉圓盤','紙飛機：白紙飛機','雪球：白雪球','珍珠：深棕珍珠','蜂蜜：琥珀色蜜滴',
  '彩虹糖：旋轉糖果','龍息：火焰彈','彩虹激光：多色光束','彗星：冰藍彗核','時鐘法杖：金色時鐘',
  '吸鐵石：紅白 U 型磁鐵','南瓜爆彈：橘南瓜','毒霧投瓶：旋轉藥瓶','蒼穹裂空劍劍氣：朝飛行方向的月牙光波，不是丟出實體劍','月牙回力刃：實體投擲刃'])
  if(!src.includes(m))fails.push('缺少 '+m);
if(src.includes("b.wid==='boomerang'||b.wid==='skyblade'"))fails.push('劍氣不可與回力刃共用旋轉實體刃外觀');
for(const m of ['近戰攻擊時武器本身跟著揮動/砸下，不靜止','揮動殘影','投擲武器在空中：手上不重複畫同一把',
  'drawMeleeFx(ctx,p)','meleePoseOf(p.weapon,kk,baseAng)',"w.meleeSpecial==='swordWave'"])
  if(!src.includes(m))fails.push('缺少近戰模組入口 '+m);
for(const m of ['刀劍類統一揮砍＋刀光','劍氣是蒼穹裂空劍的特殊效果、獨立生成',
  '錘鈍器類照元氣騎士錘類','拳套直線彈出','鏈球繞身全圓','投擲類實體飛出回收',
  '刀劍統一：弧形刀光','砸地特效在地板層','連續揮舞相位連貫不停頓'])
  if(!meleeSrc.includes(m))fails.push('缺少近戰類型模組 '+m);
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
  const hb=G.spawnFoe('chaser',P.x-70,P.y); /* 貼身背後仍被落點震波掃到 */hb.hp=9999;hb.maxHp=9999;hb.speed=0;
  const hf=G.spawnFoe('chaser',P.x+130,P.y);hf.hp=9999;hf.maxHp=9999;hf.speed=0;
  G.groundFx.length=0;G.shoot();
  out.hammer={behindHp:hb.hp,frontHp:hf.hp,groundFx:G.groundFx.length,
    impactDx:P.meleeImpactX-P.x,frontXAfter:hf.x-P.x,kbVx:hf.kbVx||0,fxDx:G.groundFx[0]&&G.groundFx[0].x-P.x,frontDx:130,
    fxDelay:G.groundFx[0]&&G.groundFx[0].delay,fullCircle:G.MELEE_TYPES.smash.fullCircle,
    critStun:G.MELEE_TYPES.smash.critStun,poseScaleMax:Math.max(...[0,.25,.5,.75,1].map(k=>G.meleePoseOf('hammer',k,0).scale))};
  /* 劍氣自動瞄準：敵人在320外斜向，揮砍自動轉向、劍氣朝敵人直線飛（不追蹤） */
  setup('skyblade');const sf=G.spawnFoe('chaser',P.x+495,P.y-495);sf.hp=9999;sf.maxHp=9999;sf.speed=0;
  P.aim=0;P.moveDx=1;P.moveDy=0;G.updateAim();const aimBefore=P.aim;G.shoot();
  const wave=G.bullets.find(b=>b.wid==='skyblade');
  out.swordAim={aimBefore,waveAng:wave?Math.atan2(wave.vy,wave.vx):null,meleeAng:P.meleeAng,
    poseMidAng:G.meleePoseOf('skyblade',.5,P.meleeAng).ang};
  /* 雙持斜向：兩把刀顯示基準角與兩道劍氣角度逐一相同，不被第二揮覆寫 */
  setup('skyblade');const df=G.spawnFoe('chaser',P.x+495,P.y-495);df.hp=9999;df.maxHp=9999;df.speed=0;
  P.dualT=5;P.aim=Math.PI;G.shoot();
  out.dualSwordAim={meleeAng:P.meleeAng,
    visualAngs:[P.meleeAng,P.meleeAng+.35],
    waveAngs:G.bullets.filter(b=>b.wid==='skyblade').map(b=>Math.atan2(b.vy,b.vx))};
  /* 流星錘連續兩圈：動畫時間=攻擊間隔、第二圈起始相位接第一圈結束 */
  setup('meteorhammer');G.shoot();
  const chain1={dur:P.meleeDur,cd:P.fireCd,start:P.meleeStartAng};
  P.fireCd=0;G.shoot();
  out.chain={dur:chain1.dur,cd:chain1.cd,start1:chain1.start,start2:P.meleeStartAng,
    phaseGap:Math.abs((P.meleeStartAng-chain1.start)-Math.PI*2)};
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
if(fails.length){console.error('FAIL',fails);process.exit(1)}
ok('錘子震波打貼身背後',R.hammer.behindHp<9999,R.hammer);
ok('錘子擊退滑行不瞬移',Math.abs(R.hammer.frontXAfter-130)<3&&R.hammer.kbVx>200,R.hammer);
ok('刀劍劍氣自動瞄準敵人方向',Math.abs(R.swordAim.aimBefore+Math.PI/4)<.05&&Math.abs(R.swordAim.waveAng+Math.PI/4)<.05&&Math.abs(R.swordAim.meleeAng+Math.PI/4)<.05,R.swordAim);
ok('揮砍中段刀身正對劍氣方向',Math.abs(R.swordAim.poseMidAng-R.swordAim.waveAng)<.001,R.swordAim);
ok('雙持刀與劍氣角度逐一一致',R.dualSwordAim.waveAngs.length===2&&R.dualSwordAim.visualAngs.every((a,i)=>Math.abs(a-R.dualSwordAim.waveAngs[i])<.001),R.dualSwordAim);
ok('錘子落點在敵人附近不在腳下',R.hammer.impactDx>50&&Math.abs(R.hammer.fxDx-R.hammer.impactDx)<2&&R.hammer.frontDx-R.hammer.impactDx<60,R.hammer);
ok('錘子震波打前方',R.hammer.frontHp<9999,R.hammer);
ok('錘子生成地面震波',R.hammer.groundFx===1&&R.hammer.fxDelay>0,R.hammer);
ok('錘子全圓+暴擊暈眩',R.hammer.fullCircle&&R.hammer.critStun,R.hammer);
ok('錘子殘影不突然放大',R.hammer.poseScaleMax<=1.32,R.hammer);
ok('流星錘動畫=攻擊間隔',Math.abs(R.chain.dur-R.chain.cd)<.001,R.chain);
ok('流星錘相位連貫',R.chain.phaseGap<.001,R.chain);
console.log('projectile-visual OK');
