import {cpSync, mkdirSync, rmSync, existsSync} from 'node:fs';
import path from 'node:path';
import {writeFileSync} from 'node:fs';
import {STATIC_ROUTE_SEO} from '../../server/seoRoutes.ts';
const root=process.cwd();
const target=path.resolve(root,'build/cpanel-staging');
if (!existsSync('dist/index.html')) throw new Error('npm run build must finish first');
rmSync(target,{recursive:true,force:true}); mkdirSync(target,{recursive:true});
cpSync('dist',path.join(target,'public_html'),{recursive:true});
cpSync('cpanel-php/public',path.join(target,'public_html'),{recursive:true});
const privateDir=path.join(target,'lumina-private');mkdirSync(path.join(privateDir,'data'),{recursive:true});
for (const name of ['api-lib.php','storage.php','admin.php','bible-admin.php','stripe.php','news-job.php','media.php','seo.php','google-comments.php','config.php']) cpSync(path.join('cpanel-php/private',name),path.join(privateDir,name));
// Only sanitized repository seeds, never production databases or secrets.
for (const name of ['news-db.json','bible-studies.json','offensive-terms.json']) cpSync(path.join('data',name),path.join(privateDir,'data',name));
if (existsSync('cpanel-php/vendor/autoload.php')) cpSync('cpanel-php/vendor',path.join(privateDir,'vendor'),{recursive:true});
writeFileSync(path.join(privateDir,'data','seo-routes.json'), JSON.stringify(STATIC_ROUTE_SEO));
writeFileSync(path.join(target,'public_html','robots.txt'), 'User-agent: *\nDisallow: /\n');
console.log('STAGING package only. Not a complete backend. Do not deploy to production.');
