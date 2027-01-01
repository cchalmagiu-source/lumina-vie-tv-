import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
// Run only on a quiesced, separately authorized data snapshot, not against the shared webroot.
const [sourceArg, targetArg, flag] = process.argv.slice(2);
if(!sourceArg||!targetArg||flag!=='--offline-snapshot') throw new Error('Usage: node create-private-backup.mjs SOURCE_SNAPSHOT NEW_PRIVATE_DEST --offline-snapshot');
const source=await fs.realpath(sourceArg), target=path.resolve(targetArg), repo=await fs.realpath(process.cwd());
if(target===source||target.startsWith(source+path.sep)||source.startsWith(target+path.sep)||target===repo||target.startsWith(repo+path.sep))throw new Error('Destination must be new and outside source and repository');
const parent=await fs.realpath(path.dirname(target));if(parent===repo||parent.startsWith(repo+path.sep))throw new Error('Destination parent resolves inside repository');
const privateTarget=path.join(parent,path.basename(target));await fs.mkdir(privateTarget,{mode:0o700});
const names=['news-db.json','bible-studies.json','prayer-testimonies.json','moderation-alerts.json','offensive-terms.json','admin-auth.json'];const manifest=[];
const checksum=async file=>{const h=createHash('sha256');for await(const chunk of createReadStream(file))h.update(chunk);return h.digest('hex')};
async function copy(rel){const p=path.join(source,rel);let st;try{st=await fs.lstat(p)}catch(e){if(e.code==='ENOENT')return;throw e;}if(!st.isFile()||st.isSymbolicLink()||st.size>64*1024*1024||await fs.realpath(p)!==p)throw new Error('Invalid snapshot entry: '+rel);if(rel.endsWith('.json')){const parsed=JSON.parse(await fs.readFile(p,'utf8'));if(typeof parsed!=='object'||parsed===null)throw new Error('Invalid JSON: '+rel);}
 const dst=path.join(privateTarget,rel);await fs.mkdir(path.dirname(dst),{mode:0o700,recursive:true});await fs.copyFile(p,dst,1);await fs.chmod(dst,0o600);const hash=await checksum(p);if(hash!==await checksum(dst))throw new Error('Snapshot changed during copy: '+rel);manifest.push({path:rel,bytes:st.size,sha256:hash});}
try{for(const n of names)await copy(n);const dir=path.join(source,'audio');let stat;try{stat=await fs.lstat(dir)}catch(e){if(e.code!=='ENOENT')throw e;}if(stat){if(!stat.isDirectory()||stat.isSymbolicLink())throw new Error('Invalid audio directory');for(const n of await fs.readdir(dir))if(/^[a-z0-9-]{3,100}\.(mp3|wav)$/.test(n))await copy('audio/'+n);}
 if(!manifest.some(x=>x.path==='news-db.json')||!manifest.some(x=>x.path==='bible-studies.json'))throw new Error('Required databases missing: do not cut over');
 await fs.writeFile(path.join(privateTarget,'manifest.json'),JSON.stringify({createdAt:new Date().toISOString(),files:manifest},null,2),{mode:0o600,flag:'wx'});console.log('Private backup verified; files:',manifest.length,'(no private contents logged).');
}catch(e){console.error('Backup incomplete; never restore or deploy this directory:',e.message);process.exitCode=1;}
