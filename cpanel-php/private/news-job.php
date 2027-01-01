<?php
declare(strict_types=1);
function lv_news_job_auth():bool{$s=getenv('LUMINA_TEST_NEWS_SECRET')?:'';$h=$_SERVER['HTTP_AUTHORIZATION']??$_SERVER['REDIRECT_HTTP_AUTHORIZATION']??'';return getenv('LUMINA_TEST_NEWS')==='1'&&strlen($s)>=32&&is_string($h)&&hash_equals('Bearer '.$s,$h);}
function lv_news_job_fields(array $a):array{return array_intersect_key($a,array_flip(['id','slug','title','sourceName','sourceUrl','publishedAt','dateLabel','imageUrl','imageAlt','summary','keyPoints','commentaryParagraphs','readingTimeMinutes','wordCount','internalTradition','createdAt','audioReady']));}
function lv_valid_news_record(array $a):bool{
 foreach(['id','slug','title','sourceName','sourceUrl','publishedAt','dateLabel','imageUrl','imageAlt','summary','createdAt','internalTradition']as $k)if(!is_string($a[$k]??null)||strlen($a[$k])>16000)return false;
 if(!preg_match('/^[a-z0-9-]{3,100}$/D',$a['slug'])||!in_array($a['internalTradition'],['neoprotestant','catholic','orthodox'],true)||!str_starts_with($a['sourceUrl'],'https://')||!filter_var($a['sourceUrl'],FILTER_VALIDATE_URL)||!str_starts_with($a['imageUrl'],'/src/assets/images/')&&!str_starts_with($a['imageUrl'],'https://'))return false;
 foreach(['keyPoints','commentaryParagraphs']as $k){if(!is_array($a[$k]??null)||count($a[$k])>30)return false;foreach($a[$k]as $t)if(!is_string($t)||strlen($t)>16000)return false;}
 foreach(['wordCount','readingTimeMinutes']as $k)if(!is_int($a[$k]??null)||$a[$k]<0||$a[$k]>200000)return false;
 return strtotime($a['createdAt'])!==false&&strtotime($a['publishedAt'])!==false&&trim($a['title'])!==''&&trim($a['summary'])!=='';
}
function lv_news_job_route(string $method,string $path,string $root,array $b):?array{
 if(!in_array($path,['/api/internal/news/snapshot','/api/internal/news/publish'],true))return null;if(!lv_news_job_auth())return lv_result(403,['error'=>'Acces neautorizat.']);
 if($method==='GET'&&$path==='/api/internal/news/snapshot'){$db=lv_news($root);$db['articles']=array_map(fn($a)=>array_merge(lv_news_job_fields($a),['comments'=>[]]),$db['articles']);return lv_result(200,$db);}
 if($method==='POST'&&$path==='/api/internal/news/publish'){$fresh=$b['articles']??null;if(!is_array($fresh)||count($fresh)>12)return lv_result(400,['error'=>'Lot invalid.']);foreach($fresh as $a)if(!is_array($a)||!lv_valid_news_record($a))return lv_result(400,['error'=>'Articol invalid.']);
 return lv_mutate($root,'news-db.json',['version'=>1,'articles'=>[],'lastRefreshAt'=>null],function(array &$db)use($fresh){if(!is_array($db['articles']??null))throw new RuntimeException('Invalid news database');$slugs=[];$urls=[];$new=[];foreach($db['articles']as $a){$slugs[$a['slug']]=true;$urls[$a['sourceUrl']]=true;}foreach($fresh as $a){if(isset($slugs[$a['slug']])||isset($urls[$a['sourceUrl']]))continue;$new[]=array_merge(lv_news_job_fields($a),['audioReady'=>false,'comments'=>[]]);$slugs[$a['slug']]=true;$urls[$a['sourceUrl']]=true;}$db['articles']=array_slice(array_merge($new,$db['articles']),0,48);if($new){$db['lastRefreshAt']=lv_now();$db['nextRefreshAt']=gmdate('Y-m-d\TH:i:s\Z',time()+86400);}return lv_result(200,['added'=>count($new),'total'=>count($db['articles'])]);});}
 return lv_result(405,['error'=>'Metodă neacceptată.']);
}
