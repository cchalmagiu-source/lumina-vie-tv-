<?php
declare(strict_types=1);
$root=realpath(getenv('LUMINA_PRIVATE_DIR')?:dirname(__DIR__).'/lumina-private');$doc=realpath(__DIR__);
if($root===false||$doc===false||$root===$doc||str_starts_with($root,$doc.DIRECTORY_SEPARATOR)){http_response_code(503);exit;}
require $root.'/config.php';
try{lv_load_private_config($root);}catch(Throwable){http_response_code(503);exit;}
require $root.'/api-lib.php';require $root.'/seo.php';
header('X-Content-Type-Options: nosniff');
try{$p=$_SERVER['REQUEST_URI']??'/';$path=parse_url($p,PHP_URL_PATH);if($path==='/robots.txt'){header('Content-Type: text/plain; charset=utf-8');echo lv_production()?"User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: https://luminavietv.ro/sitemap.xml\n":"User-agent: *\nDisallow: /\n";exit;}if($path==='/index.html')$p='/';if($path==='/sitemap.xml'){header('Content-Type: application/xml; charset=utf-8');echo lv_sitemap($root);exit;}
 $m=lv_seo_meta($root,$p);if(!lv_production()||$m['noindex'])header('X-Robots-Tag: noindex, nofollow');if(!$m['known'])http_response_code(404);$html=file_get_contents(__DIR__.'/index.html');if($html===false)throw new RuntimeException('Build missing');header('Content-Type: text/html; charset=utf-8');echo lv_seo_inject($html,$m);
}catch(Throwable){http_response_code(503);header('Content-Type: text/plain; charset=utf-8');echo 'Serviciu temporar indisponibil.';}
