<?php
declare(strict_types=1);
function lv_stripe_mode():string{return lv_production()?'live':'test';}
function lv_stripe_key():?string{$k=trim(getenv('STRIPE_SECRET_KEY')?:'');return lv_feature('CHECKOUT')&&preg_match('/^(sk|rk)_'.lv_stripe_mode().'_[a-zA-Z0-9_]+$/D',$k)?$k:null;}
function lv_stripe_session_id(mixed $id):bool{return is_string($id)&&preg_match('/^cs_'.lv_stripe_mode().'_[a-zA-Z0-9]+$/D',$id)===1;}
function lv_stripe_session_matches(array $s):bool{
 $m=$s['metadata']??[];return is_array($m)&&(($m['project']??'')==='lumina-vie-tv'||lv_production()&&($m['project']??'')===''&&($m['cui']??'')==='55999818'&&($m['organization']??'')==='Asociatia Centru Crestin Halmagiu');
}
function lv_checkout_params(array $b,string $origin):?array{
 $c=is_string($b['currency']??null)?strtolower(trim($b['currency'])):'';$f=$b['frequency']??null;$a=$b['amount']??null;$min=['ron'=>3000,'eur'=>600,'usd'=>700];
 if(!isset($min[$c])||!in_array($f,['once','monthly'],true)||!is_int($a)||$a<$min[$c]||$a>50000000||!preg_match('~^https://[a-z0-9.-]+$~iD',$origin))return null;
 $m=$f==='monthly';$p=['currency'=>$c,'unit_amount'=>$a,'product_data'=>['name'=>$m?'Donație lunară – Lumina Vie TV':'Donație – Lumina Vie TV','description'=>'Susținere pentru Asociația Centru Creștin Hălmagiu']];if($m)$p['recurring']=['interval'=>'month'];
 $r=['mode'=>$m?'subscription':'payment','locale'=>'ro','line_items'=>[['quantity'=>1,'price_data'=>$p]],'metadata'=>['organization'=>'Asociatia Centru Crestin Halmagiu','cui'=>'55999818','frequency'=>$f,'project'=>'lumina-vie-tv'],'success_url'=>$origin.'/doneaza?stripe=success&session_id={CHECKOUT_SESSION_ID}','cancel_url'=>$origin.'/doneaza?stripe=cancel'];if(!$m)$r['submit_type']='donate';return $r;
}
function lv_stripe_signature(string $raw,string $signature,string $secret,?int $now=null):bool{
 if(strlen($raw)>262144||strlen($signature)>4096||!str_starts_with($secret,'whsec_'))return false;$t=null;$v=[];foreach(explode(',',$signature)as $p){[$k,$x]=array_pad(explode('=',trim($p),2),2,'');if($k==='t'){if($t!==null||!ctype_digit($x))return false;$t=(int)$x;}elseif($k==='v1'&&preg_match('/^[a-f0-9]{64}$/D',$x))$v[]=$x;}if($t===null||abs(($now??time())-$t)>300)return false;$e=hash_hmac('sha256',$t.'.'.$raw,$secret);foreach($v as $x)if(hash_equals($e,$x))return true;return false;
}
function lv_stripe_request(string $key,string $method,string $path,array $params=[]):array{
 if(!function_exists('curl_init')||$path!=='/v1/checkout/sessions'&&(!str_starts_with($path,'/v1/checkout/sessions/')||!lv_stripe_session_id(substr($path,strlen('/v1/checkout/sessions/')))))throw new RuntimeException('Invalid Stripe request');
 $c=curl_init('https://api.stripe.com'.$path);curl_setopt_array($c,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_CONNECTTIMEOUT=>8,CURLOPT_TIMEOUT=>25,CURLOPT_HTTPHEADER=>['Authorization: Bearer '.$key,'Content-Type: application/x-www-form-urlencoded']]);if($method==='POST'){curl_setopt($c,CURLOPT_POST,true);curl_setopt($c,CURLOPT_POSTFIELDS,http_build_query($params,'','&',PHP_QUERY_RFC3986));}
 try{$r=curl_exec($c);$s=curl_getinfo($c,CURLINFO_RESPONSE_CODE);if($r===false||$s<200||$s>=300)throw new RuntimeException('Stripe request failed');return json_decode($r,true,512,JSON_THROW_ON_ERROR);}finally{curl_close($c);}
}
function lv_stripe_route(string $method,string $path,string $root,array $b,string $raw):?array{
 if(!in_array($path,['/api/stripe/config','/api/create-checkout-session','/api/checkout-session-status','/api/stripe/webhook'],true))return null;
 $key=lv_stripe_key();$origin=lv_site_origin();$enabled=$key!==null&&function_exists('curl_init')&&preg_match('~^https://[a-z0-9.-]+$~iD',$origin)&&(lv_production()?($origin==='https://luminavietv.ro'):($origin!=='https://luminavietv.ro'));
 if($path==='/api/stripe/config'&&$method==='GET')return lv_result(200,['enabled'=>(bool)$enabled]);if(!$enabled)return lv_result(503,['status'=>'not_configured','verified'=>false,'message'=>'Plata nu este disponibilă în acest mediu.']);
 if($path==='/api/create-checkout-session'&&$method==='POST'){$p=lv_checkout_params($b,$origin);if(!$p)return lv_result(400,['status'=>'error','message'=>'Date invalide.']);if(!lv_rate($root,'checkout',lv_ip(),10,600))return lv_result(429,['status'=>'error']);try{$s=lv_stripe_request($key,'POST','/v1/checkout/sessions',$p);if(!str_starts_with($s['url']??'','https://checkout.stripe.com/'))throw new RuntimeException('Invalid URL');return lv_result(200,['status'=>'redirect_ready','url'=>$s['url']]);}catch(Throwable){return lv_result(502,['status'=>'error','message'=>'Stripe este temporar indisponibil.']);}}
 if($path==='/api/checkout-session-status'&&$method==='GET'){$id=$_GET['session_id']??'';if(!lv_stripe_session_id($id))return lv_result(400,['verified'=>false]);try{$s=lv_stripe_request($key,'GET','/v1/checkout/sessions/'.$id);if(!lv_stripe_session_matches($s))return lv_result(404,['verified'=>false]);return lv_result(200,['verified'=>in_array($s['payment_status']??'', ['paid','no_payment_required'],true),'status'=>$s['status']??null,'paymentStatus'=>$s['payment_status']??null,'amountTotal'=>$s['amount_total']??null,'currency'=>strtoupper($s['currency']??''),'mode'=>$s['mode']??null]);}catch(Throwable){return lv_result(404,['verified'=>false]);}}
 if($path==='/api/stripe/webhook'&&$method==='POST'){if(!lv_stripe_signature($raw,(string)($_SERVER['HTTP_STRIPE_SIGNATURE']??''),getenv('STRIPE_WEBHOOK_SECRET')?:''))return lv_result(400,['error'=>'Semnătură Stripe invalidă.']);try{$e=json_decode($raw,true,512,JSON_THROW_ON_ERROR);if(($e['livemode']??null)!==lv_production())return lv_result(400,['error'=>'Mod Stripe necorespunzător.']);}catch(Throwable){return lv_result(400,['error'=>'Eveniment invalid.']);}return lv_result(200,['received'=>true]);}
 return lv_result(405,['error'=>'Metodă neacceptată.']);
}
