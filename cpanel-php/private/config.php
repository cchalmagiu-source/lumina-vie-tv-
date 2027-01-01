<?php
declare(strict_types=1);
// Local configuration is never included in the repository or public build.
function lv_load_private_config(string $root):void{
 $file=$root.'/config.local.json';if(!file_exists($file))return;
 if(is_link($file)||!is_file($file)||filesize($file)>65536||(fileperms($file)&0077)!==0)throw new RuntimeException('Private config must have 0600 permissions');
 $data=json_decode(file_get_contents($file),true,32,JSON_THROW_ON_ERROR);if(!is_array($data))throw new RuntimeException('Invalid private config');
 $allowed=['LUMINA_TEST_ADMIN','LUMINA_TEST_LEGACY_ADMIN','LUMINA_ADMIN_USERNAME','LUMINA_ADMIN_PASSWORD_HASH','LUMINA_ADMIN_TOTP_SECRET','LUMINA_TEST_WRITES','LUMINA_TEST_CHECKOUT','LUMINA_TEST_ORIGIN','STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET','LUMINA_TEST_NEWS','LUMINA_TEST_NEWS_SECRET','LUMINA_TEST_AUDIO','LUMINA_TEST_GOOGLE','GOOGLE_CLIENT_ID','GEMINI_API_KEY','LUMINA_MODERATION_MODEL','MODERATION_ADMIN_EMAILS'];
 foreach($data as $k=>$v){if(!in_array($k,$allowed,true)||!is_string($v)||str_contains($v,"\0")||strlen($v)>8192)throw new RuntimeException('Invalid private config field');if(getenv($k)===false&&!putenv($k.'='.$v))throw new RuntimeException('Cannot initialize configuration');}
}
