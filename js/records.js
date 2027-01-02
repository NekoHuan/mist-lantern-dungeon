/* 霧燈地牢模組：累計成就紀錄（分類骨架照元氣騎士成就：擊殺/通關/特殊通關/
   懸賞每日/技能/金幣/收集/難度挑戰/模式，名稱原創；隱藏成就未達成只顯示 ???，
   達成才揭曉名稱與條件，照原作秘密成就）。
   資料存本機 localStorage，跨局累計；主程式只呼叫 record* 入口。 */
const RECORDS_KEY='mistLanternRecordsV1';
const S=(r,k)=>(r.stats&&r.stats[k])||0;
const F=(r,k)=>(r.flags&&r.flags[k])?1:0;
const B=(r,k)=>(r.best&&r.best[k])||0;
const T=(r,k)=>(r.typeKills&&r.typeKills[k])||0;
const RECORD_MILESTONES=[
  /* 擊殺 */
  {id:'kills100',cat:'擊殺',icon:'🏮',name:'初亮燈火',desc:'累計擊殺 100 隻',goal:100,get:r=>r.kills},
  {id:'kills1000',cat:'擊殺',icon:'🔥',name:'霧中常客',desc:'累計擊殺 1,000 隻',goal:1000,get:r=>r.kills},
  {id:'kills10000',cat:'擊殺',icon:'👑',name:'地牢傳說',desc:'累計擊殺 10,000 隻',goal:10000,get:r=>r.kills},
  {id:'elite50',cat:'擊殺',icon:'⭐',name:'精英獵手',desc:'累計擊敗 50 隻精英怪',goal:50,get:r=>S(r,'eliteKills')},
  {id:'elite250',cat:'擊殺',icon:'🌟',name:'精英剋星',desc:'累計擊敗 250 隻精英怪',goal:250,get:r=>S(r,'eliteKills')},
  {id:'boss10',cat:'擊殺',icon:'⛑️',name:'Boss 初獵',desc:'累計擊敗 10 隻 Boss',goal:10,get:r=>S(r,'bossKills')},
  {id:'boss50',cat:'擊殺',icon:'🏆',name:'Boss 終結者',desc:'累計擊敗 50 隻 Boss',goal:50,get:r=>S(r,'bossKills')},
  {id:'critKills100',cat:'擊殺',icon:'💥',name:'致命一擊',desc:'暴擊擊殺 100 隻敵人',goal:100,get:r=>S(r,'critKills')},
  {id:'meleeKills300',cat:'擊殺',icon:'🗡️',name:'近身舞者',desc:'近戰武器擊殺 300 隻',goal:300,get:r=>T(r,'melee')},
  {id:'scatterKills300',cat:'擊殺',icon:'🎆',name:'散射煙火',desc:'散射武器擊殺 300 隻',goal:300,get:r=>T(r,'scatter')},
  {id:'magicKills300',cat:'擊殺',icon:'🔮',name:'霧中法師',desc:'法杖類武器擊殺 300 隻',goal:300,get:r=>T(r,'magic')},
  {id:'gunKills1000',cat:'擊殺',icon:'🔫',name:'槍火不熄',desc:'槍械武器擊殺 1,000 隻',goal:1000,get:r=>T(r,'gun')},
  /* 通關 */
  {id:'clear1',cat:'通關',icon:'⭐',name:'奪回星核',desc:'主線通關 1 次',goal:1,get:r=>r.clears},
  {id:'clear5',cat:'通關',icon:'🌟',name:'熟門熟路',desc:'主線通關 5 次',goal:5,get:r=>r.clears},
  {id:'clear10',cat:'通關',icon:'💫',name:'提燈大師',desc:'主線通關 10 次',goal:10,get:r=>r.clears},
  {id:'clear20',cat:'通關',icon:'🏮',name:'霧燈守護者',desc:'主線通關 20 次',goal:20,get:r=>r.clears},
  {id:'allChars',cat:'通關',icon:'🎭',name:'六燈齊亮',desc:'六位角色各通關 1 次',goal:6,
   get:r=>Object.keys(CHARACTERS).filter(c=>(r.charClears[c]||0)>0).length},
  {id:'runs25',cat:'通關',icon:'🚪',name:'常進地牢',desc:'開始 25 局冒險',goal:25,get:r=>S(r,'runs')},
  /* 特殊通關（含隱藏） */
  {id:'speed20',cat:'特殊通關',icon:'⏱️',name:'疾風提燈',desc:'20 分鐘內主線通關',goal:1,get:r=>F(r,'speed20')},
  {id:'speed15',cat:'特殊通關',icon:'💨',name:'霧中疾行',desc:'15 分鐘內主線通關',goal:1,get:r=>F(r,'speed15')},
  {id:'noHitClear',cat:'特殊通關',icon:'🪽',name:'毫髮無傷',desc:'主線通關且全程未受擊',goal:1,get:r=>F(r,'noHitClear')},
  {id:'statueClear',cat:'特殊通關',icon:'🗿',name:'神像庇佑',desc:'拜過雕像並主線通關',goal:1,get:r=>F(r,'statueClear')},
  {id:'fullHpClear',cat:'特殊通關',icon:'❤️',name:'滿血歸來',desc:'滿生命主線通關',goal:1,get:r=>F(r,'fullHpClear')},
  {id:'hardNoHitClear',cat:'特殊通關',hidden:true,icon:'👑',name:'挑戰無傷',desc:'挑戰難度通關且全程未受擊',goal:1,get:r=>F(r,'hardNoHitClear')},
  {id:'lowHpClear',cat:'特殊通關',hidden:true,icon:'🕯️',name:'燈火將熄',desc:'剩 1 顆心主線通關',goal:1,get:r=>F(r,'lowHpClear')},
  {id:'noShopClear',cat:'特殊通關',hidden:true,icon:'🧾',name:'分文不花',desc:'不買商店商品主線通關',goal:1,get:r=>F(r,'noShopClear')},
  {id:'noSkillClear',cat:'特殊通關',hidden:true,icon:'🤫',name:'沉默提燈',desc:'不用技能主線通關',goal:1,get:r=>F(r,'noSkillClear')},
  {id:'pistolOnlyClear',cat:'特殊通關',hidden:true,icon:'🔫',name:'一槍到底',desc:'只用星火手銃擊殺並通關',goal:1,get:r=>F(r,'pistolOnlyClear')},
  {id:'meleeOnlyClear',cat:'特殊通關',hidden:true,icon:'⚔️',name:'近身傳說',desc:'只用近戰擊殺並通關',goal:1,get:r=>F(r,'meleeOnlyClear')},
  {id:'bossNoHit',cat:'特殊通關',hidden:true,icon:'🎯',name:'完美獵 Boss',desc:'擊敗 Boss 且該場未受擊',goal:1,get:r=>F(r,'bossNoHit')},
  {id:'deaths10',cat:'特殊通關',hidden:true,icon:'🌫️',name:'屢敗屢戰',desc:'累計倒下 10 次',goal:10,get:r=>S(r,'deaths')},
  /* 難度挑戰 */
  {id:'hardClear',cat:'難度挑戰',icon:'🔥',name:'挑戰征服者',desc:'挑戰難度通關 1 次',goal:1,get:r=>r.hardClears},
  {id:'hardClear5',cat:'難度挑戰',icon:'🌋',name:'霧中烈焰',desc:'挑戰難度通關 5 次',goal:5,get:r=>r.hardClears},
  {id:'hardCharsAll',cat:'難度挑戰',icon:'🏆',name:'六燈金框',desc:'六位角色各挑戰通關 1 次',goal:6,
   get:r=>Object.keys(CHARACTERS).filter(c=>(r.charHardClears[c]||0)>0).length},
  {id:'hardKills1000',cat:'難度挑戰',icon:'⚔️',name:'挑戰獵手',desc:'挑戰難度累計擊殺 1,000 隻',goal:1000,get:r=>r.hardKills},
  {id:'hardBoss10',cat:'難度挑戰',icon:'👹',name:'烈焰獵手',desc:'挑戰難度擊敗 10 隻 Boss',goal:10,get:r=>S(r,'hardBossKills')},
  {id:'hardSpeed23',cat:'難度挑戰',icon:'⏰',name:'挑戰疾行',desc:'23 分鐘內挑戰通關',goal:1,get:r=>F(r,'hardSpeed23')},
  /* 懸賞每日／模式 */
  {id:'dailyClear',cat:'懸賞每日',icon:'📅',name:'懸賞獵人',desc:'每日挑戰通關 1 次',goal:1,get:r=>r.dailyClears},
  {id:'daily7',cat:'懸賞每日',icon:'🗓️',name:'懸賞常客',desc:'每日挑戰通關 7 次',goal:7,get:r=>r.dailyClears},
  {id:'dailyHardClear',cat:'懸賞每日',icon:'🌙',name:'夜霧懸賞',desc:'挑戰難度每日通關',goal:1,get:r=>F(r,'dailyHardClear')},
  {id:'rushClear',cat:'模式',icon:'👑',name:'連戰王者',desc:'Boss 連戰通關 1 次',goal:1,get:r=>r.rushClears},
  {id:'rush5',cat:'模式',icon:'♾️',name:'連戰老手',desc:'Boss 連戰通關 5 次',goal:5,get:r=>r.rushClears},
  {id:'rushHardClear',cat:'模式',icon:'🔥',name:'烈焰連戰',desc:'挑戰難度 Boss 連戰通關',goal:1,get:r=>F(r,'rushHardClear')},
  {id:'rushS',cat:'模式',icon:'🏅',name:'連戰 S 評級',desc:'Boss 連戰拿到 S 評級',goal:1,get:r=>F(r,'rushS')},
  {id:'endless10',cat:'模式',icon:'🌊',name:'霧潮初試',desc:'無盡模式撐到第 10 波',goal:10,get:r=>B(r,'endlessWave')},
  {id:'endless20',cat:'模式',icon:'🌀',name:'霧潮深處',desc:'無盡模式撐到第 20 波',goal:20,get:r=>B(r,'endlessWave')},
  {id:'endless30',cat:'模式',hidden:true,icon:'🌌',name:'霧海無邊',desc:'無盡模式撐到第 30 波',goal:30,get:r=>B(r,'endlessWave')},
  /* 技能 */
  {id:'skill100',cat:'技能',icon:'⚡',name:'技能熟手',desc:'累計施放技能 100 次',goal:100,get:r=>S(r,'skillUses')},
  {id:'skill500',cat:'技能',icon:'🌩️',name:'技能大師',desc:'累計施放技能 500 次',goal:500,get:r=>S(r,'skillUses')},
  {id:'skill1000',cat:'技能',icon:'☄️',name:'技能傳說',desc:'累計施放技能 1,000 次',goal:1000,get:r=>S(r,'skillUses')},
  {id:'statueTrigger50',cat:'技能',icon:'🗿',name:'神像共鳴',desc:'雕像效果觸發 50 次',goal:50,get:r=>S(r,'statueTriggers')},
  {id:'statueTrigger200',cat:'技能',icon:'🏛️',name:'神像代言人',desc:'雕像效果觸發 200 次',goal:200,get:r=>S(r,'statueTriggers')},
  {id:'talents50',cat:'技能',icon:'🎴',name:'天賦收藏家',desc:'累計選擇 50 次天賦',goal:50,get:r=>S(r,'talentsPicked')},
  {id:'talentsAll',cat:'技能',icon:'📚',name:'天賦全圖鑑',desc:'選過全部 29 種天賦',goal:29,get:r=>Object.keys(r.talentsSeen||{}).length},
  {id:'skillUpsAll',cat:'技能',icon:'⚡',name:'六技全升',desc:'六位角色技能全部升級',goal:6,get:r=>typeof skillUpCount==='function'?skillUpCount():0},
  /* 金幣 */
  {id:'coinsEarned5000',cat:'金幣',icon:'🪙',name:'金幣獵人',desc:'累計撿到 5,000 金幣',goal:5000,get:r=>S(r,'coinsEarned')},
  {id:'coinsHeld300',cat:'金幣',icon:'💰',name:'小富翁',desc:'單局持有 300 金幣',goal:300,get:r=>B(r,'coinsHeld')},
  {id:'coinsHeld500',cat:'金幣',hidden:true,icon:'🏦',name:'霧燈首富',desc:'單局持有 500 金幣',goal:500,get:r=>B(r,'coinsHeld')},
  {id:'shopBuys10',cat:'金幣',icon:'🛒',name:'商店常客',desc:'商店購買 10 次',goal:10,get:r=>S(r,'shopBuys')},
  {id:'shopBuys30',cat:'金幣',icon:'🏪',name:'購物達人',desc:'商店購買 30 次',goal:30,get:r=>S(r,'shopBuys')},
  {id:'shopSpent2000',cat:'金幣',icon:'🧾',name:'出手闊綽',desc:'商店累計花費 2,000 金幣',goal:2000,get:r=>S(r,'shopSpent')},
  {id:'gacha10',cat:'金幣',icon:'🎰',name:'扭蛋愛好者',desc:'扭蛋 10 次',goal:10,get:r=>S(r,'gachaRolls')},
  {id:'gacha30',cat:'金幣',icon:'🔮',name:'扭蛋大師',desc:'扭蛋 30 次',goal:30,get:r=>S(r,'gachaRolls')},
  {id:'safeMax',cat:'金幣',icon:'🔐',name:'保險箱滿級',desc:'保險箱升到滿級',goal:5,get:r=>typeof safeInfo==='function'?safeInfo().lv:0},
  /* 收集 */
  {id:'weapons10',cat:'收集',icon:'⚔️',name:'武器收藏家',desc:'撿過 15 種武器',goal:15,get:r=>Object.keys(r.weaponsSeen).length},
  {id:'weapons25',cat:'收集',icon:'🎒',name:'武器行家',desc:'撿過 25 種武器',goal:25,get:r=>Object.keys(r.weaponsSeen).length},
  {id:'weaponsAll',cat:'收集',icon:'🗡️',name:'霧燈武器庫',desc:'撿齊全部 39 種武器',goal:39,get:r=>Object.keys(r.weaponsSeen).length},
  {id:'rarityPurple',cat:'收集',icon:'🟣',name:'紫光乍現',desc:'撿到紫色武器',goal:1,get:r=>r.bestRarity>=3?1:0},
  {id:'rarityOrange',cat:'收集',icon:'🟠',name:'橙武入手',desc:'撿到橙色武器',goal:1,get:r=>r.bestRarity>=4?1:0},
  {id:'rarityRed',cat:'收集',icon:'🔴',name:'紅武降臨',desc:'撿到紅色武器',goal:1,get:r=>r.bestRarity>=5?1:0},
  {id:'rarityAll',cat:'收集',icon:'🌈',name:'六色齊全',desc:'撿過六種稀有度武器',goal:6,get:r=>Object.keys(r.raritiesSeen).length},
  {id:'statue1',cat:'收集',icon:'🗿',name:'初拜雕像',desc:'拜過 1 座雕像',goal:1,get:r=>Object.keys(r.statuesSeen).length},
  {id:'statue5',cat:'收集',icon:'🙏',name:'虔誠提燈人',desc:'拜過 5 種雕像',goal:5,get:r=>Object.keys(r.statuesSeen).length},
  {id:'statueAll',cat:'收集',icon:'🏛️',name:'十像巡禮',desc:'拜齊全部 10 座雕像',goal:10,get:r=>Object.keys(r.statuesSeen).length},
  {id:'chars3',cat:'收集',icon:'🔓',name:'夥伴加入',desc:'解鎖 3 位角色',goal:3,get:r=>typeof unlockedCharCount==='function'?unlockedCharCount():1},
  {id:'charsAll',cat:'收集',icon:'🏮',name:'六燈全亮',desc:'解鎖全部 6 位角色',goal:6,get:r=>typeof unlockedCharCount==='function'?unlockedCharCount():1},
  {id:'chests25',cat:'收集',icon:'📦',name:'開箱高手',desc:'開啟 25 個寶箱',goal:25,get:r=>S(r,'chestsOpened')},
  {id:'crates100',cat:'收集',icon:'🪵',name:'拆箱專家',desc:'打破 100 個木箱',goal:100,get:r=>S(r,'cratesBroken')},
  {id:'hearts50',cat:'收集',icon:'💗',name:'愛心收集者',desc:'撿到 50 顆愛心',goal:50,get:r=>S(r,'heartsPicked')},
  {id:'crystals500',cat:'收集',icon:'🔷',name:'星能滿溢',desc:'撿到 500 顆藍晶',goal:500,get:r=>S(r,'crystalsPicked')},
  {id:'npc20',cat:'收集',icon:'🧑‍🤝‍🧑',name:'提燈之友',desc:'接受提燈人補給 20 次',goal:20,get:r=>S(r,'npcHelps')},
];
let _records=null;
function loadRecords(){
  if(_records)return _records;
  let r=null;
  try{r=JSON.parse(localStorage.getItem(RECORDS_KEY)||'null')}catch(e){}
  _records={kills:0,clears:0,charClears:{},charHardClears:{},hardKills:0,weaponsSeen:{},raritiesSeen:{},bestRarity:-1,statuesSeen:{},talentsSeen:{},hardClears:0,dailyClears:0,rushClears:0,
    stats:{},flags:{},best:{},typeKills:{}};
  if(r&&typeof r==='object'){
    _records.kills=Math.max(0,Math.floor(r.kills)||0);
    _records.clears=Math.max(0,Math.floor(r.clears)||0);
    if(r.charClears&&typeof r.charClears==='object')
      for(const c of Object.keys(CHARACTERS))
        _records.charClears[c]=Math.max(0,Math.floor(r.charClears[c])||0);
    if(r.charHardClears&&typeof r.charHardClears==='object')
      for(const c of Object.keys(CHARACTERS))
        _records.charHardClears[c]=Math.min(_records.charClears[c]||0,Math.max(0,Math.floor(r.charHardClears[c])||0));
    _records.hardKills=Math.max(0,Math.floor(r.hardKills)||0);
    for(const k of ['weaponsSeen','raritiesSeen','statuesSeen','talentsSeen'])
      if(r[k]&&typeof r[k]==='object')for(const id of Object.keys(r[k]))if(r[k][id])_records[k][id]=true;
    _records.bestRarity=Math.min(5,Math.max(-1,Math.floor(r.bestRarity)||0));
    if(!Object.keys(_records.raritiesSeen).length&&_records.bestRarity>=0)
      for(let i=0;i<=_records.bestRarity;i++)_records.raritiesSeen[i]=true;
    _records.hardClears=Math.max(0,Math.floor(r.hardClears)||0);
    _records.dailyClears=Math.max(0,Math.floor(r.dailyClears)||0);
    _records.rushClears=Math.max(0,Math.floor(r.rushClears)||0);
    /* 新統計欄位遷移：舊紀錄沒有的一律從 0 開始，不假造既往進度 */
    for(const k of ['stats','best','typeKills'])
      if(r[k]&&typeof r[k]==='object')
        for(const id of Object.keys(r[k]))_records[k][id]=Math.max(0,Math.floor(r[k][id])||0);
    if(r.flags&&typeof r.flags==='object')
      for(const id of Object.keys(r.flags))if(r.flags[id])_records.flags[id]=true;
    /* 舊紀錄遷移：舊版只有挑戰總通關、沒分角色；若只有一位角色有通關紀錄，
       挑戰通關必屬該角色，補上金框；多角色無法判定的不亂歸屬，總數保留。 */
    const clearedChars=Object.keys(CHARACTERS).filter(c=>(_records.charClears[c]||0)>0);
    const hardSum=Object.keys(CHARACTERS).reduce((a,c)=>a+(_records.charHardClears[c]||0),0);
    if(_records.hardClears>hardSum&&clearedChars.length===1){
      const c=clearedChars[0];
      _records.charHardClears[c]=Math.min(_records.charClears[c],_records.hardClears);
    }
  }
  /* 舊徽記遷移：每日/Boss連戰既有紀錄補進成就，不遺失 */
  try{const db=JSON.parse(localStorage.getItem('mistDailyBadge')||'null');
    if(db&&db.count)_records.dailyClears=Math.max(_records.dailyClears,db.count)}catch(e){}
  try{const rb=JSON.parse(localStorage.getItem('mistRushBadge')||'null');
    if(rb){_records.rushClears=Math.max(_records.rushClears,1);
      if(rb.grade==='S')_records.flags.rushS=true;
      if(rb.difficulty==='hard')_records.flags.rushHardClear=true}}catch(e){}
  return _records;
}
function saveRecords(){
  try{localStorage.setItem(RECORDS_KEY,JSON.stringify(loadRecords()))}catch(e){}
}
function inTestMode(){try{return typeof mode!=='undefined'&&mode==='test'}catch(e){return false}} /* 武器測試不寫正式紀錄 */
function recordKill(hard){if(inTestMode())return;const r=loadRecords();r.kills++;if(hard)r.hardKills++;saveRecords()}
function recordStat(key,n){if(!key)return;if(inTestMode())return;const r=loadRecords();r.stats[key]=(r.stats[key]||0)+(n==null?1:n);saveRecords()}
function recordTypeKill(tag){if(!tag)return;if(inTestMode())return;const r=loadRecords();r.typeKills[tag]=(r.typeKills[tag]||0)+1;saveRecords()}
function recordFlag(key){if(!key)return;if(inTestMode())return;const r=loadRecords();if(!r.flags[key]){r.flags[key]=true;saveRecords()}}
function recordBest(key,v){if(!key)return;if(inTestMode())return;const r=loadRecords();if(v>(r.best[key]||0)){r.best[key]=Math.floor(v);saveRecords()}}
function recordTalent(id){
  if(!id)return;const r=loadRecords();r.stats.talentsPicked=(r.stats.talentsPicked||0)+1;
  r.talentsSeen[id]=true;saveRecords();
}
function recordClear(charId,hard){
  const r=loadRecords();r.clears++;
  const c=normalizeChar(charId);r.charClears[c]=(r.charClears[c]||0)+1;
  if(hard)r.charHardClears[c]=(r.charHardClears[c]||0)+1;
  saveRecords();
}

function recordWeapon(id,rarity){
  if(!id)return;const r=loadRecords();let changed=false;
  if(!r.weaponsSeen[id]){r.weaponsSeen[id]=true;changed=true}
  const tier=Math.min(5,Math.max(0,Math.floor(rarity)||0));
  if(!r.raritiesSeen[tier]){r.raritiesSeen[tier]=true;changed=true}
  if(tier>r.bestRarity){r.bestRarity=tier;changed=true}
  if(changed)saveRecords();
}
function recordStatue(id){
  if(!id)return;const r=loadRecords();
  if(!r.statuesSeen[id]){r.statuesSeen[id]=true;saveRecords()}
}
function recordModeClear(kind){
  const r=loadRecords();
  if(kind==='hard')r.hardClears++;
  else if(kind==='daily')r.dailyClears++;
  else if(kind==='rush')r.rushClears++;
  else return;
  saveRecords();
}
