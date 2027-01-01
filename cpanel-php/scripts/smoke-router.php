<?php
declare(strict_types=1);
// CI-only equivalent of the staging .htaccess. Never ship this router publicly.
$doc=realpath($_SERVER['DOCUMENT_ROOT']);$p=parse_url($_SERVER['REQUEST_URI']??'/',PHP_URL_PATH);
if(!is_string($p)||$doc===false){http_response_code(400);exit;}
if(str_starts_with($p,'/api/')){require $doc.'/api.php';return true;}
if(in_array($p,['/sitemap.xml','/robots.txt','/index.html','/'],true)){require $doc.'/site.php';return true;}
$file=realpath($doc.$p);if($file!==false&&str_starts_with($file,$doc.DIRECTORY_SEPARATOR)&&is_file($file)&&!str_ends_with($file,'.php')&&!str_starts_with(basename($file),'.'))return false;
require $doc.'/site.php';return true;
