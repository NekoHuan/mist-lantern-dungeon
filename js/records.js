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
];
let _records=null;
function loadRecords(){
  if(_records)return _records;
  let r=null;
  try{r=JSON.parse(localStorage.getItem(RECORDS_KEY)||'null')}catch(e){}
  _records={kills:0,clears:0,charClears:{}};
  if(r&&typeof r==='object'){
    _records.kills=Math.max(0,Math.floor(r.kills)||0);
    _records.clears=Math.max(0,Math.floor(r.clears)||0);
    if(r.charClears&&typeof r.charClears==='object')
      for(const c of Object.keys(CHARACTERS))
        _records.charClears[c]=Math.max(0,Math.floor(r.charClears[c])||0);
  }
  return _records;
}
function saveRecords(){
  try{localStorage.setItem(RECORDS_KEY,JSON.stringify(loadRecords()))}catch(e){}
}
function recordKill(){const r=loadRecords();r.kills++;saveRecords()}
function recordClear(charId){
  const r=loadRecords();r.clears++;
  const c=normalizeChar(charId);r.charClears[c]=(r.charClears[c]||0)+1;
  saveRecords();
}
