<?php
declare(strict_types=1);
require dirname(__DIR__).'/private/api-lib.php';
function legacyCheck(bool $ok,string $label):void{if(!$ok)throw new RuntimeException($label);echo "OK ".$label."\n";}
$root=sys_get_temp_dir().'/lv-legacy-'.bin2hex(random_bytes(6));mkdir($root.'/data',0700,true);
try{
 $salt='0123456789abcdef0123456789abcdef';$hash='15188fb4091b5fe43038d5764454e088bc7892fb22d16a53f2adaa9848862c80f5a3a9c75548f14be8cc2bfdf8c0db2886ed7a7fcc42966e9d5c5bf8a2ad53a9';
 legacyCheck(lv_legacy_scrypt('synthetic-password',$salt,$hash),'Native PHP scrypt matches Node.js synthetic vector');legacyCheck(!lv_legacy_scrypt('wrong',$salt,$hash),'Wrong password rejected');
 $totp='JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';$nowStep=intdiv(time(),30);$auth=['version'=>2,'username'=>'synthetic-admin','passwordSalt'=>$salt,'passwordHash'=>$hash,'totpSecret'=>$totp,'lastUsedTotpStep'=>$nowStep,'recoveryCodes'=>[['salt'=>str_repeat('a',32),'hash'=>'21d9eaad7b207d9d403a985b5fec2b82be414215f3b41d7352086c9f8f21a65d077d0a0f4d1b2679a4b6117934d9033165da293eab52476ae23b9f57eef03204','used'=>false],['salt'=>str_repeat('b',32),'hash'=>'55f8f67f90df1934d873d630759df13f6489a3db3218ad727cc0edd1dcdae56a90d03ba04f73ddd3feabb6b0b464cdcf4b5b2250dbff6267113bc49aa449d95a','used'=>true]]];
 file_put_contents($root.'/data/admin-auth.json',json_encode($auth));putenv('LUMINA_TEST_ADMIN=1');putenv('LUMINA_TEST_LEGACY_ADMIN=1');$_SERVER['REMOTE_ADDR']='192.0.2.1';
 legacyCheck(lv_route('GET','/api/admin/status',$root)['body']['mode']==='claimed','Existing admin record recognized');
 $login=fn()=>lv_route('POST','/api/admin/login',$root,['username'=>'synthetic-admin','password'=>'synthetic-password']);$a=$login();legacyCheck($a['status']===200,'Existing password accepted');
 legacyCheck(lv_route('POST','/api/admin/verify-2fa',$root,['mfaToken'=>$a['body']['mfaToken'],'code'=>lv_totp($totp,$nowStep)])['status']===401,'Existing TOTP replay state preserved');
 legacyCheck(lv_route('POST','/api/admin/verify-2fa',$root,['mfaToken'=>$a['body']['mfaToken'],'code'=>'USED-1234','useRecoveryCode'=>true])['status']===401,'Previously used recovery code refused');
 $m=lv_route('POST','/api/admin/verify-2fa',$root,['mfaToken'=>$a['body']['mfaToken'],'code'=>'ABCD-1234','useRecoveryCode'=>true]);legacyCheck($m['status']===200&&$m['body']['method']==='recovery'&&$m['body']['remainingRecoveryCodes']===0,'Imported unused recovery code consumed');
 $a2=$login();legacyCheck(lv_route('POST','/api/admin/verify-2fa',$root,['mfaToken'=>$a2['body']['mfaToken'],'code'=>'ABCD1234','useRecoveryCode'=>true])['status']===401,'Recovery code replay refused');
}finally{foreach(glob($root.'/data/*')?:[]as $file)unlink($file);rmdir($root.'/data');rmdir($root);}
