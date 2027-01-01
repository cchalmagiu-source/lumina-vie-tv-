<?php
declare(strict_types=1);
require dirname(__DIR__).'/private/api-lib.php';
function ensure(bool $value,string $label):void{if(!$value)throw new RuntimeException($label);echo "OK ".$label."\n";}
$root=sys_get_temp_dir().'/lv-test-'.bin2hex(random_bytes(6));mkdir($root.'/data',0700,true);
try{
 ensure(lv_checkout_params(['currency'=>'ron','frequency'=>'once','amount'=>3000],'https://test.example.invalid')['mode']==='payment','Stripe one-time amount');
 ensure(lv_checkout_params(['currency'=>'eur','frequency'=>'monthly','amount'=>600],'https://test.example.invalid')['mode']==='subscription','Stripe monthly amount');
 ensure(lv_checkout_params(['currency'=>'ron','frequency'=>'once','amount'=>2999],'https://test.example.invalid')===null,'Below minimum rejected');
 $raw='{"livemode":false}';$now=time();$secret='whsec_dummy';$sig='t='.$now.',v1='.hash_hmac('sha256',$now.'.'.$raw,$secret);
 ensure(lv_stripe_signature($raw,$sig,$secret,$now),'Signature accepted');ensure(!lv_stripe_signature($raw.' ',$sig,$secret,$now),'Tampered rejected');ensure(!lv_stripe_signature($raw,$sig,$secret,$now+301),'Stale rejected');
 putenv('LUMINA_TEST_WRITES=1');$_SERVER['REMOTE_ADDR']='192.0.2.1';
 $pr=['type'=>'prayer','privacyConsent'=>true,'anonymous'=>true,'displayName'=>'Private user','title'=>'Test prayer','message'=>'Only synthetic text in local test.','contactEmail'=>'dummy@example.invalid'];
 ensure(lv_route('POST','/api/prayer-testimonies',$root,array_replace($pr,['privacyConsent'=>false]))['status']===400,'Missing consent');
 $r=lv_route('POST','/api/prayer-testimonies',$root,$pr);ensure($r['status']===201,'Private prayer');$id=$r['body']['id'];
 $r=lv_route('POST','/api/prayer-testimonies',$root,array_replace($pr,['type'=>'testimony']));ensure($r['status']===201,'Pending testimony');$tid=$r['body']['id'];
 ensure(count(lv_route('GET','/api/prayer-testimonies/public',$root)['body']['items'])===0,'No unapproved publication');
 ensure(lv_route('GET','/api/admin/prayer-testimonies',$root)['status']===401,'Protected records');
 $pw='synthetic-testing-only';$totp='JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';
 putenv('LUMINA_TEST_ADMIN=1');putenv('LUMINA_ADMIN_USERNAME=test-admin');putenv('LUMINA_ADMIN_PASSWORD_HASH='.password_hash($pw,PASSWORD_BCRYPT));putenv('LUMINA_ADMIN_TOTP_SECRET='.$totp);
 ensure(lv_route('POST','/api/admin/login',$root,['username'=>'test-admin','password'=>'wrong'])['status']===401,'Wrong password');
 $login=lv_route('POST','/api/admin/login',$root,['username'=>'test-admin','password'=>$pw]);ensure($login['status']===200&&$login['body']['requiresTwoFactor']===true,'MFA required');
 $_SERVER['HTTP_AUTHORIZATION']='Bearer '.$login['body']['mfaToken'];ensure(lv_route('GET','/api/admin/prayer-testimonies',$root)['status']===401,'MFA challenge not session');
 $code=lv_totp($totp,intdiv(time(),30));$mfa=lv_route('POST','/api/admin/verify-2fa',$root,['mfaToken'=>$login['body']['mfaToken'],'code'=>$code]);ensure($mfa['status']===200,'TOTP accepted');
 $_SERVER['HTTP_AUTHORIZATION']='Bearer '.$mfa['body']['token'];ensure(lv_route('GET','/api/admin/prayer-testimonies',$root)['body']['counts']['total']===2,'Authorized private list');
 ensure(lv_route('PATCH','/api/admin/prayer-testimonies/'.$id,$root,['status'=>'approved'])['status']===400,'Prayer publication impossible');
 ensure(lv_route('PATCH','/api/admin/prayer-testimonies/'.$tid,$root,['status'=>'approved','anonymous'=>false,'displayName'=>'Reveal name'])['status']===200,'Testimony approved');
 $public=lv_route('GET','/api/prayer-testimonies/public',$root)['body']['items'];ensure(count($public)===1&&$public[0]['displayName']==='Anonim'&&!str_contains(json_encode($public),'dummy@example.invalid'),'Private contact not exposed');
 $study=['titleRo'=>'Studiu de test','descriptionRo'=>'Descriere sintetică pentru verificare.','author'=>'Test','categoryId'=>'viata-si-invataturile-lui-isus','originalUrl'=>'https://bibletalk.tv/life-of-jesus','embedUrl'=>'https://youtu.be/abcdefghijk','embedAllowed'=>true,'published'=>true,'licenseVerified'=>false];
 ensure(lv_route('POST','/api/admin/bible-studies',$root,$study)['status']===400,'Unverified license cannot publish');
 $study['licenseVerified']=true;ensure(lv_route('POST','/api/admin/bible-studies',$root,array_replace($study,['originalUrl'=>'https://bibletalk.tv.evil.invalid/x']))['status']===400,'Spoofed study source rejected');
 ensure(lv_route('POST','/api/admin/bible-studies',$root,array_replace($study,['embedUrl'=>'https://evil.invalid/x']))['status']===400,'Untrusted embed rejected');
 $sr=lv_route('POST','/api/admin/bible-studies',$root,$study);ensure($sr['status']===201&&$sr['body']['item']['embedUrl']==='https://www.youtube.com/embed/abcdefghijk','Study created with normalized embed');$sid=$sr['body']['item']['id'];
 ensure(count(lv_route('GET','/api/bible-studies',$root)['body']['items'])===1,'Verified study visible');
 ensure(lv_route('PATCH','/api/admin/bible-studies/'.$sid,$root,['published'=>false])['status']===200&&count(lv_route('GET','/api/bible-studies',$root)['body']['items'])===0,'Unpublished study hidden');
 ensure(lv_route('DELETE','/api/admin/bible-studies/'.$sid,$root)['status']===200,'Study deletion');
 $login2=lv_route('POST','/api/admin/login',$root,['username'=>'test-admin','password'=>$pw]);ensure(lv_route('POST','/api/admin/verify-2fa',$root,['mfaToken'=>$login2['body']['mfaToken'],'code'=>$code])['status']===401,'TOTP replay denied');
 ensure(lv_route('POST','/api/admin/logout',$root)['status']===200,'Logout');ensure(lv_route('GET','/api/admin/prayer-testimonies',$root)['status']===401,'Token revoked');
 putenv('LUMINA_TEST_NEWS=1');putenv('LUMINA_TEST_NEWS_SECRET='.str_repeat('t',40));ensure(lv_route('GET','/api/internal/news/snapshot',$root)['status']===403,'Only scheduler can publish');
 $_SERVER['HTTP_AUTHORIZATION']='Bearer '.str_repeat('t',40);
 $n=['id'=>'test-1','slug'=>'synthetic-article','title'=>'Test article','sourceName'=>'Synthetic source','sourceUrl'=>'https://example.invalid/synthetic','publishedAt'=>lv_now(),'dateLabel'=>'Test','imageUrl'=>'/src/assets/images/test.jpg','imageAlt'=>'Test','summary'=>'Only synthetic text.','keyPoints'=>['Test'],'commentaryParagraphs'=>['Test'],'readingTimeMinutes'=>1,'wordCount'=>20,'internalTradition'=>'neoprotestant','createdAt'=>lv_now(),'comments'=>[['text'=>'Injected']]];
 ensure(lv_route('POST','/api/internal/news/publish',$root,['articles'=>[$n]])['body']['added']===1,'News persisted');
 ensure(lv_route('POST','/api/internal/news/publish',$root,['articles'=>[$n]])['body']['added']===0,'No duplicates');
 $feed=lv_route('GET','/api/news',$root)['body']['articles'];ensure(count($feed)===1&&!array_key_exists('internalTradition',$feed[0])&&$feed[0]['commentsCount']===0,'Public news privacy');
 ensure(lv_route('GET','/api/health',$root)['body']['readyForProduction']===false,'Production locked');
}finally{foreach(glob($root.'/data/*')?:[]as $file)unlink($file);rmdir($root.'/data');rmdir($root);}
