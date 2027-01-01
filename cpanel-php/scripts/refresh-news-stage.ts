import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
const production=process.env.LUMINA_NEWS_MODE==='production';
const base=production?'https://luminavietv.ro':(process.env.LUMINA_NEWS_STAGE_URL||'').replace(/\/$/,'');
const secret=(production?process.env.LUMINA_NEWS_SECRET:process.env.LUMINA_TEST_NEWS_SECRET)||'';
if(!/^https:\/\/[a-z0-9.-]+$/i.test(base)||!production&&base==='https://luminavietv.ro'||secret.length<32||!process.env.GEMINI_API_KEY)throw new Error('Missing isolated job URL, job credential or Gemini key.');
if(production){const health=await fetch(base+'/api/health',{redirect:'error',signal:AbortSignal.timeout(20000)});if(!health.ok)throw new Error('Production health unavailable');const h=await health.json() as {mode?:string;readyForProduction?:boolean};if(h.mode!=='production'||h.readyForProduction!==true)throw new Error('Production gateway is not approved');}

const temp=await fs.mkdtemp(path.join(os.tmpdir(),'lumina-news-stage-'));process.env.LUMINA_DATA_DIR=temp;process.env.NEWS_SKIP_AUDIO_PREWARM='1';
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
 // Optional explicitly enabled staging audio test, never triggered by visitors or by the production domain.
 if(!production&&process.env.LUMINA_TEST_AUDIO==='1'){
  const candidates=articles.slice(0,2);
  for(const a of candidates){const res=await engine.generateOrGetArticleAudio(a.slug);const ext=res.contentType==='audio/mpeg'?'mp3':'wav';const bytes=await fs.readFile(res.filePath);if(bytes.byteLength>32*1024*1024)throw new Error('Audio exceeds staging upload limit');const uploaded=await fetch(base+'/api/internal/news/audio/'+a.slug+'.'+ext,{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':res.contentType},body:bytes,redirect:'error',signal:AbortSignal.timeout(60000)});if(!uploaded.ok)throw new Error('Audio upload failed: '+uploaded.status);}
 }

}finally{await fs.rm(temp,{recursive:true,force:true});}
