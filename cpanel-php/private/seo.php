<?php
declare(strict_types=1);
function lv_html(string $value):string{return htmlspecialchars($value,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function lv_seo_map(string $root):array{
 $file=$root.'/data/seo-routes.json';if(!is_file($file)||filesize($file)>262144)throw new RuntimeException('SEO routes missing');$map=json_decode(file_get_contents($file),true,64,JSON_THROW_ON_ERROR);if(!is_array($map)||!isset($map['/']))throw new RuntimeException('Invalid SEO routes');return $map;
}
function lv_seo_meta(string $root,string $request):array{
 $p=parse_url($request,PHP_URL_PATH);$p=is_string($p)?(rtrim($p,'/')?:'/'):'/';$map=lv_seo_map($root);$origin='https://luminavietv.ro';$default=$origin.'/og-lumina-vie-tv.jpg';$known=isset($map[$p]);$meta=$map[$p]??$map['/'];
 if(!$known&&preg_match('~^/stiri/([a-z0-9-]{3,100})$~D',$p,$m)){foreach(lv_news($root)['articles']as $a)if(($a['slug']??'')===$m[1]){$known=true;$image=$a['imageUrl']??'';$meta=['title'=>lv_str($a['title']??'',180).' – Știri | Lumina Vie TV','description'=>lv_str($a['summary']??$a['title']??'',160),'ogType'=>'article','imageUrl'=>lv_study_https($image)?$image:$default];break;}}
 return ['title'=>$meta['title'],'description'=>$meta['description'],'canonicalUrl'=>$origin.($known?$p:'/'),'ogType'=>$meta['ogType']??'website','imageUrl'=>$meta['imageUrl']??$default,'known'=>$known,'noindex'=>!$known||($meta['noindex']??false)===true];
}
function lv_seo_inject(string $html,array $m):string{
 $dict=['<title>'=>'<title>'.lv_html($m['title']).'</title>'];$html=preg_replace_callback('~<title>[\s\S]*?</title>~i',fn()=>$dict['<title>'],$html,1);
 $robots=lv_production()&&!($m['noindex']??true)?'index, follow':'noindex, nofollow';
 $values=['name'=>['description'=>$m['description'],'robots'=>$robots,'googlebot'=>$robots,'twitter:title'=>$m['title'],'twitter:description'=>$m['description'],'twitter:image'=>$m['imageUrl']],'property'=>['og:type'=>$m['ogType'],'og:title'=>$m['title'],'og:description'=>$m['description'],'og:url'=>$m['canonicalUrl'],'og:image'=>$m['imageUrl']]];
 foreach($values as $attr=>$pairs)foreach($pairs as $k=>$v){$tag='<meta '.$attr.'="'.$k.'" content="'.lv_html($v).'" />';$pattern='~<meta\s+'.$attr.'="'.preg_quote($k,'~').'"\s+content="[^"]*"\s*/?>~i';$html=preg_replace_callback($pattern,fn()=>$tag,$html,1);}
 $html=preg_replace_callback('~<link\s+rel="canonical"\s+href="[^"]*"\s*/?>~i',fn()=>'<link rel="canonical" href="'.lv_html($m['canonicalUrl']).'" />',$html,1);return $html;
}
function lv_sitemap(string $root):string{
 $origin='https://luminavietv.ro';$xml=['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];
 foreach(lv_seo_map($root)as $p=>$m){if(($m['noindex']??false)===true||!preg_match('~^/[a-z0-9/-]*$~D',$p))continue;$xml[]='<url><loc>'.lv_html($origin.$p).'</loc></url>';}
 foreach(array_slice(lv_news($root)['articles'],0,50) as $a){$slug=$a['slug']??'';if(!is_string($slug)||!preg_match('/^[a-z0-9-]{3,100}$/D',$slug))continue;$last=strtotime($a['publishedAt']??'');$xml[]='<url><loc>'.$origin.'/stiri/'.$slug.'</loc>'.($last!==false?'<lastmod>'.gmdate('Y-m-d',$last).'</lastmod>':'').'</url>';}
 return implode("\n",array_merge($xml,['</urlset>','']));
}
