/* 一鍵跑全部自動檢查：tools/ 下每一支 *-test.mjs 與稽核腳本依序執行並彙總
   用法：node tools/run-all.mjs（任一支失敗 exit 1） */
import {readdirSync} from 'fs';
import {spawnSync} from 'child_process';
import {fileURLToPath} from 'url';
import {dirname,join} from 'path';

const here=dirname(fileURLToPath(import.meta.url));
const files=readdirSync(here).filter(f=>f.endsWith('.mjs')&&f!=='run-all.mjs').sort();
console.log('共 '+files.length+' 支檢查');
const failed=[];
for(const f of files){
  const t0=Date.now();
  const r=spawnSync(process.execPath,[join(here,f)],{encoding:'utf8',timeout:300000});
  const ok=r.status===0;
  console.log((ok?'✅ ':'❌ ')+f+'（'+((Date.now()-t0)/1000).toFixed(1)+'s）');
  if(!ok){
    failed.push(f);
    const tail=((r.stdout||'')+(r.stderr||'')).trim().split('\n').slice(-15).join('\n');
    console.log(tail.split('\n').map(l=>'   '+l).join('\n'));
  }
}
console.log(failed.length?('失敗 '+failed.length+' 支：'+failed.join('、')):'全部 '+files.length+' 支通過');
process.exit(failed.length?1:0);
