<?php
declare(strict_types=1);
require dirname(__DIR__).'/private/api-lib.php';
$root=sys_get_temp_dir().'/lumina-php-test-'.bin2hex(random_bytes(6));
if (!mkdir($root.'/data',0700,true)) throw new RuntimeException('Cannot create test folder');
foreach(['news-db.json','bible-studies.json'] as $name) copy(dirname(__DIR__,2).'/data/'.$name,$root.'/data/'.$name);
file_put_contents($root.'/data/prayer-testimonies.json',json_encode(['items'=>[
    ['id'=>'private-test','type'=>'prayer','status'=>'private_received','isPrivate'=>true,'contactEmail'=>'dummy@example.invalid','message'=>'private test'],
    ['id'=>'public-test','type'=>'testimony','status'=>'approved','isPrivate'=>false,'anonymous'=>true,'displayName'=>'Do not expose','title'=>'Test','message'=>'Example public','contactEmail'=>'dummy@example.invalid'],
]]));
function check(bool $value,string $message):void {if(!$value)throw new RuntimeException($message);}
try {
    $health=lv_route('GET','/api/health',$root); check($health['status']===200&&$health['body']['readyForProduction']===false,'Stage protection');
    $news=lv_route('GET','/api/news',$root);check($news['status']===200&&count($news['body']['articles'])===12,'News');
    check(!str_contains(json_encode($news),'internalTradition'),'Private news field');
    check(count(lv_route('GET','/api/bible-studies',$root)['body']['items'])===6,'Studies');
    $public=lv_route('GET','/api/prayer-testimonies/public',$root)['body']['items'];check(count($public)===1&&$public[0]['displayName']==='Anonim'&&!str_contains(json_encode($public),'dummy@example.invalid'),'Privacy');
    check(lv_route('GET','/api/stripe/config',$root)['body']['enabled']===false,'Stripe disabled');
    check(lv_route('POST','/api/create-checkout-session',$root)['status']===503,'No payment request');
    check(lv_route('GET','/api/admin/bible-studies',$root)['status']===401,'Protected admin');
    check(lv_route('GET','/api/admin/setup',$root)['status']===403,'Registration closed');
    echo "PHP stage 1: 9 checks passed. Not production-ready.\n";
} finally {foreach(glob($root.'/data/*')?:[] as $file)unlink($file);rmdir($root.'/data');rmdir($root);}
