/* 霧燈地牢模組：無盡「守護神殿」佈局/波次/價格純資料
   流程骨架照元氣騎士守護神殿（古代傳送門塔防）：十字大地圖、左端魔法石、
   石右三台座三選一、上/下/右三臂各兩傳送門、樓上工匠+神秘商人、
   樓下召喚師+導師+建築商人、準備倒數、建築部署、魔法石衝撞結算。
   名稱美術原創（星核石/霧燈神殿）。主程式 index.html 只整合狀態機與繪圖，
   本模組不碰主線/每日/連戰流程。 */
const SHRINE={
  RW:3200,RH:2240,cell:64,groundWeaponTtl:12, /* 照原作：地上武器超過12秒消失 */
  stone:{x:360,y:1120,r:58,name:'星核石',maxHp:120},
  spawn:{x:1120,y:1120},
  junction:{x:1600,y:1120},
  pedestals:[{x:600,y:1120},{x:790,y:1120},{x:980,y:1120}],
  /* 三臂各兩門：北/南/東。active 依波次輪替，小地圖紫=出怪、藍=閒置 */
  gates:[
    {id:'n1',arm:'n',x:1420,y:270},{id:'n2',arm:'n',x:1780,y:270},
    {id:'s1',arm:'s',x:1420,y:1970},{id:'s2',arm:'s',x:1780,y:1970},
    {id:'e1',arm:'e',x:2920,y:930},{id:'e2',arm:'e',x:2920,y:1310},
  ],
  /* 可走區域（十字臂＋上下 NPC 區）；其餘象限為牆 */
  walk:[
    {x:46,y:860,w:3108,h:520},          /* 橫臂：星核石→交會→東門 */
    {x:1340,y:46,w:520,h:2148},         /* 直臂：北門→交會→南門 */
    {x:180,y:180,w:1060,h:560},         /* 樓上：工匠＋神秘商人 */
    {x:1240,y:540,w:100,h:160},         /* 樓上門廊 */
    {x:180,y:1500,w:1060,h:560},        /* 樓下：召喚師＋導師＋建築商人 */
    {x:1240,y:1540,w:100,h:160},        /* 樓下門廊 */
  ],
  doors:[{x:1240,y:540,w:100,h:160,side:'north'},{x:1240,y:1540,w:100,h:160,side:'south'}],
  npcs:{
    craftsman:{x:430,y:430,icon:'🔨',name:'工匠',desc:'強化手持武器傷害 +10%'},
    merchant:{x:930,y:350,icon:'🧙',name:'神秘商人',desc:'每波刷新藥水與武器'},
    summoner:{x:360,y:1760,icon:'🔮',name:'召喚師老奶奶',desc:'花金幣隨機召喚好東西'},
    mentor:{x:680,y:1760,icon:'📜',name:'導師',desc:'金幣提升能量/護盾/生命'},
    builder:{x:1000,y:1760,icon:'🏗️',name:'建築商人',desc:'賣防禦建築與全場升級'},
  },
  merchantStalls:[{x:760,y:620},{x:930,y:620},{x:1100,y:620}],
  /* 建築攤：第一攤隨機輔助建築、後兩攤固定炮台與掩體（照原作） */
  buildStalls:[{x:760,y:1960,slot:'aux'},{x:940,y:1960,slot:'turret'},{x:1120,y:1960,slot:'cover'}],
  builderServices:[
    {id:'upgradeAll',x:760,y:1585,icon:'⬆️',name:'升級全場建築'},
    {id:'healAll',x:940,y:1585,icon:'🩹',name:'修復全場建築'},
    {id:'baseHp',x:1120,y:1585,icon:'❤️',name:'提升建築生命'},
  ],
  buildings:{
    cover:{icon:'🧱',name:'掩體',desc:'波次升起擋怪擋敵彈，我方子彈可穿過',baseHp:120,hpPerLv:16},
    turret:{icon:'🗼',name:'星燈炮台',desc:'三連發自動攻擊；準備時可裝入手持遠程武器',baseHp:60,hpPerLv:8},
    emp:{icon:'📡',name:'脈衝裝置',desc:'每 4.5 秒消除周圍敵彈',baseHp:60,hpPerLv:8},
    booster:{icon:'🔷',name:'增幅器',desc:'我方投射物穿過變大、近戰變寬',baseHp:60,hpPerLv:8},
    energy:{icon:'🔋',name:'星能裝置',desc:'週期提供能量球',baseHp:60,hpPerLv:8},
  },
};
function shrineWalls(){
  /* 象限牆矩形：避開 NPC 區與門廊，其餘全封 */
  return [
    {x:46,y:46,w:1294,h:134},{x:46,y:180,w:134,h:680},
    {x:1240,y:180,w:100,h:360},{x:1240,y:700,w:100,h:160},
    {x:180,y:740,w:1060,h:120},
    {x:1860,y:46,w:1294,h:814},
    {x:46,y:1380,w:134,h:814},{x:180,y:1380,w:1060,h:120},
    {x:1240,y:1380,w:100,h:160},{x:1240,y:1700,w:100,h:360},
    {x:180,y:2060,w:1160,h:134},
    {x:1860,y:1380,w:1294,h:814},
  ].map(r=>Object.assign({type:'shrineWall',dead:false},r));
}
function shrineWavePlan(wave){
  const cyc=((wave-1)%15)+1;
  let type='normal',prep=15;
  if(cyc===15){type='boss';prep=35}
  else if(cyc===5||cyc===10){type='elite';prep=35}
  else if(cyc===3||cyc===8||cyc===13){type='swarm';prep=35}
  const tier=Math.floor((wave-1)/15); /* 每 15 波敵血 +100% 疊加 */
  const stageTier=Math.floor(((wave-1)%45)/15)+1; /* 45 波內一/二/三級場景循環 */
  const arms=['n','s','e'];
  const armCount=wave<4?1:(wave<9?2:3);
  const startArm=(wave-1)%3;
  const activeArms=[];for(let i=0;i<armCount;i++)activeArms.push(arms[(startArm+i)%3]);
  const count=type==='boss'?Math.min(14,2+Math.floor(Math.max(0,wave-15)/30)) /* 照原作前期2隻、後期3-4隻同時進攻，極後期至14隻 */
    :type==='elite'?Math.min(6+Math.floor(wave/2),14)
    :type==='swarm'?Math.min(18+wave,34)
    :Math.min(8+wave,24);
  return{wave,cyc,type,prep,tier,stageTier,activeArms,count,
    hpMul:(1+tier)*(1+(cyc-1)*.01),
    dmgBonus:Math.floor((wave-1)/45),
    label:type==='boss'?'Boss 波':type==='elite'?'全精英波':type==='swarm'?'大量小怪波':'小怪波'};
}
function shrineBuildPrice(kind,cleared){
  if(kind==='cover'||kind==='turret')return Math.max(8,Math.round(12+.72*(cleared+1)));
  return Math.max(12,Math.round(18+1.08*(cleared+1)));
}
function shrineSummonPrice(cleared){return Math.max(3,Math.round(Math.log2(cleared+3)+1))}
function shrineCraftPrice(count,rarity){return Math.round((18+count*14)*(1+(rarity||0)*.45))}
function shrineMentorPrice(step){return 20+step*18}
function shrineBuilderServicePrice(id,buildingCount,level){
  if(id==='upgradeAll')return Math.round(30+buildingCount*12+level*22);
  if(id==='healAll')return Math.round(18+buildingCount*6);
  return Math.round(36+level*26);
}
function shrineInWalk(x,y,pad){
  pad=pad||0;
  return SHRINE.walk.some(r=>x>=r.x+pad&&x<=r.x+r.w-pad&&y>=r.y+pad&&y<=r.y+r.h-pad);
}
function shrineInAnnex(x,y){
  return (x<1340&&((y>180&&y<740)||(y>1500&&y<2060)));
}
