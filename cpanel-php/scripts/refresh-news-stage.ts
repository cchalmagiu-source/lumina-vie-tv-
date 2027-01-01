import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
const base=(process.env.LUMINA_NEWS_STAGE_URL||'').replace(/\/$/,'');
const secret=process.env.LUMINA_TEST_NEWS_SECRET||'';
if(!/^https:\/\/[a-z0-9.-]+$/i.test(base)||base==='https://luminavietv.ro'||secret.length<32||!process.env.GEMINI_API_KEY)throw new Error('Missing isolated staging URL, job credential or Gemini key.');
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'lumina-news-stage-'));process.env.LUMINA_DATA_DIR=temp;
const headers={Authorization:'Bearer '+secret,'Content-Type':'application/json'};
try{
 const snapshot=await fetch(base+'/api/internal/news/snapshot',{headers,redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!snapshot.ok)throw new Error('Cannot read staged news database: '+snapshot.status);
 const old=await snapshot.json() as {articles:{slug:string;sourceUrl:string}[]};if(!Array.isArray(old.articles))throw new Error('Invalid snapshot');
 await fs.writeFile(path.join(temp,'news-db.json'),JSON.stringify(old),{mode:0o600});
 const engine=await import('../../server/newsEngine.ts');const batch=await engine.runNewsRefreshBatch('daily_fill');
 const next=JSON.parse(await fs.readFile(path.join(temp,'news-db.json'),'utf8')) as typeof old;
 const seen=new Set(old.articles.map(a=>a.slug));const articles=next.articles.filter(a=>!seen.has(a.slug)).slice(0,12);
 if(!articles.length){console.log('No new articles generated. Engine status:',batch.status);if(batch.status!=='up_to_date')throw new Error('No new articles published.');}
 else{const response=await fetch(base+'/api/internal/news/publish',{method:'POST',headers,body:JSON.stringify({articles}),redirect:'error',signal:AbortSignal.timeout(20000)});if(!response.ok)throw new Error('Staging publishing failed: '+response.status);const r=await response.json() as {added:number;total:number};console.log('Staging new articles:',r.added,'total:',r.total);if(!r.added)throw new Error('No new article persisted.');}
}finally{await fs.rm(temp,{recursive:true,force:true});}
