/* 舞台滿版：iPhone Safari 工具列收合可視區變高時，底部不留深色帶（2027-01-01 使用者截圖） */
import {chromium} from 'playwright-core';
const exe='/home/hatch/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:874,height:341},hasTouch:true,isMobile:true});
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.goto(new URL('../index.html',import.meta.url).href);
await page.waitForTimeout(500);
await page.click('#btnEnter');await page.waitForTimeout(300);
await page.evaluate(()=>__game.start('normal'));
await page.waitForTimeout(600);
const measure=()=>page.evaluate(()=>{
  const r=id=>{const b=document.getElementById(id).getBoundingClientRect();
    return{left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height}};
  return{vw:innerWidth,vh:innerHeight,stage:r('stage'),wrap:r('wrap'),cv:r('cv')};
});
let m=await measure();
console.log('toolbar-open',JSON.stringify(m));
if(Math.abs(m.wrap.bottom-m.vh)>1||Math.abs(m.wrap.right-m.vw)>1)throw new Error('wrap not fill (toolbar open)');
// 工具列收合：可視區變高
await page.setViewportSize({width:874,height:402});
await page.waitForTimeout(400);
m=await measure();
console.log('toolbar-hidden',JSON.stringify(m));
if(Math.abs(m.stage.bottom-m.vh)>1||Math.abs(m.wrap.bottom-m.vh)>1||Math.abs(m.cv.bottom-m.vh)>1)
  throw new Error('bottom dark band: stage/wrap/canvas not fill height');
if(Math.abs(m.stage.right-m.vw)>1||Math.abs(m.wrap.right-m.vw)>1)throw new Error('right band');
// 四邊像素：底部中央不是舞台深色 #060d2a
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/215-viewport-fill-phone.png'});
const px=await page.evaluate(()=>{
  const cv=document.getElementById('cv'),c=cv.getContext('2d');
  const pts=[[cv.width/2,2],[cv.width/2,cv.height-3],[2,cv.height/2],[cv.width-3,cv.height/2]];
  return pts.map(([x,y])=>[...c.getImageData(x,y,1,1).data].slice(0,3));
});
console.log('edge pixels',JSON.stringify(px));
for(const p of px)if(p[0]===6&&p[1]===13&&p[2]===42)throw new Error('edge pixel is dark band color');
// 直式旋轉舞台也滿版
await page.setViewportSize({width:402,height:874});
await page.waitForTimeout(500);
m=await measure();
console.log('portrait-rotated',JSON.stringify(m));
if(Math.abs(m.stage.bottom-m.vh)>1||Math.abs(m.stage.right-m.vw)>1)throw new Error('portrait stage not fill');
await page.screenshot({path:'/home/hatch/workspace/mist-lantern-screenshots/216-viewport-fill-portrait.png'});
if(errs.length)throw new Error(errs.join(';'));
await browser.close();
console.log('viewport-fill-test OK');
