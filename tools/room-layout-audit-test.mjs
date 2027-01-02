/* 房間介面擺放稽核（照元氣騎士）：地圖組成/最短路徑/起點販賣機NPC/清房白箱中央/
   精英雙箱/商店商人位置/每日4因子/各房截圖 */
import {chromium} from 'playwright-core';
import fs from 'fs';
const exe='/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:852,height:393}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(500);
await page.click('#btnEnter');await page.waitForTimeout(200);
const R={};const assert=(n,c,i)=>{R[n]={passed:!!c,info:i};if(!c)console.log('FAIL',n,JSON.stringify(i))};
const shotDir=new URL('../../mist-lantern-screenshots/',import.meta.url).pathname;
fs.mkdirSync(shotDir,{recursive:true});
const shot=async name=>{await page.waitForTimeout(350);await page.screenshot({path:shotDir+name})};

// 地圖組成 200 層
R.map=await page.evaluate(()=>{
  let ok=true,info=[];
  for(let k=0;k<200;k++){
    __game.goto(1+(k%3),1+(k%5),0);__game.genMap();
    const m=__game.mapRooms,types=m.map(r=>r.type);
    const cnt=t=>types.filter(x=>x===t).length;
    const stage=1+(k%5);
    if(cnt('start')!==1||cnt('chest')!==1)ok=false;
    if(cnt('shop')+cnt('statue')+cnt('elite')>1)ok=false;
    if(cnt('combat')<(stage===5?3:2))ok=false;
    if(cnt(stage===5?'boss':'portal')!==1)ok=false;
    if(m.length<5||m.length>8)ok=false;
    // BFS 最短路徑
    const dist=m.map(()=>-1);dist[0]=0;const q=[0];
    while(q.length){const i=q.shift();for(const[dx,dy]of[[0,-1],[0,1],[-1,0],[1,0]]){
      const j=m.findIndex(r=>r.gx===m[i].gx+dx&&r.gy===m[i].gy+dy);
      if(j>=0&&dist[j]<0){dist[j]=dist[i]+1;q.push(j)}}}
    const exit=m.findIndex(r=>r.type==='boss'||r.type==='portal');
    if(dist[exit]<3)ok=false;
    if(k===0)info=types;
  }
  return{passed:ok,info};
});
assert('mapComposition',R.map.passed,R.map.info);

// 每日 4 因子
R.daily=await page.evaluate(()=>__game.dailyFactorsFor('2027-01-02').length);
assert('daily4Factors',R.daily===4,R.daily);

// 逐房截圖：用 mapRooms 注入各類型
async function gotoRoom(type,tiles){
  await page.evaluate(([type,tiles])=>{
    __game.start('normal');
    const m=__game.mapRooms;m.length=0;
    m.push({gx:0,gy:0,type,cleared:false,visited:true,seed:7,tiles,npc:true,startKind:'vending'},
           {gx:1,gy:0,type:'portal',cleared:false,visited:false,seed:8,tiles:{w:11,h:11}});
    __game.setCurRoom(0);__game.buildRoom('w');
    __game.player.x=__game.RW/2;__game.player.y=__game.RH/2+120;__game.snapCam();
  },[type,tiles]);
}
await page.evaluate(()=>__game.enterLobby());
await page.evaluate(()=>{__game.player.x=950;__game.player.y=402;__game.snapCam()});
await shot('264-audit-lobby-phone.png');
await gotoRoom('start',{w:11,h:11});await shot('265-audit-start-phone.png');
R.start=await page.evaluate(()=>({shop:__game.shopItems.length,npc:!!__game.npc}));
assert('startVending',R.start.shop===3,R.start);
await gotoRoom('combat',{w:15,h:15});await page.waitForTimeout(1600);await shot('266-audit-combat-phone.png');
// 清房白箱在中央
await page.evaluate(()=>{__game.enemies.length=0;__game.warnings.length=0});
await page.waitForTimeout(600);
R.white=await page.evaluate(()=>{const p=__game.pickups.find(q=>q.whiteChest);
  return p?{x:Math.round(p.x),y:Math.round(p.y),cx:Math.round(__game.RW/2),cy:Math.round(__game.RH/2)}:null});
assert('whiteChestCenter',R.white&&R.white.x===R.white.cx&&R.white.y===R.white.cy,R.white);
await shot('267-audit-combat-clear-phone.png');
await gotoRoom('shop',{w:11,h:11});await shot('268-audit-shop-phone.png');
R.shop=await page.evaluate(()=>({merchant:!!(__game.npc&&__game.npc.merchant),items:__game.shopItems.length,
  merchantAbove:__game.npc.y<__game.shopItems[0].y}));
assert('shopMerchantBehind',R.shop.merchant&&R.shop.items===3&&R.shop.merchantAbove,R.shop);
await gotoRoom('chest',{w:11,h:11});await shot('269-audit-chest-phone.png');
await gotoRoom('statue',{w:11,h:11});await shot('270-audit-statue-phone.png');
await gotoRoom('elite',{w:15,h:15});await page.waitForTimeout(1600);
await page.evaluate(()=>{__game.enemies.length=0;__game.warnings.length=0});
await page.waitForTimeout(600);
R.elite=await page.evaluate(()=>({chests:__game.pickups.filter(q=>q.chest&&!q.opened).length}));
assert('eliteTwoChests',R.elite.chests===2,R.elite);
await shot('271-audit-elite-clear-phone.png');
await gotoRoom('boss',{w:21,h:21});await page.waitForTimeout(1500);await shot('272-audit-boss-phone.png');
await gotoRoom('portal',{w:11,h:11});await shot('273-audit-portal-phone.png');
// 紀錄地窖
await page.evaluate(()=>__game.enterLobby());
await page.evaluate(()=>{__game.renderRecords();document.querySelector('#scrRecords').classList.add('on')});
await shot('274-audit-records-phone.png');
await page.evaluate(()=>{document.querySelector('#scrRecords').classList.remove('on')});
// 守護神殿 / 連戰補給 / 每日
await page.evaluate(()=>__game.startEndless());await shot('275-audit-shrine-phone.png');
await page.evaluate(()=>{__game.startBossRush('normal');__game.buildSupply()});await shot('276-audit-supply-phone.png');
await page.evaluate(()=>__game.startDaily());await page.waitForTimeout(600);await shot('277-audit-daily-phone.png');

console.log(JSON.stringify({R,errs},null,1));
await browser.close();
const failed=Object.entries(R).filter(([k,v])=>v&&v.passed===false);
if(errs.length||failed.length){console.log('FAILED',failed.map(f=>f[0]),errs);process.exit(1)}
console.log('room-layout-audit-test OK');
