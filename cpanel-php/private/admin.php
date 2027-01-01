<?php
declare(strict_types=1);
function lv_legacy_scrypt(string $value,string $salt,string $hash):bool{
 if(!function_exists('sodium_crypto_pwhash_scryptsalsa208sha256')||strlen($salt)!==32||!preg_match('/^[a-fA-F0-9]{128}$/D',$hash)||strlen($value)>128)return false;
 try{$actual=sodium_crypto_pwhash_scryptsalsa208sha256(64,$value,$salt,524288,16777216);return hash_equals(strtolower($hash),bin2hex($actual));}catch(Throwable){return false;}
}
function lv_admin_config(string $root):?array{
 if(getenv('LUMINA_TEST_ADMIN')!=='1')return null;
 if(getenv('LUMINA_TEST_LEGACY_ADMIN')==='1'){
  if(!function_exists('sodium_crypto_pwhash_scryptsalsa208sha256'))return null;$file=$root.'/data/admin-auth.json';if(!is_file($file)||is_link($file)||filesize($file)>65536)return null;
  try{$r=json_decode(file_get_contents($file),true,32,JSON_THROW_ON_ERROR);}catch(Throwable){return null;}
  if(!is_array($r)||($r['version']??null)!==2||!is_string($r['username']??null)||!is_string($r['passwordSalt']??null)||strlen($r['passwordSalt'])!==32||!is_string($r['passwordHash']??null)||!preg_match('/^[a-fA-F0-9]{128}$/D',$r['passwordHash'])||!is_string($r['totpSecret']??null)||!is_array($r['recoveryCodes']??null)||count($r['recoveryCodes'])>20)return null;
  $name=strtolower(trim($r['username']));$secret=strtoupper(trim($r['totpSecret']));if($name===''||strlen($name)>128||!preg_match('/^[A-Z2-7]{32,64}$/D',$secret))return null;
  $codes=[];foreach($r['recoveryCodes']as $c){if(!is_array($c)||!is_string($c['salt']??null)||strlen($c['salt'])!==32||!is_string($c['hash']??null)||!preg_match('/^[a-fA-F0-9]{128}$/D',$c['hash'])||!is_bool($c['used']??null))return null;$codes[]=$c;}
  $last=$r['lastUsedTotpStep']??0;if(!is_int($last)||$last<0||$last>intdiv(time(),30)+2)return null;
  return ['name'=>$name,'hash'=>$r['passwordHash'],'salt'=>$r['passwordSalt'],'secret'=>$secret,'lastStep'=>$last,'recovery'=>$codes,'scheme'=>'scrypt','version'=>hash('sha256',$name.'|'.$r['passwordHash'].'|'.$secret.'|'.json_encode(array_map(fn($c)=>[$c['salt'],$c['hash']],$codes)))];
 }
 $name=strtolower(trim(getenv('LUMINA_ADMIN_USERNAME')?:''));$hash=getenv('LUMINA_ADMIN_PASSWORD_HASH')?:'';$secret=strtoupper(trim(getenv('LUMINA_ADMIN_TOTP_SECRET')?:''));
 if($name===''||strlen($name)>128||password_get_info($hash)['algo']===null||!preg_match('/^[A-Z2-7]{32,64}$/D',$secret))return null;
 return ['name'=>$name,'hash'=>$hash,'secret'=>$secret,'scheme'=>'password_hash','recovery'=>[],'lastStep'=>0,'version'=>hash('sha256',$name.'|'.$hash.'|'.$secret)];
}
function lv_admin_password(string $pass,array $c):bool{return ($c['scheme']??'')==='scrypt'?lv_legacy_scrypt($pass,$c['salt'],$c['hash']):password_verify($pass,$c['hash']);}
function lv_totp(string $secret,int $step):string{
 $bits=0;$value=0;$key='';foreach(str_split($secret)as $ch){$idx=strpos('ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',$ch);if($idx===false)throw new RuntimeException('Invalid TOTP secret');$value=($value<<5)|$idx;$bits+=5;if($bits>=8){$bits-=8;$key.=chr(($value>>$bits)&255);$value&=(1<<$bits)-1;}}
 $h=hash_hmac('sha1',pack('N2',intdiv($step,4294967296),$step%4294967296),$key,true);$i=ord($h[19])&15;return str_pad((string)((unpack('N',substr($h,$i,4))[1]&0x7fffffff)%1000000),6,'0',STR_PAD_LEFT);
}
function lv_admin_token():string{$h=$_SERVER['HTTP_AUTHORIZATION']??$_SERVER['REDIRECT_HTTP_AUTHORIZATION']??'';return is_string($h)&&preg_match('/^Bearer ([a-f0-9]{64})$/D',$h,$m)?$m[1]:'';}
function lv_admin_state(array &$db,array $c):void{if(($db['version']??null)!==$c['version'])$db=['version'=>$c['version'],'lastStep'=>$c['lastStep'],'pending'=>[],'sessions'=>[],'usedRecovery'=>[]];$db['lastStep']=max($db['lastStep']??0,$c['lastStep']);$db['usedRecovery']=$db['usedRecovery']??[];foreach($c['recovery']as $code)if($code['used'])$db['usedRecovery'][$code['hash']]=true;foreach(['pending','sessions']as $b)foreach($db[$b]as $k=>$v)if(($v['expires']??0)<=time())unset($db[$b][$k]);}
function lv_admin_authorized(string $root):bool{$c=lv_admin_config($root);$t=lv_admin_token();if(!$c||!$t)return false;return lv_mutate($root,'admin-sessions.json',[],function(array &$db)use($c,$t){lv_admin_state($db,$c);return isset($db['sessions'][hash('sha256',$t)]);});}
function lv_admin_route(string $method,string $path,string $root,array $b):?array{
 if(!str_starts_with($path,'/api/admin/'))return null;$c=lv_admin_config($root);
 if(str_starts_with($path,'/api/admin/setup'))return lv_result(403,['error'=>'Înregistrarea este dezactivată.']);
 if($path==='/api/admin/status'&&$method==='GET')return lv_result(200,['configured'=>$c!==null,'mode'=>$c?(($c['scheme']??'')==='scrypt'?'claimed':'env'):'locked','totpConfigured'=>$c!==null,'registrationClosed'=>true,'authenticated'=>lv_admin_authorized($root)]);
 if(!$c)return lv_result(401,['error'=>'Autentificare necesară.']);
 if($path==='/api/admin/login'&&$method==='POST'){
  $u=is_string($b['username']??null)?strtolower(trim($b['username'])):'';$p=is_string($b['password']??null)?$b['password']:'';
  if(!lv_rate($root,'admin-ip',lv_ip(),5,900)||!lv_rate($root,'admin-account',$c['name'],10,900))return lv_result(429,['error'=>'Prea multe încercări.']);
  if(strlen($p)>128||strlen($u)>128||!lv_admin_password($p,$c)||!hash_equals($c['name'],$u))return lv_result(401,['error'=>'Date incorecte.']);
  $t=bin2hex(random_bytes(32));return lv_mutate($root,'admin-sessions.json',[],function(array &$db)use($c,$t){lv_admin_state($db,$c);if(count($db['pending'])>=100)return lv_result(429,['error'=>'Prea multe sesiuni.']);$db['pending'][hash('sha256',$t)]=['expires'=>time()+300,'failures'=>0];return lv_result(200,['ok'=>true,'requiresTwoFactor'=>true,'mfaToken'=>$t]);});
 }
 if($path==='/api/admin/verify-2fa'&&$method==='POST'){
  $t=$b['mfaToken']??'';$code=$b['code']??'';if(!is_string($t)||!preg_match('/^[a-f0-9]{64}$/D',$t)||!is_string($code)||strlen($code)>100)return lv_result(400,['error'=>'Cerere invalidă.']);
  if(!lv_rate($root,'mfa',lv_ip(),10,900))return lv_result(429,['error'=>'Prea multe încercări.']);
  return lv_mutate($root,'admin-sessions.json',[],function(array &$db)use($c,$t,$code,$b){lv_admin_state($db,$c);$id=hash('sha256',$t);if(!isset($db['pending'][$id]))return lv_result(401,['error'=>'Sesiune expirată.']);$match=null;$recovery=null;$step=intdiv(time(),30);
  if(($b['useRecoveryCode']??false)===true){$normalized=preg_replace('/[^A-Z0-9]/','',strtoupper($code));if(strlen($normalized)===8)foreach($c['recovery']as $entry){if(isset($db['usedRecovery'][$entry['hash']]))continue;if(lv_legacy_scrypt($normalized,$entry['salt'],$entry['hash'])){$recovery=$entry['hash'];break;}}}
  elseif(preg_match('/^[0-9]{6}$/D',$code))for($i=$step-1;$i<=$step+1;$i++)if($i>$db['lastStep']&&hash_equals(lv_totp($c['secret'],$i),$code)){$match=$i;break;}
  if($match===null&&$recovery===null){if(++$db['pending'][$id]['failures']>=5)unset($db['pending'][$id]);return lv_result(401,['error'=>'Cod invalid sau folosit.']);}
  if($match!==null)$db['lastStep']=$match;else $db['usedRecovery'][$recovery]=true;unset($db['pending'][$id]);$token=bin2hex(random_bytes(32));$db['sessions'][hash('sha256',$token)]=['expires'=>time()+43200];$remaining=count(array_filter($c['recovery'],fn($entry)=>!isset($db['usedRecovery'][$entry['hash']])));return lv_result(200,['token'=>$token,'method'=>$recovery!==null?'recovery':'totp','remainingRecoveryCodes'=>$remaining]);});
 }
 if($path==='/api/admin/logout'&&$method==='POST'){$t=lv_admin_token();lv_mutate($root,'admin-sessions.json',[],function(array &$db)use($c,$t){lv_admin_state($db,$c);unset($db['sessions'][hash('sha256',$t)]);});return lv_result(200,['ok'=>true]);}
 if(!lv_admin_authorized($root))return lv_result(401,['error'=>'Autentificare necesară.']);return null;
}
function lv_admin_submissions(array $db):array{
 $items=$db['items']??[];$count=fn($type,$status=null)=>count(array_filter($items,fn($i)=>($i['type']??'')===$type&&($status===null||($i['status']??'')===$status)));
 return ['items'=>$items,'counts'=>['total'=>count($items),'prayersUnread'=>$count('prayer','private_received'),'prayersTotal'=>$count('prayer'),'testimoniesPending'=>$count('testimony','pending_review'),'testimoniesApproved'=>$count('testimony','approved')],'updatedAt'=>$db['updatedAt']??null];
}
function lv_admin_submission_route(string $method,string $path,string $root,array $b):?array{
 if(!preg_match('~^/api/admin/prayer-testimonies(?:/([a-z0-9-]{1,60}))?$~D',$path,$m))return null;if(!lv_admin_authorized($root))return lv_result(401,['error'=>'Autentificare necesară.']);
 if($method==='GET'&&!isset($m[1]))return lv_result(200,lv_admin_submissions(lv_read($root,'prayer-testimonies.json',['items'=>[]])));
 if(!isset($m[1])||!in_array($method,['PATCH','DELETE'],true))return lv_result(405,['error'=>'Metodă neacceptată.']);
 return lv_mutate($root,'prayer-testimonies.json',['version'=>1,'items'=>[]],function(array &$db)use($m,$method,$b){if(!is_array($db['items']??null))throw new RuntimeException('Invalid data');$idx=null;foreach($db['items']as $n=>$i)if(($i['id']??null)===$m[1]){$idx=$n;break;}if($idx===null)return lv_result(404,['error'=>'Înregistrarea nu a fost găsită.']);
 if($method==='DELETE'){array_splice($db['items'],$idx,1);$db['updatedAt']=lv_now();return lv_result(200,['ok'=>true,'data'=>lv_admin_submissions($db)]);}
 $i=$db['items'][$idx];$status=$b['status']??$i['status'];$allowed=$i['type']==='prayer'?['private_received','prayed']:['pending_review','approved','rejected'];if(!in_array($status,$allowed,true))return lv_result(400,['error'=>'Cererile de rugăciune sunt mereu private.']);
 $anon=($i['anonymous']??true)===true||($b['anonymous']??false)===true;$i['anonymous']=$anon;$i['displayName']=$anon?'Anonim':(lv_str($b['displayName']??$i['displayName'],80)?:'Anonim');$i['title']=lv_str($b['title']??$i['title'],140);$i['message']=lv_str($b['message']??$i['message'],2500,true);
 if(preg_match_all('/./us',$i['message'])<15)return lv_result(400,['error'=>'Mesaj prea scurt.']);$i['status']=$status;$i['isPrivate']=!($i['type']==='testimony'&&$status==='approved');$i['updatedAt']=lv_now();$i['approvedAt']=$i['isPrivate']?null:($i['approvedAt']??lv_now());$db['items'][$idx]=$i;$db['updatedAt']=$i['updatedAt'];return lv_result(200,['item'=>$i,'data'=>lv_admin_submissions($db)]);});
}
