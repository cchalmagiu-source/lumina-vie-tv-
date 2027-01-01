<?php
declare(strict_types=1);
require_once __DIR__.'/storage.php';
require_once __DIR__.'/admin.php';
require_once __DIR__.'/bible-admin.php';
require_once __DIR__.'/stripe.php';
require_once __DIR__.'/news-job.php';
require_once __DIR__.'/media.php';
require_once __DIR__.'/google-comments.php';
function lv_result(int $status, array $body): array { return ['status'=>$status, 'body'=>$body]; }
function lv_read(string $root, string $file, array $default = []): array {
    $allowed = ['news-db.json','bible-studies.json','prayer-testimonies.json','show-cache.json','google-sessions.json','offensive-terms.json'];
    if (!in_array($file, $allowed, true)) throw new RuntimeException('Invalid data identifier');
    $path = $root.'/data/'.$file;
    if (!is_file($path)) return $default;
    if (filesize($path) > 16*1024*1024) throw new RuntimeException('Data too large');
    $content = file_get_contents($path);
    if ($content === false) throw new RuntimeException('Cannot read data');
    $data = json_decode($content, true, 512, JSON_THROW_ON_ERROR);
    if (!is_array($data)) throw new RuntimeException('Invalid data');
    return $data;
}
function lv_article(array $article, string $root): array {
    $keys = ['id','slug','title','sourceName','sourceUrl','publishedAt','dateLabel','imageUrl','imageAlt','summary','keyPoints','commentaryParagraphs','readingTimeMinutes','wordCount'];
    $out = array_intersect_key($article, array_flip($keys));
    $slug = $article['slug'] ?? '';
    if (!is_string($slug) || !preg_match('/^[a-z0-9-]{3,100}$/D',$slug)) throw new RuntimeException('Invalid stored slug');
    $mp3 = is_file($root.'/data/audio/'.$slug.'.mp3');
    $wav = is_file($root.'/data/audio/'.$slug.'.wav');
    $out['audioUrl'] = '/api/news/'.$slug.'/audio?v=2';
    $out['audioReady'] = $mp3 || $wav;
    $out['audioMixed'] = $mp3;
    $out['commentsCount'] = count($article['comments'] ?? []);
    return $out;
}
function lv_news(string $root): array {
    $db = lv_read($root,'news-db.json',['articles'=>[],'lastRefreshAt'=>null,'nextRefreshAt'=>null]);
    if (!is_array($db['articles'] ?? null)) throw new RuntimeException('Invalid articles');
    return $db;
}
function lv_bible_categories(): array {
    return [
        ['id'=>'viata-si-invataturile-lui-isus','label'=>'Viața și învățăturile lui Isus','description'=>'Studii dedicate persoanei Domnului Isus Hristos, Evangheliilor și mesajului Său.'],
        ['id'=>'vechiul-si-noul-testament','label'=>'Vechiul și Noul Testament','description'=>'Explicații sistematice din cărțile Sfintei Scripturi pentru o înțelegere clară a Bibliei.'],
        ['id'=>'familie-si-viata-crestina','label'=>'Familie și viață creștină','description'=>'Principii biblice practice pentru căsătorie, familie și trăirea credinței zi de zi.']
    ];
}
function lv_route(string $method, ?string $path, string $root,array $body=[],string $raw=''): array {
    if (!is_string($path) || strlen($path)>256) return lv_result(400,['error'=>'Cale invalidă.']);
    if ($path==='/api/health' && $method==='GET') return lv_result(200,['ok'=>true,'mode'=>lv_production()?'production':'staging-test-only','readyForProduction'=>lv_production()]);
    if ($method==='GET' && $path==='/api/news') {
        $db=lv_news($root); $items=array_slice($db['articles'],0,24);
        $articles=array_map(fn($a)=>lv_article($a,$root),$items);
        return lv_result(200,['articles'=>$articles,'status'=>$articles?'ready':'needs_api_key','lastRefreshAt'=>$db['lastRefreshAt']??null,'nextRefreshAt'=>$db['nextRefreshAt']??null,'isRefreshing'=>false,'googleAuthEnabled'=>lv_google_config($root)!==null,'googleClientId'=>lv_google_config($root)??'']);
    }
    if ($method==='GET' && preg_match('~^/api/news/([a-z0-9-]{3,100})$~D',$path,$m)) {
        foreach(lv_news($root)['articles'] as $article) if (($article['slug']??'')===$m[1]) {
            $detail=lv_article($article,$root);
            $allowed=['id','authorName','authorPicture','text','createdAt','createdAtRo'];
            $detail['comments']=array_map(fn($c)=>array_intersect_key($c,array_flip($allowed)),array_slice($article['comments']??[],0,100));
            return lv_result(200,['article'=>$detail,'googleAuthEnabled'=>lv_google_config($root)!==null,'googleClientId'=>lv_google_config($root)??'']);
        }
        return lv_result(404,['error'=>'Articolul nu a fost găsit.']);
    }
    if ($method==='GET' && $path==='/api/bible-studies') {
        $db=lv_read($root,'bible-studies.json',['items'=>[],'updatedAt'=>null]);
        $items=array_values(array_filter($db['items']??[],fn($x)=>($x['published']??false)===true&&($x['licenseVerified']??false)===true));
        $fields=['id','titleRo','descriptionRo','author','categoryId','sourceName','originalUrl','thumbnailUrl','embedUrl','embedAllowed','licenseName','licenseUrl','licenseVerified','published','featuredOnHome','languageNote','createdAt','updatedAt','publishedAt'];
        $items=array_map(fn($i)=>array_intersect_key($i,array_flip($fields)),$items);
        $featured=array_slice(array_values(array_filter($items,fn($i)=>($i['featuredOnHome']??false)===true)),0,3);
        return lv_result(200,['categories'=>lv_bible_categories(),'items'=>$items,'featured'=>$featured,'updatedAt'=>$db['updatedAt']??null]);
    }
    if ($method==='GET' && $path==='/api/prayer-testimonies/public') {
        $db=lv_read($root,'prayer-testimonies.json',['items'=>[],'updatedAt'=>null]);$items=[];
        foreach($db['items']??[] as $i) {
            if (($i['type']??'')!=='testimony'||($i['status']??'')!=='approved'||($i['isPrivate']??true)!==false) continue;
            $items[]=['id'=>$i['id'],'displayName'=>($i['anonymous']??true)?'Anonim':($i['displayName']??'Anonim'),'title'=>$i['title'],'message'=>$i['message'],'publishedAt'=>$i['approvedAt']??$i['updatedAt']??null];
        }
        return lv_result(200,['items'=>$items,'updatedAt'=>$db['updatedAt']??null]);
    }
    $google=lv_google_route($method,$path,$root,$body);if($google!==null)return $google;
    $show=lv_show_route($method,$path,$root);if($show!==null)return $show;
    if($method==='POST'&&preg_match('~^/api/internal/news/audio/([a-z0-9-]{3,100})\.(mp3|wav)$~D',$path,$m))return lv_audio_upload($root,$m[1],$m[2],$raw);
    $job=lv_news_job_route($method,$path,$root,$body);if($job!==null)return $job;
    $stripe=lv_stripe_route($method,$path,$root,$body,$raw);if($stripe!==null)return $stripe;
    $admin=lv_admin_route($method,$path,$root,$body);if($admin!==null)return $admin;
    $studies=lv_study_route($method,$path,$root,$body);if($studies!==null)return $studies;
    $submission=lv_admin_submission_route($method,$path,$root,$body);if($submission!==null)return $submission;
    if($method==='POST'&&$path==='/api/prayer-testimonies'&&lv_feature('WRITES'))return lv_submit($root,$body);
    if ($method==='GET' && $path==='/api/stripe/config') return lv_result(200,['enabled'=>false]);
    if ($method==='GET' && $path==='/api/admin/status') return lv_result(200,['configured'=>false,'mode'=>'locked','totpConfigured'=>false,'registrationClosed'=>true,'authenticated'=>false]);
    if (str_starts_with($path,'/api/admin/setup')) return lv_result(403,['error'=>'Înregistrarea administratorilor nu este disponibilă.']);
    if (str_starts_with($path,'/api/admin/')) return lv_result(401,['error'=>'Autentificare de administrator necesară.']);
    if ($method!=='GET'||$path==='/api/checkout-session-status'||preg_match('~^/api/news/[a-z0-9-]+/audio$~D',$path)||str_starts_with($path,'/api/shows/')) return lv_result(503,['error'=>'Funcționalitate în curs de migrare.']);
    return lv_result(404,['error'=>'Endpoint inexistent.']);
}
