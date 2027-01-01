import {spawn} from 'node:child_process';
import path from 'node:path';
const base='http://127.0.0.1:8137';
const child=spawn('php',['-S','127.0.0.1:8137','-t','build/cpanel-staging/public_html','cpanel-php/scripts/smoke-router.php'],{env:{...process.env,LUMINA_PRIVATE_DIR:path.resolve('build/cpanel-staging/lumina-private')},stdio:'ignore'});
const check=(x,label)=>{if(!x)throw new Error(label);console.log('HTTP OK '+label)};
try{
 for(let i=0;i<50;i++){try{await fetch(base+'/api/health');break}catch{await new Promise(r=>setTimeout(r,100))}}
 const get=async p=>{let r=await fetch(base+p);return [r,await r.text()]};
 let [r,b]=await get('/');check(r.status===200&&b.includes('Lumina Vie TV')&&r.headers.get('x-robots-tag')==='noindex, nofollow','homepage + staging noindex');
 [r,b]=await get('/doneaza');check(r.status===200&&b.includes('Susține misiunea'),'route-specific title');
 [r,b]=await get('/stiri');check(r.status===200&&b.includes('Știri creștine'),'news page');
 [r,b]=await get('/api/news');const articles=JSON.parse(b).articles;check(r.status===200&&articles.length===12&&!b.includes('internalTradition'),'news JSON');
 [r,b]=await get('/stiri/'+articles[0].slug);check(r.status===200&&b.includes('og:type" content="article'),'dynamic article HTML');
 [r,b]=await get('/api/bible-studies');check(r.status===200&&JSON.parse(b).items.length===6,'public studies');
 [r,b]=await get('/api/stripe/config');check(r.status===200&&JSON.parse(b).enabled===false,'checkout locked');
 [r,b]=await get('/api/admin/bible-studies');check(r.status===401,'admin locked');
 [r,b]=await get('/api/internal/news/snapshot');check(r.status===403,'scheduler protected');
 [r,b]=await get('/sitemap.xml');check(r.status===200&&b.includes('/stiri/'+articles[0].slug)&&!b.includes('/admin'),'dynamic sitemap');
 [r,b]=await get('/lumina-private/data/news-db.json');check(r.status===404&&!b.includes('internalTradition'),'private directory inaccessible');
 [r,b]=await get('/unknown-route');check(r.status===404,'unknown page');
 [r,b]=await get('/robots.txt');check(r.status===200&&b.includes('Disallow: /'),'stage robots');
}finally{child.kill('SIGTERM');}
