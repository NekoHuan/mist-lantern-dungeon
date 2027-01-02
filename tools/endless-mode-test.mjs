/* 無盡守護神殿稽核（照元氣騎士古代傳送門塔防）：
   十字佈局/星核石左/台座三選一/五 NPC/建築部署/準備倒數/紫門出怪/
   敵人進攻路徑與衝撞星核石/清波回準備/其他模式不混
   用法：node tools/endless-mode-test.mjs */
import {chromium} from 'playwright-core';
const exe=process.argv[2]||'/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const errs=[],R={};
const page=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,isMobile:true});
page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(700);
function assert(name,cond,info){R[name]=info;if(!cond){console.log('FAIL',name,JSON.stringify(info));process.exitCode=1}}
const shot=n=>page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/'+n});

await page.evaluate(()=>{localStorage.clear();__game.startEndless()});
await page.waitForTimeout(500);
R.prep=await page.evaluate(()=>({mode:__game.mode,room:__game.roomType,wave:__game.shrine.wave,
  phase:__game.shrine.phase,timer:Math.round(__game.shrine.timer),rules:__game.modeRules(),
  stone:__game.SHRINE.stone,pedestals:__game.shrine.pedestals.map(p=>[p.x,p.kind]),
  gates:__game.SHRINE.gates.length,active:__game.shrine.activeGateIds,
  npcs:Object.keys(__game.SHRINE.npcs),merchant:__game.shrine.merchant.length,
  stalls:__game.shrine.stalls.map(s=>s.kind),portal:!!__game.portal,shop:__game.shopItems.length,
  coins:__game.player.coins,RW:__game.RW,RH:__game.RH}));
assert('shrinePrepLayout',R.prep.mode==='endless'&&R.prep.room==='shrine'&&R.prep.phase==='prep'
  &&R.prep.timer>=14&&R.prep.stone.x<500&&R.prep.pedestals.length===3
  &&R.prep.pedestals.every(p=>p[0]>R.prep.stone.x)&&R.prep.gates===6&&R.prep.active.length===2
  &&R.prep.npcs.length===5&&R.prep.merchant===3&&R.prep.stalls.length===3
  &&!R.prep.portal&&R.prep.shop===0&&R.prep.rules.minimap&&!R.prep.rules.doors
  &&!R.prep.rules.exitGuide,R.prep);
R.plans=await page.evaluate(()=>[1,3,5,15,16,30,45,75,375,46].map(w=>{const p=__game.shrineWavePlan(w);
  return[w,p.type,p.prep,p.activeArms.length,Math.round(p.hpMul*100)/100,p.dmgBonus,p.count]}));
assert('wavePlanOriginal',JSON.stringify(R.plans)===JSON.stringify([
  [1,'normal',15,1,1,0,9],[3,'swarm',35,1,1.02,0,21],[5,'elite',35,2,1.04,0,8],
  [15,'boss',35,3,1.14,0,2],[16,'normal',15,3,2,0,24],[30,'boss',35,3,2.28,0,2],
  [45,'boss',35,3,3.42,0,3],[75,'boss',35,3,5.7,1,4],[375,'boss',35,3,28.5,8,14],
  [46,'normal',15,3,4,1,24]]),R.plans);
await page.evaluate(()=>{const p=__game.player;p.x=760;p.y=1120;__game.snapCam()});
await page.waitForTimeout(450);await shot('257-shrine-prep-phone.png');

R.pedestal=await page.evaluate(()=>{const p=__game.player,s=__game.shrine;
  const t=s.pedestals.find(x=>x.kind==='weapon');p.x=t.x;p.y=t.y+70;
  __game.doPickup();
  return{after:p.weapons.slice(),left:s.pedestals.length}});
assert('pedestalChooseOne',R.pedestal.left===0&&R.pedestal.after.some(Boolean),R.pedestal);

await page.waitForTimeout(900);
R.npcs=await page.evaluate(()=>{const p=__game.player,s=__game.shrine,N=__game.SHRINE.npcs;
  p.coins=500;
  p.x=N.craftsman.x;p.y=N.craftsman.y+70;__game.doPickup();
  const craft=1+.1*(p.weaponCraft[p.wi]||0);
  return{craft,merchantY:N.merchant.y,builderY:N.builder.y}});
await page.waitForTimeout(900);
R.mentor=await page.evaluate(()=>{const p=__game.player,N=__game.SHRINE.npcs;
  p.x=N.mentor.x;p.y=N.mentor.y+70;const e0=p.maxEnergy;__game.doPickup();
  return{energyGain:p.maxEnergy-e0}});
await page.waitForTimeout(900);
R.summon=await page.evaluate(()=>{const p=__game.player,s=__game.shrine,N=__game.SHRINE.npcs;
  p.x=N.summoner.x;p.y=N.summoner.y+70;__game.doPickup();
  return{summonUsed:s.summonUsed,placing:!!s.placing}});
assert('npcActions',R.npcs.craft===1.1&&R.mentor.energyGain===20&&R.summon.summonUsed
  &&R.npcs.merchantY<760&&R.npcs.builderY>1500,{...R.npcs,...R.mentor,...R.summon});
/* 工匠強化綁單把實例：換另一把不帶走、換回還在、新同名從0、丟地重撿保留 */
R.craftInstance=await page.evaluate(()=>{const p=__game.player;__game.shrine.placing=null; /* 召喚隨機建築預覽不干擾換武器驗證 */
  const cur=p.weapon,curLv=p.weaponCraft[p.wi];
  const other=p.weapons.findIndex((w,i)=>w&&i!==p.wi);
  let swapped=null,back=null;
  if(other>=0){__game.swapWeapon();swapped={wid:p.weapon,lv:p.weaponCraft[p.wi]};
    __game.swapWeapon();back={wid:p.weapon,lv:p.weaponCraft[p.wi]}}
  return{cur,curLv,swapped,back,hud:document.getElementById('weaponName').textContent}});
assert('craftBindsInstance',R.craftInstance.curLv===1&&(!R.craftInstance.swapped
  ||(R.craftInstance.swapped.lv===0&&R.craftInstance.back.wid===R.craftInstance.cur
  &&R.craftInstance.back.lv===1))&&R.craftInstance.hud.includes('🔨+10%'),R.craftInstance);
await page.evaluate(()=>{const p=__game.player;p.x=710;p.y=470;__game.snapCam()});
await page.waitForTimeout(450);await shot('258-shrine-north-phone.png');
await page.evaluate(()=>{const p=__game.player;p.x=710;p.y=1810;__game.snapCam()});
await page.waitForTimeout(450);await shot('259-shrine-south-phone.png');

await page.waitForTimeout(900);
R.build=await page.evaluate(()=>{const p=__game.player,s=__game.shrine;
  s.placing=null;p.coins=500;
  const cover=s.stalls.find(x=>x.kind==='cover');p.x=cover.x;p.y=cover.y+70;__game.doPickup();
  return{placing:s.placing&&s.placing.kind}});
await page.waitForTimeout(900);
await page.evaluate(()=>{const p=__game.player;p.x=1600;p.y=1120;p.aim=0;p.moveDx=1;p.moveDy=0;__game.doPickup()});
await page.waitForTimeout(900);
await page.evaluate(()=>{const p=__game.player,s=__game.shrine;
  const turret=s.stalls.find(x=>x.kind==='turret');p.x=turret.x;p.y=turret.y+70;__game.doPickup()});
await page.waitForTimeout(900);
R.build2=await page.evaluate(()=>{const p=__game.player,s=__game.shrine;
  p.x=1850;p.y=1120;p.aim=0;p.moveDx=1;p.moveDy=0;__game.doPickup();
  return{buildings:s.buildings.map(b=>[b.kind,b.x,b.y,b.hp]),coins:p.coins}});
assert('buildDeploy',R.build.placing==='cover'&&R.build2.buildings.length===2
  &&R.build2.buildings[0][0]==='cover'&&R.build2.buildings[1][0]==='turret',R.build2);

await page.evaluate(()=>{const p=__game.player;p.x=__game.SHRINE.stone.x+120;p.y=1120});
await page.waitForTimeout(900);
await page.evaluate(()=>__game.doPickup());
await page.waitForTimeout(900);
await page.evaluate(()=>__game.doPickup());
await page.waitForTimeout(2600);
R.wave=await page.evaluate(()=>({phase:__game.shrine.phase,queue:__game.shrine.queue.length,
  foes:__game.enemies.length,warnings:__game.warnings.length,
  paths:__game.enemies.map(e=>e.shrinePath&&e.shrinePath.length)}));
assert('waveSpawn',R.wave.phase==='wave'&&(R.wave.foes+R.wave.warnings)>0
  &&R.wave.paths.every(n=>n>=1),R.wave);
await page.evaluate(()=>{const p=__game.player;p.x=1290;p.y=620});
await page.waitForTimeout(700);
R.oneWay=await page.evaluate(()=>__game.player.x);
assert('annexOneWay',R.oneWay>=1361,R.oneWay);
await page.evaluate(()=>{const p=__game.player;p.x=1600;p.y=1120;__game.snapCam()});
await page.waitForTimeout(500);await shot('260-shrine-wave-phone.png');

R.crash=await page.evaluate(()=>{const s=__game.shrine,st=__game.SHRINE.stone;
  const e=__game.spawnFoe('chaser',st.x+70,st.y);e.harmless=0;e.hp=e.maxHp;
  return{before:s.stoneHp}});
await page.waitForTimeout(900);
R.crashAfter=await page.evaluate(()=>__game.shrine.stoneHp);
assert('stoneCrash',R.crashAfter<R.crash.before,{before:R.crash.before,after:R.crashAfter});
await page.evaluate(()=>{__game.enemies.length=0;__game.warnings.length=0;__game.shrine.queue=[]});
await page.waitForTimeout(900);
R.nextPrep=await page.evaluate(()=>({wave:__game.shrine.wave,completed:__game.shrine.completed,
  phase:__game.shrine.phase,pedestals:__game.shrine.pedestals.length,
  merchant:__game.shrine.merchant.length,stalls:__game.shrine.stalls.length,
  buildings:__game.shrine.buildings.length}));
assert('clearBackToPrep',R.nextPrep.wave===2&&R.nextPrep.completed===1&&R.nextPrep.phase==='prep'
  &&R.nextPrep.pedestals===3&&R.nextPrep.merchant===3&&R.nextPrep.buildings===2,R.nextPrep);

/* bug 回歸：選了建築還沒選地點波次就開始，不可強制原地建造 */
await page.waitForTimeout(900);
R.carry=await page.evaluate(()=>{const p=__game.player,s=__game.shrine;
  p.coins=500;const cover=s.stalls.find(x=>x.kind==='cover');
  p.x=cover.x;p.y=cover.y+70;__game.doPickup();
  const before=s.buildings.length,coins=p.coins;
  __game.startShrineWave();
  return{phase:s.phase,placing:s.placing&&s.placing.kind,before,afterWave:s.buildings.length,coins}});
assert('placingCarriedIntoWave',R.carry.phase==='wave'&&R.carry.placing==='cover'
  &&R.carry.afterWave===R.carry.before,R.carry);
await page.evaluate(()=>{const p=__game.player;p.x=2150;p.y=1120;p.aim=0;p.moveDx=1;p.moveDy=0;__game.enemies.length=0;__game.warnings.length=0;__game.shrine.queue=[];__game.snapCam()});
await page.waitForTimeout(1100);await shot('279-shrine-placing-wave-phone.png'); /* 等互動冷卻0.8秒過再部署 */
await page.evaluate(()=>__game.doPickup());
await page.waitForTimeout(500);
R.carryPlaced=await page.evaluate(()=>{const s=__game.shrine;
  return{placing:!!s.placing,last:s.buildings[s.buildings.length-1]&&
    [s.buildings[s.buildings.length-1].kind,s.buildings[s.buildings.length-1].x]}});
assert('placingDeployedAtChosenSpot',!R.carryPlaced.placing
  &&R.carryPlaced.last[0]==='cover'&&R.carryPlaced.last[1]>2150,R.carryPlaced);
await page.evaluate(()=>{__game.enemies.length=0;__game.warnings.length=0;__game.shrine.queue=[]});
await page.waitForTimeout(900);

/* 老奶奶召喚雕像：拜過留到本波結束、結束消失、不擋路（照原作召喚物下一波結束消失） */
await page.waitForTimeout(900);
R.summonStatue=await page.evaluate(()=>{const p=__game.player,s=__game.shrine,N=__game.SHRINE.npcs;
  const orig=Math.random;Math.random=()=>0;p.coins=500;p.statue=null;
  p.x=N.summoner.x;p.y=N.summoner.y+70;__game.doPickup();Math.random=orig;
  const st=__game.statueObj;const prayed=st?__game.buyStatue():false;
  if(st){p.x=st.x;p.y=st.y;__game.snapCam()}
  return{exists:!!st,used:st&&st.used,prayed,effect:p.statue,summonWave:st&&st.summonWave,wave:s.wave}});
await page.waitForTimeout(500);await shot('293-shrine-summon-statue-phone.png');
R.summonStatueWave=await page.evaluate(()=>{const p=__game.player,st=__game.statueObj;
  const before={x:p.x,y:p.y};__game.startShrineWave();
  return{stillThere:!!__game.statueObj,phase:__game.shrine.phase,
    overlap:st?Math.hypot(p.x-st.x,p.y-st.y):-1,before}});
assert('summonStatueStaysThroughWave',R.summonStatue.exists&&R.summonStatue.used
  &&R.summonStatueWave.stillThere&&R.summonStatueWave.phase==='wave'
  &&R.summonStatueWave.overlap<1,{...R.summonStatue,...R.summonStatueWave});
await page.evaluate(()=>{__game.enemies.length=0;__game.warnings.length=0;__game.shrine.queue=[]});
await page.waitForTimeout(1100);
R.summonStatueGone=await page.evaluate(()=>({statue:!!__game.statueObj,
  phase:__game.shrine.phase,wave:__game.shrine.wave,effect:__game.player.statue}));
assert('summonStatueDespawnsAtWaveEnd',!R.summonStatueGone.statue
  &&R.summonStatueGone.phase==='prep'&&!!R.summonStatueGone.effect,R.summonStatueGone);
await page.evaluate(()=>{const N=__game.SHRINE.npcs,p=__game.player;p.x=N.summoner.x+170;p.y=N.summoner.y;__game.snapCam()});
await page.waitForTimeout(450);await shot('294-shrine-summon-statue-gone-phone.png');

/* 連點可靠：星核石快速點兩下就提前開波（舊版 0.8 秒互動冷卻吃掉第二下、第三下才出怪）；
   工匠連點升級不被冷卻吞、冷卻中按有短提示；波次中靠近工匠明講不能用 */
await page.evaluate(()=>__game.startEndless());
await page.waitForTimeout(600);
R.rapidCraft=await page.evaluate(()=>{const p=__game.player,N=__game.SHRINE.npcs;
  p.coins=9999;p.x=N.craftsman.x;p.y=N.craftsman.y+70;
  __game.doPickup();const lv1=p.weaponCraft[p.wi],c1=p.coins;
  __game.doPickup(); /* 冷卻中立刻再按：不重複扣款、跳短提示 */
  return{lv1,lvAfterBlocked:p.weaponCraft[p.wi],coinsSame:p.coins===c1,
    toast:document.getElementById('toast').textContent}});
await page.waitForTimeout(550); /* < 舊版 0.8 秒冷卻，證明連點不再被吞 */
R.rapidCraft.tap2=await page.evaluate(()=>{__game.doPickup();
  return{lv:__game.player.weaponCraft[__game.player.wi],t:__game.timeNow,
    toast:document.getElementById('toast').textContent}});
await page.waitForTimeout(550);
R.rapidCraft.tap3=await page.evaluate(()=>{__game.doPickup();
  return{lv:__game.player.weaponCraft[__game.player.wi],t:__game.timeNow,
    toast:document.getElementById('toast').textContent,phase:__game.shrine.phase}});
R.rapidCraft.lvFinal=R.rapidCraft.tap3.lv;
assert('craftsmanRapidTap',R.rapidCraft.lv1===1&&R.rapidCraft.lvAfterBlocked===1
  &&R.rapidCraft.coinsSame&&R.rapidCraft.toast==='稍等一下'&&R.rapidCraft.lvFinal===3,R.rapidCraft);
R.rapidStone=await page.evaluate(()=>{const p=__game.player;
  p.x=470;p.y=1120;__game.snapCam();__game.doPickup();
  return{phase:__game.shrine.phase,armed:__game.shrine.startArmedUntil>__game.timeNow,
    toast:document.getElementById('toast').textContent}});
await page.waitForTimeout(220); /* 快速第二下（舊版在此被 0.8 秒冷卻吃掉） */
R.rapidStone.after=await page.evaluate(()=>{__game.doPickup();
  return{phase:__game.shrine.phase,queue:__game.shrine.queue.length}});
assert('stoneDoubleTapStartsWave',R.rapidStone.phase==='prep'&&R.rapidStone.armed
  &&R.rapidStone.toast==='再點一次開始'&&R.rapidStone.after.phase==='wave'
  &&R.rapidStone.after.queue>0,R.rapidStone);
await page.waitForTimeout(400);
R.waveBusy=await page.evaluate(()=>{const p=__game.player,N=__game.SHRINE.npcs;
  p.x=N.craftsman.x;p.y=N.craftsman.y+70;const lv=p.weaponCraft[p.wi],coins=p.coins;
  const near=__game.shrineNearInteract();__game.doPickup();
  return{kind:near&&near.kind,label:near&&near.label,lvSame:p.weaponCraft[p.wi]===lv,
    coinsSame:p.coins===coins,toast:document.getElementById('toast').textContent}});
assert('waveNpcBusyHint',R.waveBusy.kind==='shrineBusy'&&R.waveBusy.label==='波次中不能用'
  &&R.waveBusy.lvSame&&R.waveBusy.coinsSame&&R.waveBusy.toast==='波次中不能用',R.waveBusy);
await page.evaluate(()=>{const p=__game.player,N=__game.SHRINE.npcs;
  p.x=N.craftsman.x;p.y=N.craftsman.y+70;__game.snapCam()});
await page.waitForTimeout(450);await shot('296-shrine-wave-busy-phone.png');

/* 怪物不可進 NPC 小房間：玩家躲門內不拉怪、怪被擋在門外改攻星核石（照原作牆升起單向） */
R.foeAnnex=await page.evaluate(()=>{const p=__game.player;
  __game.enemies.length=0;__game.warnings.length=0;__game.shrine.queue=[];
  __game.shrine.annexSide=true; /* 波次開始時人就在 NPC 區內的情境（傳送進去會被單向牆推出，不算） */
  p.x=1150;p.y=620; /* NPC 區門內 */
  const e=__game.spawnFoe('chaser',1400,620);e.harmless=0;
  const inside=__game.spawnFoe('chaser',800,430);inside.harmless=0; /* 瞬移/分裂進去也要被推出 */
  return{target:__game.chooseShrineTarget?null:null,phase:__game.shrine.phase}});
await page.waitForTimeout(1400);
R.foeAnnex.after=await page.evaluate(()=>__game.enemies.map(e=>({x:Math.round(e.x),y:Math.round(e.y),
  annex:__game.shrineInAnnex(e.x,e.y),kind:e.shrineTargetKind})));
assert('foesCannotEnterAnnex',R.foeAnnex.phase==='wave'&&R.foeAnnex.after.length>=2
  &&R.foeAnnex.after.every(e=>!e.annex&&e.x>=1361&&e.kind!=='player'),R.foeAnnex);
await page.evaluate(()=>{const p=__game.player;p.x=1600;p.y=620;__game.snapCam()});
await page.waitForTimeout(450);await shot('297-shrine-foe-annex-phone.png');

/* 建築升級照原作全場等級＋基礎生命：先升級再蓋，新建築同級同加成；升級全場回滿 */
await page.evaluate(()=>__game.startEndless());
await page.waitForTimeout(600);
R.buildingUpgradeInherit=await page.evaluate(()=>{const p=__game.player,s=__game.shrine;
  p.coins=9999;
  const up=__game.SHRINE.builderServices.find(x=>x.id==='upgradeAll');
  const hp=__game.SHRINE.builderServices.find(x=>x.id==='baseHp');
  const labelsBefore=[__game.shrineServiceLabel(up),__game.shrineServiceLabel(hp)];
  __game.shrineServiceAction(up);__game.shrineServiceAction(hp);
  const afterUpgrade={level:s.buildingLevel,bonus:s.buildingBaseBonus,buildings:s.buildings.length,
    turretLabel:__game.shrineBuildingLabel('turret'),coverLabel:__game.shrineBuildingLabel('cover')};
  s.placing={kind:'turret',price:0};const turret=__game.placeShrineBuilding(1600,1120);
  s.placing={kind:'cover',price:0};const cover=__game.placeShrineBuilding(1728,1120);
  turret.hp=1;cover.hp=2;__game.shrineServiceAction(up);
  p.x=940;p.y=1880;__game.snapCam();
  return{labelsBefore,afterUpgrade,
    turret:{level:turret.level,hp:turret.hp,maxHp:turret.maxHp},
    cover:{level:cover.level,hp:cover.hp,maxHp:cover.maxHp},
    levelAfterSecond:s.buildingLevel,
    serviceLabels:__game.SHRINE.builderServices.map(x=>__game.shrineServiceLabel(x))}});
await page.waitForTimeout(1900);await shot('298-shrine-building-upgrade-phone.png');
assert('buildingUpgradeInheritedByNewBuildings',
  R.buildingUpgradeInherit.afterUpgrade.level===2&&R.buildingUpgradeInherit.afterUpgrade.bonus===20
  &&R.buildingUpgradeInherit.afterUpgrade.buildings===0
  &&R.buildingUpgradeInherit.afterUpgrade.turretLabel.includes('Lv.2')
  &&R.buildingUpgradeInherit.afterUpgrade.turretLabel.includes('生命 88')
  &&R.buildingUpgradeInherit.afterUpgrade.coverLabel.includes('生命 156')
  &&R.buildingUpgradeInherit.turret.level===3&&R.buildingUpgradeInherit.turret.maxHp===96
  &&R.buildingUpgradeInherit.turret.hp===96
  &&R.buildingUpgradeInherit.cover.level===3&&R.buildingUpgradeInherit.cover.maxHp===172
  &&R.buildingUpgradeInherit.cover.hp===172
  &&R.buildingUpgradeInherit.labelsBefore[0].includes('新建築同級')
  &&R.buildingUpgradeInherit.labelsBefore[1].includes('新建築同加'),R.buildingUpgradeInherit);

R.settle=await page.evaluate(()=>__game.settleStardust({mode:'endless',wave:16,coins:137,kills:205,bossKills:2}));
assert('settleFormula',R.settle.gain===48+13+41+16,R.settle);

await page.evaluate(()=>__game.start('normal'));
await page.waitForTimeout(600);
R.main=await page.evaluate(()=>({rules:__game.modeRules(),rooms:__game.mapRooms.length,room:__game.roomType}));
assert('mainRulesIntact',R.main.rules.doors&&R.main.rules.minimap&&!R.main.rules.exitGuide
  &&R.main.rooms>=5&&R.main.room!=='shrine',R.main);
console.log(JSON.stringify({R,errs},null,1));
await browser.close();
if(errs.length)process.exit(1);
