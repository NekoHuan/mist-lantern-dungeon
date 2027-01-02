/* 霧燈地牢模組：近戰類型（2027-01-02 使用者定案，模組化區分）
   刀劍類統一揮砍＋刀光；劍氣是蒼穹裂空劍的特殊效果、獨立生成，不混進刀劍基本揮砍。
   錘鈍器類照元氣騎士錘類：舉起再砸地，不直接揮砍傷人，靠揮出落點的地面衝擊波全圓傷敵消彈（落點在瞄準方向前方、有敵人靠近敵人腳下，不在玩家腳下）、暴擊暈眩；
   拳套直線彈出；鏈球繞身全圓、連續揮舞相位連貫不停頓；投擲類實體飛出回收。
   新增近戰武器只在 js/weapons.js 標 meleeType（特殊效果另標 meleeSpecial），主流程不散寫武器 id 判斷。 */
const MELEE_PI2=Math.PI*2;
const MELEE_TYPES={
  blade:{label:'刀劍',dur:.22,arc:1.25,held:true,
    pose(k,baseAng){const ease=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
      /* 揮砍以瞄準方向 baseAng 為中心左右對稱掃過，中段刀身正對敵人；
         劍氣用同一個 baseAng 發射，不會刀往一邊、劍氣往另一邊 */
      return {ang:baseAng-1.14+ease*2.28,orbitR:30+Math.sin(k*Math.PI)*17,scale:1.32}},
    drawFx(ctx,p,k,arcR){ /* 刀劍統一：刀光只畫刀身已經掃過的軌跡，從起手逐漸長出，
       第一瞬間不先出現完整弧（避免瞄右邊時頭上先冒一條弧）；尾端淡、近刀身亮 */
      const ease=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
      const startAng=p.meleeAng-1.14,bladeAng=startAng+ease*2.28;
      const swept=bladeAng-startAng;if(swept<.03)return;
      const trail=Math.min(1.04,swept),from=bladeAng-trail;
      ctx.lineCap='round';
      const segs=14;
      for(let i=0;i<segs;i++){const t0=i/segs,t1=(i+1)/segs;
        ctx.globalAlpha=.88*(1-k*.45)*Math.pow(t1,1.6);
        ctx.strokeStyle=p.meleeColor||'#ffd97a';ctx.lineWidth=4+10*t1;
        ctx.beginPath();ctx.arc(p.x,p.y,arcR,from+trail*t0,from+trail*t1+.012);ctx.stroke();
        ctx.globalAlpha*=.85;ctx.strokeStyle='#fff3c4';ctx.lineWidth=1.5+3.5*t1;
        ctx.beginPath();ctx.arc(p.x,p.y,arcR,from+trail*t0,from+trail*t1+.012);ctx.stroke();}
    }},
  smash:{label:'錘鈍器',dur:.3,arc:Math.PI,fullCircle:true,critStun:true,held:true,impactK:.52,
    pose(k,baseAng){ /* 錘鈍器統一：先舉到後上方短暫蓄勢，再加速向前砸下；縮放只小幅變化，
       不中段突然放大（殘影跟著同軌跡淡出，玩家不會覺得武器忽然變大一號） */
      const ease=k<.42?.14*(k/.42):.14+.86*Math.pow((k-.42)/.58,1.35);
      return {ang:baseAng-1.42+ease*1.74,
        orbitR:30+Math.sin(Math.min(1,k*1.02)*Math.PI)*8+ease*34, /* 砸下時錘頭伸向身前落點，不在腳下原地砸 */
        scale:1.24+Math.sin(Math.min(1,k*1.05)*Math.PI)*.07}},
    drawFx(){ /* 砸地特效在地板層（js/effects.js drawGroundFx）：落點陰影→三圈貼地
       震波一波波擴散＋裂紋塵土碎石。不在角色層畫亮圈，避免像浮在螢幕上 */}},
  fist:{label:'拳套',dur:.22,arc:1.25,held:false,
    pose(){return null},
    drawFx(ctx,p,k,arcR){ /* 拳套：彈簧＋拳頭直線彈出回收，手上不重複畫 */
      const ext=Math.sin(Math.min(1,k*1.15)*Math.PI)*arcR;
      const fx=p.x+Math.cos(p.meleeAng)*ext,fy=p.y+Math.sin(p.meleeAng)*ext;
      ctx.strokeStyle='#8a93b8';ctx.lineWidth=5;ctx.beginPath();
      for(let i=0;i<=6;i++){const t=i/6,px=p.x+Math.cos(p.meleeAng)*ext*t-Math.sin(p.meleeAng)*(i%2?9:-9),
        py=p.y+Math.sin(p.meleeAng)*ext*t+Math.cos(p.meleeAng)*(i%2?9:-9);i?ctx.lineTo(px,py):ctx.moveTo(px,py)}
      ctx.stroke();
      ctx.fillStyle='#ff7a9a';ctx.beginPath();ctx.arc(fx,fy,21,0,MELEE_PI2);ctx.fill();
      ctx.fillStyle='#ffd8e2';for(let i=-1;i<=1;i++){ctx.beginPath();
        ctx.arc(fx+Math.cos(p.meleeAng)*12-Math.sin(p.meleeAng)*i*11,
          fy+Math.sin(p.meleeAng)*12+Math.cos(p.meleeAng)*i*11,6.5,0,MELEE_PI2);ctx.fill()}
    }},
  chain:{label:'鏈球',dur:.58,arc:Math.PI,fullCircle:true,held:false,syncRate:true,
    pose(){return null},
    drawFx(ctx,p,k,arcR,angOff){ /* 鏈球：鏈條＋尖刺球等速繞身一整圈，全圓判定。動畫時間＝攻擊間隔、
       起始相位接上一圈結束角度（主程式 meleeStartAng），按住連揮一圈接一圈不停頓、不跳角度。
       雙持第二顆只加半圈 angOff、共用同一相位 k 正對繞身，不另起一圈、不重置動畫時間
       （舊版第二下重置 meleeT 又疊延遲相位，兩顆每圈跳角度，看起來卡又怪）。
       原作無同款流星錘，最接近的是斧類迴旋斬連續旋轉多周、神聖連枷蓄力震波 */
      const ba=(p.meleeStartAng!=null?p.meleeStartAng:p.meleeAng-Math.PI)+k*MELEE_PI2+(angOff||0),
        bx=p.x+Math.cos(ba)*arcR,by=p.y+Math.sin(ba)*arcR*.92;
      /* 輕量拖尾：短弧淡線，不畫滿圈亮環（雙顆時不糊成一圈）；不用每幀建 radial gradient 光暈 */
      ctx.globalAlpha=.30;ctx.strokeStyle='#c9a8ff';ctx.lineWidth=7;ctx.lineCap='round';
      ctx.beginPath();ctx.ellipse(p.x,p.y,arcR,arcR*.92,0,ba-.85,ba);ctx.stroke();
      ctx.globalAlpha=.85;ctx.strokeStyle='#9aa3c0';ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(p.x,p.y+6);ctx.lineTo(bx,by);ctx.stroke();
      ctx.fillStyle='#c7cede';
      for(let i=1;i<=4;i++){const t=i/5;
        ctx.beginPath();ctx.arc(p.x+(bx-p.x)*t,p.y+6+(by-p.y-6)*t,2.6,0,MELEE_PI2);ctx.fill()}
      ctx.globalAlpha=.20;ctx.fillStyle='#a078ff';
      ctx.beginPath();ctx.arc(bx,by,34,0,MELEE_PI2);ctx.fill();
      ctx.globalAlpha=.22;ctx.beginPath();ctx.arc(bx,by,26,0,MELEE_PI2);ctx.fill();
      ctx.globalAlpha=1;ctx.fillStyle='#6a4a9a';
      ctx.beginPath();ctx.arc(bx,by,21,0,MELEE_PI2);ctx.fill();
      ctx.fillStyle='#8a6ac0';ctx.beginPath();
      for(let i=0;i<6;i++){const a=i*MELEE_PI2/6+k*9;
        ctx.moveTo(bx+Math.cos(a)*16,by+Math.sin(a)*16);
        ctx.lineTo(bx+Math.cos(a+.34)*28,by+Math.sin(a+.34)*28);
        ctx.lineTo(bx+Math.cos(a+.68)*16,by+Math.sin(a+.68)*16);ctx.closePath()}
      ctx.fill();
      ctx.fillStyle='#e6dcff';ctx.beginPath();ctx.arc(bx-6,by-7,6,0,MELEE_PI2);ctx.fill();
    }},
  thrown:{label:'投擲',dur:0,arc:0,held:false,pose(){return null},drawFx(){}}
};
function meleeTypeIdOf(id){
  const w=id&&typeof WEAPONS!=='undefined'?WEAPONS[id]:null;
  if(w&&w.meleeType&&MELEE_TYPES[w.meleeType])return w.meleeType;
  if(w&&w.tags&&w.tags.includes('thrown'))return 'thrown';
  return 'blade'; /* 提燈貼身揮擊等無武器 id 的基本揮砍歸刀劍類刀光 */
}
function meleeTypeOf(id){return MELEE_TYPES[meleeTypeIdOf(id)]}
function meleePoseOf(id,k,baseAng){const t=meleeTypeOf(id);return t.pose?t.pose(k,baseAng):null}
function drawMeleeFx(ctx,p){
  if(!(p.meleeT>0))return;
  const dur=p.meleeDur||.22;
  const k=Math.max(0,Math.min(1,1-p.meleeT/dur));
  const arcR=(p.meleeReach||108)*.78;
  ctx.save();meleeTypeOf(p.meleeWid).drawFx(ctx,p,k,arcR);ctx.restore();
  if(p.dualT>0&&p.meleeWid){ /* 雙持第二把特效：同角度、相位落後微小時間差跟上（照原作兩手各一把）；
       鏈球例外：第二顆共用同一相位、正對半圈繞身（延遲相位會讓兩顆不對稱又跳角度） */
    if(meleeTypeIdOf(p.meleeWid)==='chain'){
      ctx.save();meleeTypeOf(p.meleeWid).drawFx(ctx,p,k,arcR,Math.PI);ctx.restore();
    }else{
      const k2=Math.max(0,Math.min(1,k-.1/dur));
      const p2=Object.assign({},p,{meleeStartAng:(p.meleeStartAng||0)+Math.PI,
        meleeColor:'#ffe9a8'});
      ctx.save();ctx.globalAlpha=.85;meleeTypeOf(p.meleeWid).drawFx(ctx,p2,k2,arcR);ctx.restore();
    }
  }
}
/* 特殊效果獨立：蒼穹裂空劍劍氣（月牙光波投射物），不屬於刀劍基本揮砍 */
function spawnSwordWave(player,bullets,ang,w){
  /* 起點必須落在瞄準線上（舊版 y+8 讓劍氣軌跡偏離敵人中心）；
     速度760×壽命.55=固定飛行418，判定在主程式用整段路徑算，幀率不同結果相同 */
  bullets.push({x:player.x+Math.cos(ang)*40,y:player.y+Math.sin(ang)*40,
    vx:Math.cos(ang)*760,vy:Math.sin(ang)*760,
    r:14*(player.bulletSizeMul||1),sizeMul:player.bulletSizeMul||1,
    dmg:Math.round(w.dmg*.7),pierce:99,bounce:0,t:.55,life:.55,age:0,boom:0,slow:0,
    ret:false,returned:false,rangeLife:.55,color:w.color,wid:w.id,craftMul:(typeof craftMulAt==='function'&&player.weapons[player.wi]===w.id)?craftMulAt(player.wi):1,elem:w.elem||null,hitSet:new Set()});
}
