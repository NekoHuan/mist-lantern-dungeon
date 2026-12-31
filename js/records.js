/* 霧燈地牢模組：累計成就紀錄（骨架照元氣騎士成就系統：累計擊殺/通關里程碑，
   名稱原創；目前只紀錄不給獎勵，獎勵待使用者決定）。
   資料存本機 localStorage，跨局累計；主程式只呼叫 recordKill/recordClear。 */
const RECORDS_KEY='mistLanternRecordsV1';
const RECORD_MILESTONES=[
  {id:'kills100',icon:'🏮',name:'初亮燈火',desc:'累計擊殺 100 隻',goal:100,get:r=>r.kills},
  {id:'kills1000',icon:'🔥',name:'霧中常客',desc:'累計擊殺 1,000 隻',goal:1000,get:r=>r.kills},
  {id:'kills10000',icon:'👑',name:'地牢傳說',desc:'累計擊殺 10,000 隻',goal:10000,get:r=>r.kills},
  {id:'clear1',icon:'⭐',name:'奪回星核',desc:'主線通關 1 次',goal:1,get:r=>r.clears},
  {id:'clear5',icon:'🌟',name:'熟門熟路',desc:'主線通關 5 次',goal:5,get:r=>r.clears},
  {id:'clear10',icon:'💫',name:'提燈大師',desc:'主線通關 10 次',goal:10,get:r=>r.clears},
  {id:'allChars',icon:'🎭',name:'六燈齊亮',desc:'六位角色各通關 1 次',goal:6,
   get:r=>Object.keys(CHARACTERS).filter(c=>(r.charClears[c]||0)>0).length},
  {id:'weapons10',icon:'⚔️',name:'武器收藏家',desc:'撿過 15 種武器',goal:15,get:r=>Object.keys(r.weaponsSeen).length},
  {id:'weapons25',icon:'🎒',name:'武器行家',desc:'撿過 25 種武器',goal:25,get:r=>Object.keys(r.weaponsSeen).length},
  {id:'weaponsAll',icon:'🗡️',name:'霧燈武器庫',desc:'撿齊全部 39 種武器',goal:39,get:r=>Object.keys(r.weaponsSeen).length},
  {id:'rarityPurple',icon:'🟣',name:'紫光乍現',desc:'撿到史詩武器',goal:1,get:r=>r.bestRarity>=3?1:0},
  {id:'rarityOrange',icon:'🟠',name:'傳說入手',desc:'撿到傳說武器',goal:1,get:r=>r.bestRarity>=4?1:0},
  {id:'rarityRed',icon:'🔴',name:'神話降臨',desc:'撿到神話武器',goal:1,get:r=>r.bestRarity>=5?1:0},
  {id:'rarityAll',icon:'🌈',name:'六色齊全',desc:'撿過六種稀有度武器',goal:6,get:r=>Object.keys(r.raritiesSeen).length},
  {id:'statue1',icon:'🗿',name:'初拜雕像',desc:'拜過 1 座雕像',goal:1,get:r=>Object.keys(r.statuesSeen).length},
  {id:'statue5',icon:'🙏',name:'虔誠提燈人',desc:'拜過 5 種雕像',goal:5,get:r=>Object.keys(r.statuesSeen).length},
  {id:'statueAll',icon:'🏛️',name:'十像巡禮',desc:'拜齊全部 10 座雕像',goal:10,get:r=>Object.keys(r.statuesSeen).length},
  {id:'chars3',icon:'🔓',name:'夥伴加入',desc:'解鎖 3 位角色',goal:3,get:r=>typeof unlockedCharCount==='function'?unlockedCharCount():1},
  {id:'charsAll',icon:'🏮',name:'六燈全亮',desc:'解鎖全部 6 位角色',goal:6,get:r=>typeof unlockedCharCount==='function'?unlockedCharCount():1},
  {id:'hardClear',icon:'🔥',name:'挑戰征服者',desc:'挑戰難度通關 1 次',goal:1,get:r=>r.hardClears},
  {id:'hardClear5',icon:'🌋',name:'霧中烈焰',desc:'挑戰難度通關 5 次',goal:5,get:r=>r.hardClears},
  {id:'hardCharsAll',icon:'🏆',name:'六燈金框',desc:'六位角色各挑戰通關 1 次',goal:6,
   get:r=>Object.keys(CHARACTERS).filter(c=>(r.charHardClears[c]||0)>0).length},
  {id:'hardKills1000',icon:'⚔️',name:'挑戰獵手',desc:'挑戰難度累計擊殺 1,000 隻',goal:1000,get:r=>r.hardKills},
  {id:'dailyClear',icon:'📅',name:'懸賞獵人',desc:'每日挑戰通關 1 次',goal:1,get:r=>r.dailyClears},
  {id:'rushClear',icon:'👑',name:'連戰王者',desc:'Boss 連戰通關 1 次',goal:1,get:r=>r.rushClears},
];
let _records=null;
function loadRecords(){
  if(_records)return _records;
  let r=null;
  try{r=JSON.parse(localStorage.getItem(RECORDS_KEY)||'null')}catch(e){}
  _records={kills:0,clears:0,charClears:{},charHardClears:{},hardKills:0,weaponsSeen:{},raritiesSeen:{},bestRarity:-1,statuesSeen:{},hardClears:0,dailyClears:0,rushClears:0};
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
    for(const k of ['weaponsSeen','raritiesSeen','statuesSeen'])
      if(r[k]&&typeof r[k]==='object')for(const id of Object.keys(r[k]))if(r[k][id])_records[k][id]=true;
    _records.bestRarity=Math.min(5,Math.max(-1,Math.floor(r.bestRarity)||0));
    if(!Object.keys(_records.raritiesSeen).length&&_records.bestRarity>=0)
      for(let i=0;i<=_records.bestRarity;i++)_records.raritiesSeen[i]=true;
    _records.hardClears=Math.max(0,Math.floor(r.hardClears)||0);
    _records.dailyClears=Math.max(0,Math.floor(r.dailyClears)||0);
    _records.rushClears=Math.max(0,Math.floor(r.rushClears)||0);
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
  try{if(localStorage.getItem('mistRushBadge'))_records.rushClears=Math.max(_records.rushClears,1)}catch(e){}
  return _records;
}
function saveRecords(){
  try{localStorage.setItem(RECORDS_KEY,JSON.stringify(loadRecords()))}catch(e){}
}
function recordKill(hard){const r=loadRecords();r.kills++;if(hard)r.hardKills++;saveRecords()}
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
