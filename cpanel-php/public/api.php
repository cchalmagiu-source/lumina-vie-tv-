<?php
declare(strict_types=1);
// Stage 1 of PHP port. Files containing data and secrets must be outside DocumentRoot.
$privateDirectory = getenv('LUMINA_PRIVATE_DIR') ?: dirname(__DIR__).'/lumina-private';
$root = realpath($privateDirectory);
$doc = realpath(__DIR__);
if ($root === false || $doc === false || $root === $doc || str_starts_with($root, $doc.DIRECTORY_SEPARATOR)) {
    http_response_code(503); header('Content-Type: application/json'); echo '{"error":"Private storage not configured."}'; exit;
}
require $root.'/config.php';
try{lv_load_private_config($root);}catch(Throwable){http_response_code(503);exit;}
require $root.'/api-lib.php';
try {
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/api/health', PHP_URL_PATH);
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    header('X-Content-Type-Options: nosniff');
    if(is_string($path)&&lv_media_response($method,$path,$root))exit;
    $raw='';$body=[];
    if(in_array($method,['POST','PUT','PATCH'],true)){
        $audio=is_string($path)&&preg_match('~^/api/internal/news/audio/[a-z0-9-]{3,100}\.(mp3|wav)$~D',$path);
        if($audio&&(!lv_news_job_auth()||getenv('LUMINA_TEST_AUDIO')!=='1')){http_response_code(403);exit;}
        $limit=$audio?32*1024*1024:(in_array($path,['/api/stripe/webhook','/api/internal/news/publish'],true)?262144:32768);
        $raw=file_get_contents('php://input',false,null,0,$limit+1);if($raw===false||strlen($raw)>$limit){http_response_code(413);exit;}
        if(!$audio&&$path!=='/api/stripe/webhook'&&$raw!==''){try{$body=json_decode($raw,true,64,JSON_THROW_ON_ERROR);if(!is_array($body))throw new RuntimeException('Invalid JSON');}catch(Throwable){http_response_code(400);exit;}}
    }
    $response = lv_route($method, $path, $root,$body,$raw);
    http_response_code($response['status']);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($response['body'], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
} catch (Throwable $error) {
    error_log('Lumina PHP request failed: '.get_class($error));
    http_response_code(503); header('Content-Type: application/json; charset=utf-8'); echo '{"error":"Serviciu temporar indisponibil."}';
}
