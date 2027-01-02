/* 投射物外觀稽核：實體投擲物專屬外觀、槍械維持子彈、流星錘鏈球繞身全圓判定 */
import {chromium} from 'playwright-core';
import {readFileSync} from 'fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const fails=[];
for(const m of ['飛盤刃：旋轉圓盤','紙飛機：白紙飛機','雪球：白雪球','珍珠：深棕珍珠','蜂蜜：琥珀色蜜滴',
  '彩虹糖：旋轉糖果','龍息：火焰彈','彩虹激光：多色光束','彗星：冰藍彗核','時鐘法杖：金色時鐘',
  '吸鐵石：紅白 U 型磁鐵','南瓜爆彈：橘南瓜','毒霧投瓶：旋轉藥瓶','流星錘：鏈條＋尖刺球繞身',
  '星核重錘：前方砸地','彈簧拳套：拳頭直線彈出','蘿蔔/木魚槌：鈍擊擴散圈',
  '蒼穹裂空劍劍氣：朝飛行方向的月牙光波，不是丟出實體劍','月牙回力刃：實體投擲刃'])
  if(!src.includes(m))fails.push('缺少 '+m);
if(src.includes("b.wid==='boomerang'||b.wid==='skyblade'"))fails.push('劍氣不可與回力刃共用旋轉實體刃外觀');
for(const m of ['近戰攻擊時武器本身跟著揮動/砸下，不靜止','星核重錘：舉到後上方再向前砸下',
  '蘿蔔/木魚槌：短促下劈','月紋長劍/蒼穹裂空劍：大弧度橫揮','揮動殘影',
  "p.meleeWid==='meteorhammer'||p.meleeWid==='springfist'",'投擲武器在空中：手上不重複畫同一把'])
  if(!src.includes(m))fails.push('缺少近戰手持動畫 '+m);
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
  /* 劍：背後打不到（扇形維持） */
  setup('sword');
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
if(errs.length)fails.push('pageerror '+errs.join(';'));
await browser.close();
if(fails.length){console.error('FAIL',fails);process.exit(1)}
console.log('projectile-visual OK');
