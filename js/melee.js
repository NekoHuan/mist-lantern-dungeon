/* 霧燈地牢模組：近戰類型（2027-01-02 使用者定案，模組化區分）
   刀劍類統一揮砍＋刀光；劍氣是蒼穹裂空劍的特殊效果、獨立生成，不混進刀劍基本揮砍。
   錘鈍器類統一舉起再砸向地面/敵人、落點衝擊；拳套直線彈出；鏈球繞身全圓；投擲類實體飛出回收。
   新增近戰武器只在 js/weapons.js 標 meleeType（特殊效果另標 meleeSpecial），主流程不散寫武器 id 判斷。 */
const MELEE_PI2=Math.PI*2;
const MELEE_TYPES={
  blade:{label:'刀劍',dur:.22,arc:1.25,held:true,
    pose(k,baseAng){const ease=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
      return {ang:baseAng-1.32+ease*2.28,orbitR:30+Math.sin(k*Math.PI)*17,scale:1.32}},
    drawFx(ctx,p,k,arcR){ /* 刀劍統一：弧形刀光跟著揮砍方向掃 */
      ctx.globalAlpha=.88*(1-k*.45);ctx.lineCap='round';
      ctx.strokeStyle=p.meleeColor||'#ffd97a';ctx.lineWidth=14;
      ctx.beginPath();ctx.arc(p.x,p.y,arcR,p.meleeAng-1.12+k*1.55,p.meleeAng-.08+k*1.55);ctx.stroke();
      ctx.strokeStyle='#fff3c4';ctx.lineWidth=5;
      ctx.beginPath();ctx.arc(p.x,p.y,arcR,p.meleeAng-1.02+k*1.55,p.meleeAng-.18+k*1.55);ctx.stroke();
    }},
  smash:{label:'錘鈍器',dur:.24,arc:1.25,held:true,
    pose(k,baseAng){ /* 錘鈍器統一：先舉到後上方短暫蓄勢，再加速向前砸下 */
      const ease=k<.38?.16*(k/.38):.16+.84*Math.pow((k-.38)/.62,1.05);
      return {ang:baseAng-1.5+ease*1.82,
        orbitR:28+Math.sin(Math.min(1,k*1.05)*Math.PI)*18+ease*16,
        scale:1.3+Math.sin(Math.min(1,k*1.08)*Math.PI)*.26}},
    drawFx(ctx,p,k,arcR){ /* 錘鈍器統一：武器砸下後才在落點爆衝擊圈＋放射線，砸地面/敵人都有落點感 */
      const hx=p.x+Math.cos(p.meleeAng)*arcR,hy=p.y+Math.sin(p.meleeAng)*arcR;
      const hitK=Math.max(0,Math.min(1,(k-.58)/.42));
      if(hitK<=0)return;
      ctx.globalAlpha=.95*(1-hitK*.45);ctx.strokeStyle=p.meleeColor||'#ffd23c';ctx.lineWidth=11;
      ctx.beginPath();ctx.ellipse(hx,hy,24+hitK*78,14+hitK*46,0,0,MELEE_PI2);ctx.stroke();
      ctx.strokeStyle='rgba(255,243,196,.95)';ctx.lineWidth=5;
      ctx.beginPath();ctx.ellipse(hx,hy,13+hitK*50,8+hitK*30,0,0,MELEE_PI2);ctx.stroke();
      ctx.strokeStyle=p.meleeColor||'#ffd23c';ctx.lineWidth=5;ctx.lineCap='round';
      for(let i=0;i<8;i++){const a=i*MELEE_PI2/8+.35;
        ctx.beginPath();ctx.moveTo(hx+Math.cos(a)*(18+hitK*28),hy+Math.sin(a)*(11+hitK*17));
        ctx.lineTo(hx+Math.cos(a)*(42+hitK*62),hy+Math.sin(a)*(25+hitK*38));ctx.stroke()}
      softGlow(ctx,hx,hy,64,'255,210,60',.5*(1-hitK*.6));
    }},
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
  chain:{label:'鏈球',dur:.42,arc:Math.PI,fullCircle:true,held:false,
    pose(){return null},
    drawFx(ctx,p,k,arcR){ /* 鏈球：鏈條＋尖刺球繞身甩一圈＋殘影軌跡，全圓判定 */
      const ba=p.meleeAng-Math.PI+k*MELEE_PI2*1.12,bx=p.x+Math.cos(ba)*arcR,by=p.y+Math.sin(ba)*arcR;
      ctx.globalAlpha=.5;ctx.strokeStyle='#c9a8ff';ctx.lineWidth=10;ctx.lineCap='round';
      ctx.beginPath();ctx.arc(p.x,p.y,arcR,ba-1.5,ba);ctx.stroke();
      ctx.globalAlpha=1;ctx.strokeStyle='#9aa3c0';ctx.lineWidth=4;ctx.setLineDash([7,6]);
      ctx.beginPath();ctx.moveTo(p.x,p.y+6);ctx.lineTo(bx,by);ctx.stroke();ctx.setLineDash([]);
      softGlow(ctx,bx,by,42,'160,120,255',.5);
      ctx.fillStyle='#6a4a9a';ctx.beginPath();ctx.arc(bx,by,21,0,MELEE_PI2);ctx.fill();
      ctx.fillStyle='#8a6ac0';
      for(let i=0;i<8;i++){const a=i*MELEE_PI2/8+k*9;
        ctx.beginPath();ctx.moveTo(bx+Math.cos(a)*17,by+Math.sin(a)*17);
        ctx.lineTo(bx+Math.cos(a+.3)*29,by+Math.sin(a+.3)*29);
        ctx.lineTo(bx+Math.cos(a+.6)*17,by+Math.sin(a+.6)*17);ctx.closePath();ctx.fill()}
      ctx.fillStyle='#e6dcff';ctx.beginPath();ctx.arc(bx-6,by-7,6,0,MELEE_PI2);ctx.fill();
      ctx.fillStyle='#fff';ctx.font='900 17px sans-serif';ctx.textAlign='center';ctx.fillText('★',bx,by+6);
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
  const k=Math.max(0,Math.min(1,1-p.meleeT/(p.meleeDur||.22)));
  const arcR=(p.meleeReach||108)*.78;
  ctx.save();meleeTypeOf(p.meleeWid).drawFx(ctx,p,k,arcR);ctx.restore();
}
/* 特殊效果獨立：蒼穹裂空劍劍氣（月牙光波投射物），不屬於刀劍基本揮砍 */
function spawnSwordWave(player,bullets,ang,w){
  bullets.push({x:player.x+Math.cos(ang)*40,y:player.y+8+Math.sin(ang)*40,
    vx:Math.cos(ang)*760,vy:Math.sin(ang)*760,
    r:14*(player.bulletSizeMul||1),sizeMul:player.bulletSizeMul||1,
    dmg:Math.round(w.dmg*.7),pierce:99,bounce:0,t:.55,life:.55,age:0,boom:0,slow:0,
    ret:false,returned:false,rangeLife:.55,color:w.color,wid:w.id,elem:w.elem||null,hitSet:new Set()});
}
