<?php
declare(strict_types=1);
function lv_study_https(mixed $v,?array $hosts=null,int $max=500):?array{
 if(!is_string($v)||strlen($v)>$max||!filter_var($v,FILTER_VALIDATE_URL))return null;$u=parse_url($v);
 if(!is_array($u)||strtolower($u['scheme']??'')!=='https'||isset($u['user'])||isset($u['pass'])||isset($u['port'])&&$u['port']!==443)return null;
 if($hosts!==null&&!in_array(strtolower($u['host']??''),$hosts,true))return null;return $u;
}
function lv_study_embed(mixed $v):?string{
 if($v==='')return '';if(!$u=lv_study_https($v,['youtube.com','www.youtube.com','m.youtube.com','youtu.be','www.youtube-nocookie.com','player.vimeo.com','vimeo.com']))return null;
 $host=strtolower($u['host']);$path=$u['path']??'';parse_str($u['query']??'',$q);$id=null;$list=null;
 if($host==='youtu.be'&&preg_match('~^/([A-Za-z0-9_-]{11})/?$~D',$path,$m))$id=$m[1];
 elseif(in_array($host,['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'],true)){
  if(preg_match('~^/embed/([A-Za-z0-9_-]{11})$~D',$path,$m))$id=$m[1];
  elseif($path==='/watch'&&is_string($q['v']??null)&&preg_match('/^[A-Za-z0-9_-]{11}$/D',$q['v']))$id=$q['v'];
  elseif(in_array($path,['/playlist','/embed/videoseries'],true)&&is_string($q['list']??null)&&preg_match('/^[A-Za-z0-9_-]{10,64}$/D',$q['list']))$list=$q['list'];
 }elseif(($host==='player.vimeo.com'&&preg_match('~^/video/([0-9]{1,20})$~D',$path,$m))||($host==='vimeo.com'&&preg_match('~^/([0-9]{1,20})$~D',$path,$m)))return 'https://player.vimeo.com/video/'.$m[1];
 if($id!==null)return 'https://www.youtube.com/embed/'.$id;if($list!==null)return 'https://www.youtube.com/embed/videoseries?list='.$list;return null;
}
function lv_studies_admin_data(array $db):array{
 $items=$db['items']??[];$pub=array_filter($items,fn($i)=>($i['published']??false)===true&&($i['licenseVerified']??false)===true);
 return ['categories'=>lv_bible_categories(),'items'=>$items,'stats'=>['total'=>count($items),'published'=>count($pub),'featuredOnHome'=>count(array_filter($pub,fn($i)=>($i['featuredOnHome']??false)===true)),'maxHomeFeatured'=>3,'publishedLast7Days'=>count(array_filter($pub,fn($i)=>strtotime($i['publishedAt']??'')>=time()-604800)),'weeklyRecommendation'=>'Recomandare editorială: publică maximum 1 material nou pe săptămână, după verificarea individuală a licenței.'],'updatedAt'=>$db['updatedAt']??null];
}
function lv_study_route(string $method,string $path,string $root,array $b):?array{
 if(!preg_match('~^/api/admin/bible-studies(?:/([a-z0-9-]{1,100}))?$~Di',$path,$m))return null;
 if(!lv_admin_authorized($root))return lv_result(401,['error'=>'Autentificare necesară.']);
 $id=$m[1]??null;if($method==='GET'&&$id===null)return lv_result(200,lv_studies_admin_data(lv_read($root,'bible-studies.json',['items'=>[]])));
 if(!($method==='POST'&&$id===null)&&!($id!==null&&in_array($method,['PATCH','DELETE'],true)))return lv_result(405,['error'=>'Metodă neacceptată.']);
 return lv_mutate($root,'bible-studies.json',['version'=>1,'items'=>[]],function(array &$db)use($method,$id,$b){
  if(!is_array($db['items']??null))throw new RuntimeException('Invalid study data');$idx=null;$old=[];if($id!==null){foreach($db['items'] as $n=>$i)if(($i['id']??null)===$id){$idx=$n;$old=$i;break;}if($idx===null)return lv_result(404,['error'=>'Materialul nu a fost găsit.']);}
  if($method==='DELETE'){array_splice($db['items'],$idx,1);$db['updatedAt']=lv_now();return lv_result(200,['ok'=>true,'data'=>lv_studies_admin_data($db)]);}
  $v=array_replace($old,$b);$title=lv_str($v['titleRo']??'',161);$desc=lv_str($v['descriptionRo']??'',501,true);$cat=$v['categoryId']??'';
  if(preg_match_all('/./us',$title)<3||preg_match_all('/./us',$title)>160||preg_match_all('/./us',$desc)<10||preg_match_all('/./us',$desc)>500||!in_array($cat,array_column(lv_bible_categories(),'id'),true))return lv_result(400,['error'=>'Titlu, descriere sau categorie invalidă.']);
  $original=$v['originalUrl']??'';$thumb=$v['thumbnailUrl']??'';$embed=lv_study_embed($v['embedUrl']??'');$license=$v['licenseUrl']??'https://creativecommons.org/licenses/by-nc-sa/4.0/';if($license==='')$license='https://creativecommons.org/licenses/by-nc-sa/4.0/';
  if(!lv_study_https($original,['bibletalk.tv','www.bibletalk.tv'])||$embed===null||!lv_study_https($license,['creativecommons.org','bibletalk.tv','www.bibletalk.tv'],300)||!is_string($thumb)||($thumb!==''&&!preg_match('~^/src/assets/[a-zA-Z0-9_./-]+$~D',$thumb)&&!lv_study_https($thumb))||str_contains($thumb,'..'))return lv_result(400,['error'=>'Sursa, imaginea, licența sau playerul nu este valid.']);
  $published=($v['published']??false)===true;$verified=($v['licenseVerified']??false)===true;$featured=$published&&($v['featuredOnHome']??false)===true;
  if($published&&!$verified)return lv_result(400,['error'=>'Confirmă licența înainte de publicare.']);
  if($featured&&count(array_filter($db['items'],fn($i)=>($i['id']??null)!==$id&&($i['featuredOnHome']??false)===true))>=3)return lv_result(400,['error'=>'Maximum 3 materiale pe pagina principală.']);
  $now=lv_now();$item=['id'=>$id??'bt-'.bin2hex(random_bytes(12)),'titleRo'=>$title,'descriptionRo'=>$desc,'author'=>lv_str($v['author']??'',100),'categoryId'=>$cat,'sourceName'=>'BibleTalk.tv','originalUrl'=>$original,'thumbnailUrl'=>$thumb?:'/src/assets/images/news_bible_study_1798273689700.jpg','embedUrl'=>$embed,'embedAllowed'=>$embed!==''&&($v['embedAllowed']??false)===true,'licenseName'=>lv_str($v['licenseName']??'',80)?:'CC BY-NC-SA 4.0','licenseUrl'=>$license,'licenseVerified'=>$verified,'published'=>$published,'featuredOnHome'=>$featured,'languageNote'=>lv_str($v['languageNote']??'',120)?:'Lecții video în limba engleză · sursă oficială BibleTalk.tv','createdAt'=>$old['createdAt']??$now,'updatedAt'=>$now,'publishedAt'=>$published?($old['publishedAt']??$now):null];
  if($idx===null)array_unshift($db['items'],$item);else $db['items'][$idx]=$item;$db['updatedAt']=$now;return lv_result($idx===null?201:200,['item'=>$item,'data'=>lv_studies_admin_data($db)]);
 });
}
