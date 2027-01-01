"""Manual staging deployment only, with a pre-provisioned, isolated cPanel FTPS user.
Never run using the cPanel master account or a hosting root with other sites.
"""
import argparse
import ftplib
import hashlib
import hmac
import os
from pathlib import Path, PurePosixPath
import secrets
import ssl

HOST = 'server92.romania-webhosting.com'
MARKER = '.lumina-staging-marker'
PRIVATE_CODE = {'api-lib.php','storage.php','admin.php','bible-admin.php','stripe.php','news-job.php','media.php','seo.php','google-comments.php','config.php'}
SEED = {'news-db.json','bible-studies.json','offensive-terms.json','seo-routes.json'}

def files_for_stage(base: Path):
    """No deletes, no configs, secrets, private data, or session files in deployment."""
    for sub in ('public_html','lumina-private'):
        root = base / sub
        if not root.is_dir() or root.is_symlink():
            raise RuntimeError('Invalid staging package')
        for p in sorted(root.rglob('*')):
            if p.is_symlink():
                raise RuntimeError('Symlink in staging package')
            if not p.is_file():
                continue
            rel = p.relative_to(base).as_posix()
            tail = p.relative_to(root).parts
            if sub == 'public_html':
                if any(x in ('.env','config.local.json','config.local.php','admin-auth.json','prayer-testimonies.json','moderation-alerts.json','google-sessions.json','admin-sessions.json') or x.startswith('.env.') for x in tail):
                    raise RuntimeError('Unexpected sensitive file in public build')
                yield p, rel, False
            elif len(tail) == 1 and tail[0] in PRIVATE_CODE:
                yield p, rel, False
            elif len(tail) == 2 and tail[0] == 'data' and tail[1] in SEED:
                # seo-routes is build metadata; never overwrite durable application databases.
                yield p, rel, tail[1] != 'seo-routes.json'
            elif tail[0] == 'vendor':
                yield p, rel, False
            else:
                raise RuntimeError('Unexpected file in private package')

def safe_remote(rel):
    p = PurePosixPath(rel)
    if p.is_absolute() or any(x in ('', '.', '..') for x in p.parts) or '\r' in rel or '\n' in rel:
        raise RuntimeError('Unsafe remote path')
    return '/' + p.as_posix()

def assure_dirs(ftp, path):
    ftp.cwd('/')
    for part in PurePosixPath(path).parent.parts[1:]:
        try:
            ftp.cwd(part)
        except ftplib.error_perm as err:
            if not str(err).startswith('550'):
                raise
            ftp.mkd(part)
            ftp.cwd(part)
    ftp.cwd('/')

def read_remote(ftp, path, limit=1024):
    buf=bytearray()
    def collect(b):
        if len(buf)+len(b)>limit:
            raise RuntimeError('Remote verification exceeds expected size')
        buf.extend(b)
    ftp.retrbinary('RETR '+path,collect)
    return bytes(buf)

def verify_marker(ftp, expected):
    if len(expected)<32 or not hmac.compare_digest(read_remote(ftp,'/'+MARKER).strip(),expected.encode()):
        raise RuntimeError('Staging marker mismatch; no files uploaded')

def upload(ftp, source, rel, seed_only):
    remote=safe_remote(rel);assure_dirs(ftp,remote)
    if seed_only:
        # MLST is explicit; a server without MLST stops safely rather than guessing.
        try:
            facts=ftp.sendcmd('MLST '+remote)
            if facts.startswith('250'):
                return False
        except ftplib.error_perm as e:
            if not str(e).startswith('550'):
                raise
            # A 550 can mean permission denied. Confirm absence via a successful directory listing.
            existing={name for name,_ in ftp.mlsd(str(PurePosixPath(remote).parent))}
            if PurePosixPath(remote).name in existing:
                return False
    tmp=remote+'.upload-'+secrets.token_hex(8)
    try:
        with source.open('rb') as f:
            ftp.storbinary('STOR '+tmp,f)
        digest=hashlib.sha256()
        size=0
        def update(data):
            nonlocal size
            size += len(data)
            if size > source.stat().st_size:
                raise RuntimeError('Remote file exceeds expected size')
            digest.update(data)
        ftp.retrbinary('RETR '+tmp,update)
        with source.open('rb') as local:
            expected=hashlib.file_digest(local,'sha256').digest()
        if size!=source.stat().st_size or digest.digest()!=expected:
            raise RuntimeError('Remote checksum mismatch')
        ftp.rename(tmp,remote)
        return True
    finally:
        # Clean up only the random temporary upload path, never existing remote data.
        try:
            ftp.delete(tmp)
        except ftplib.all_errors:
            pass

def main():
    p=argparse.ArgumentParser();p.add_argument('package',type=Path);p.add_argument('--execute-staging',action='store_true');a=p.parse_args()
    entries=list(files_for_stage(a.package.resolve()))
    print('Staging deploy candidates:',len(entries),'(no secrets in output, no deletion)')
    if not a.execute_staging:
        print('Dry-run only. No connection made.');return
    username=os.environ.get('LUMINA_STAGE_FTPS_USER','');password=os.environ.get('LUMINA_STAGE_FTPS_PASSWORD','');marker=os.environ.get('LUMINA_STAGE_FTPS_MARKER','')
    if not username or not password or len(marker)<32:raise RuntimeError('Missing dedicated staged FTPS credentials or marker')
    # FTPS over the verified provider server, encryption of both login and data channels.
    with ftplib.FTP_TLS(context=ssl.create_default_context(),timeout=30) as ftp:
        ftp.connect(HOST,21);ftp.auth();ftp.login(username,password);ftp.prot_p();ftp.cwd('/')
        verify_marker(ftp,marker)
        count=0
        for f,r,seed_only in entries:
            count+=int(upload(ftp,f,r,seed_only))
        print('Staging uploaded/verified files:',count)

if __name__=='__main__':main()
