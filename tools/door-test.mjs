import {chromium} from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:852,height:393}});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(500);
await page.click('#btnEnter');await page.waitForTimeout(300);
await page.evaluate(()=>__game.start('normal'));
await page.waitForTimeout(300);
// 十字地圖：中央房0，四鄰房皆已清
async function setup(){
  await page.evaluate(()=>__game.start('normal'));await page.waitForTimeout(150);
  await page.evaluate(()=>{
    const m=__game.mapRooms;m.length=0;
    m.push({gx:0,gy:0,type:'start',cleared:true,visited:true,seed:1},
      {gx:1,gy:0,type:'combat',cleared:true,visited:true,seed:2},
      {gx:-1,gy:0,type:'combat',cleared:true,visited:true,seed:3},
      {gx:0,gy:-1,type:'combat',cleared:true,visited:true,seed:4},
      {gx:0,gy:1,type:'combat',cleared:true,visited:true,seed:5});
    __game.buildRoom();__game.enemies.length=0;__game.warnings.length=0;
    __game.player.hp=99;__game.player.maxHp=99;
  });
  await page.waitForTimeout(120);
}
const results={};
// 每方向：站在門洞視覺邊緣(偏移88~100)只按朝門方向鍵1.4秒，看是否換房
const cases=[
  ['e_edge+88','d',`p.x=W-90;p.y=H/2+88`],
  ['e_edge-100','d',`p.x=W-90;p.y=H/2-100`],
  ['e_pocket+90','d',`p.x=W-20;p.y=H/2+90`],
  ['w_edge+88','a',`p.x=90;p.y=H/2+88`],
  ['n_edge+88','w',`p.x=W/2+88;p.y=90`],
  ['s_edge-100','s',`p.x=W/2-100;p.y=H-90`],
  ['e_center','d',`p.x=W-160;p.y=H/2`],
  ['e_diag','d',`p.x=W-260;p.y=H/2+150`], // 只按d，靠導正滑入
];
for(const [name,key,pos] of cases){
  await setup();
  const before=await page.evaluate(()=>__game.curRoom);
  await page.evaluate((pos)=>{const p=__game.player,W=__game.RW,H=__game.RH;eval(pos)},pos);
  await page.keyboard.down(key);
  await page.waitForTimeout(1500);
  await page.keyboard.up(key);
  const after=await page.evaluate(()=>({room:__game.curRoom,x:Math.round(__game.player.x),y:Math.round(__game.player.y),W:__game.W,H:__game.H}));
  results[name]={before,...after,passed:after.room!==before};
}
// 鎖門：有敵人時朝門走不可換房
await setup();
await page.evaluate(()=>{__game.enemies.push({x:300,y:200,hp:10,r:20,type:'chaser',dead:false});
  const p=__game.player;p.x=__game.RW-90;p.y=__game.RH/2;});
await page.keyboard.down('d');await page.waitForTimeout(900);await page.keyboard.up('d');
results.locked=await page.evaluate(()=>({room:__game.curRoom,x:Math.round(__game.player.x),W:__game.W,passed:__game.curRoom===0}));
// 來回不彈跳：進東房後持續按d 1秒不應彈回
await setup();
await page.evaluate(()=>{const p=__game.player;p.x=__game.RW-160;p.y=__game.RH/2});
await page.keyboard.down('d');await page.waitForTimeout(2200);await page.keyboard.up('d');
results.noBounce=await page.evaluate(()=>({room:__game.curRoom,passed:__game.curRoom===1}));
console.log(JSON.stringify({results,errs},null,1));
await browser.close();
