<?php
declare(strict_types=1);
// Local configuration is never included in the repository or public build.
function lv_load_private_config(string $root):void{
 $file=$root.'/config.local.json';if(!file_exists($file))return;
 if(is_link($file)||!is_file($file)||filesize($file)>65536||(fileperms($file)&0077)!==0)throw new RuntimeException('Private config must have 0600 permissions');
 $data=json_decode(file_get_contents($file),true,32,JSON_THROW_ON_ERROR);if(!is_array($data))throw new RuntimeException('Invalid private config');
 if(($data['LUMINA_MODE']??'')==='production'&&($data['LUMINA_RELEASE_APPROVED']??'')==='1'){
  $manifest=$root.'/release-ready.json';
  if(!is_file($manifest)||is_link($manifest)||filesize($manifest)>65536||(fileperms($manifest)&0077)!==0)throw new RuntimeException('Production manifest missing or unsafe');
  $ready=json_decode(file_get_contents($manifest),true,32,JSON_THROW_ON_ERROR);
  if(!is_array($ready)||($ready['domain']??'')!=='luminavietv.ro'||($ready['dataVerified']??false)!==true||($ready['hostingVerified']??false)!==true||($ready['paymentsVerified']??false)!==true)throw new RuntimeException('Production verification incomplete');
  foreach(['news-db.json','bible-studies.json','prayer-testimonies.json','admin-auth.json']as $name){$f=$root.'/data/'.$name;if(!is_file($f)||is_link($f)||!is_readable($f)||(fileperms($f)&0077)!==0)throw new RuntimeException('Production data missing or unsafe');}
 }

 $allowed=['LUMINA_MODE','LUMINA_RELEASE_APPROVED','LUMINA_ENABLE_ADMIN','LUMINA_ENABLE_LEGACY_ADMIN','LUMINA_ENABLE_WRITES','LUMINA_ENABLE_CHECKOUT','LUMINA_ENABLE_NEWS','LUMINA_ENABLE_AUDIO','LUMINA_ENABLE_GOOGLE','LUMINA_NEWS_SECRET','LUMINA_TEST_ADMIN','LUMINA_TEST_LEGACY_ADMIN','LUMINA_ADMIN_USERNAME','LUMINA_ADMIN_PASSWORD_HASH','LUMINA_ADMIN_TOTP_SECRET','LUMINA_TEST_WRITES','LUMINA_TEST_CHECKOUT','LUMINA_TEST_ORIGIN','STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET','LUMINA_TEST_NEWS','LUMINA_TEST_NEWS_SECRET','LUMINA_TEST_AUDIO','LUMINA_TEST_GOOGLE','GOOGLE_CLIENT_ID','GEMINI_API_KEY','LUMINA_MODERATION_MODEL','MODERATION_ADMIN_EMAILS'];
 foreach($data as $k=>$v){if(!in_array($k,$allowed,true)||!is_string($v)||str_contains($v,"\0")||strlen($v)>8192)throw new RuntimeException('Invalid private config field');if(getenv($k)===false&&!putenv($k.'='.$v))throw new RuntimeException('Cannot initialize configuration');}
}
