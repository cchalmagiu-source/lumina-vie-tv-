<?php
declare(strict_types=1);
// Production is never enabled by a build, a URL, a request header or a test flag.
function lv_production():bool{return getenv('LUMINA_MODE')==='production'&&getenv('LUMINA_RELEASE_APPROVED')==='1';}
function lv_feature(string $feature):bool{
    if(!in_array($feature,['ADMIN','LEGACY_ADMIN','WRITES','CHECKOUT','NEWS','AUDIO','GOOGLE'],true))return false;
    if(getenv('LUMINA_MODE')==='production')return lv_production()&&getenv('LUMINA_ENABLE_'.$feature)==='1';
    return getenv('LUMINA_TEST_'.$feature)==='1';
}
function lv_site_origin():string{return lv_production()?'https://luminavietv.ro':trim(getenv('LUMINA_TEST_ORIGIN')?:'');}
function lv_scheduler_secret():string{return lv_production()?(getenv('LUMINA_NEWS_SECRET')?:''):(getenv('LUMINA_TEST_NEWS_SECRET')?:'');}

function lv_mutate(string $root,string $file,array $default,callable $change):mixed {
    if(!in_array($file,['prayer-testimonies.json','bible-studies.json','admin-sessions.json','rate-limits.json','news-db.json','show-cache.json','google-sessions.json','moderation-alerts.json'],true))throw new RuntimeException('Invalid storage identifier');
    $dir=$root.'/data';$path=$dir.'/'.$file;
    if(!is_dir($dir)||!is_writable($dir)||is_link($path)||is_link($path.'.lock'))throw new RuntimeException('Storage unavailable');
    $lock=fopen($path.'.lock','c');if(!$lock)throw new RuntimeException('Cannot open lock');chmod($path.'.lock',0600);$temp=null;
    try{if(!flock($lock,LOCK_EX))throw new RuntimeException('Cannot lock');$db=$default;if(is_file($path)){if(filesize($path)>16777216)throw new RuntimeException('Data too large');$db=json_decode(file_get_contents($path),true,512,JSON_THROW_ON_ERROR);if(!is_array($db))throw new RuntimeException('Invalid data');}
        $r=$change($db);$data=json_encode($db,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);if(strlen($data)>16777216)throw new RuntimeException('Capacity exceeded');
        $temp=tempnam($dir,'.lv-');if(!$temp)throw new RuntimeException('No tempfile');chmod($temp,0600);if(file_put_contents($temp,$data)!==strlen($data)||!rename($temp,$path))throw new RuntimeException('Cannot persist');$temp=null;return $r;
    }finally{if($temp!==null&&is_file($temp))unlink($temp);flock($lock,LOCK_UN);fclose($lock);}
}
function lv_rate(string $root,string $scope,string $key,int $limit,int $window):bool{
    return lv_mutate($root,'rate-limits.json',[],function(array &$db)use($scope,$key,$limit,$window){$now=time();foreach($db as $id=>$row)if(($row['expires']??0)<=$now)unset($db[$id]);$id=hash('sha256',$scope.'|'.$key);if(!isset($db[$id])){if(count($db)>=10000)return false;$db[$id]=['expires'=>$now+$window,'count'=>0];}if($db[$id]['count']>=$limit)return false;$db[$id]['count']++;return true;});
}
function lv_now():string{return gmdate('Y-m-d\TH:i:s\Z');}
function lv_str(mixed $v,int $max,bool $multiline=false):string{if(!is_string($v)||!preg_match('//u',$v))return '';$v=trim($multiline?preg_replace('/\n{3,}/',"\n\n",str_replace("\r\n","\n",$v)):preg_replace('/\s+/u',' ',$v));preg_match('/^.{0,'.$max.'}/us',$v,$m);return $m[0]??'';}
function lv_ip():string{return (string)($_SERVER['REMOTE_ADDR']??'unknown');}
function lv_submit(string $root,array $b):array{
    $type=$b['type']??null;if(lv_str($b['website']??'',100)!==''||!in_array($type,['testimony','prayer'],true)||($b['privacyConsent']??false)!==true)return lv_result(400,['error'=>'Date sau acord invalid.']);
    $msg=lv_str($b['message']??'',2500,true);$email=strtolower(lv_str($b['contactEmail']??'',120));$phone=lv_str($b['contactPhone']??'',32);if(preg_match_all('/./us',$msg)<15||$email!==''&&!filter_var($email,FILTER_VALIDATE_EMAIL)||$phone!==''&&!preg_match('/^[+\d\s().-]{6,32}$/D',$phone))return lv_result(400,['error'=>'Mesaj sau contact invalid.']);
    if(!lv_rate($root,'submission',lv_ip(),6,900))return lv_result(429,['error'=>'Prea multe mesaje.']);
    $now=lv_now();$id=($type==='prayer'?'pr-':'tm-').bin2hex(random_bytes(12));$anon=($b['anonymous']??false)===true;
    $item=['id'=>$id,'type'=>$type,'isPrivate'=>true,'status'=>$type==='prayer'?'private_received':'pending_review','anonymous'=>$anon,'displayName'=>$anon?'Anonim':(lv_str($b['displayName']??'',80)?:'Anonim'),'title'=>lv_str($b['title']??'',140),'message'=>$msg,'contactEmail'=>$email,'contactPhone'=>$phone,'privacyConsentAt'=>$now,'createdAt'=>$now,'updatedAt'=>$now,'approvedAt'=>null];
    lv_mutate($root,'prayer-testimonies.json',['version'=>1,'items'=>[]],function(array &$db)use($item,$now){if(!is_array($db['items']??null))throw new RuntimeException('Invalid data');array_unshift($db['items'],$item);$db['updatedAt']=$now;});
    return lv_result(201,['id'=>$id,'type'=>$type,'message'=>$type==='prayer'?'Cererea de rugăciune a fost primită în mod privat.':'Mărturia va fi verificată înainte de publicare.']);
}
