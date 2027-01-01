# Preparare migrare Lumina Vie TV

Nu redirecționați domeniul înainte de verificarea completă a unei instanțe de test. Această ramură nu schimbă producția, DNS-ul ori proiectul Android.

## Cerințe platformă

- Node.js >= 22.18, backend Express, FFmpeg (pentru funcția audio), HTTPS.
- Stocare persistentă privată, cu backup și un singur proces care scrie fișierele JSON. Nu folosiți un filesystem efemer sau instanțe paralele pentru această implementare. Setează `LUMINA_DATA_DIR` la volumul persistent, cu permisiuni de citire/scriere ale procesului server. Migrarea datelor reale și confirmarea backupului sunt obligatorii înainte de trecerea pe producție; fișierele din GitHub nu sunt un backup complet al site-ului live.
- Copiați datele sensibile doar printr-un transfer privat autorizat (niciodată în repository): bazele de știri, studii, cereri de rugăciune/mărturii, alerte și datele de autentificare, precum și fișierele audio. Mențineți `SESSION_SECRET` / autentificarea administrativă și configurația Stripe, SMTP și Gemini conform setărilor curente. Nu copiați cheile în frontend sau în Git.
- Configurați URL-ul public, webhook-ul Stripe și OAuth/Google pentru destinația finală. Ferestrele de test folosesc chei de test, fără plăți sau mesaje reale.

## Știri independente de pornirea serverului

Se adaugă `POST /api/internal/news/refresh` cu token separat `NEWS_REFRESH_SECRET` (minim 32 caractere). Configurați în GitHub Actions secretele `LUMINA_NEWS_BASE_URL` și `LUMINA_NEWS_REFRESH_SECRET`; rulați manual și verificați statusul, data, articolele și sursele înainte de activarea programului zilnic. Odată verificat, setați `NEWS_SCHEDULER_MODE=external` pe host pentru a evita rulările duplicate. Programul țintește completarea zilnică, nu publicarea neverificată a unor rezultate din surse indisponibile.

## Verificare înainte de mutarea DNS

1. Accesați `/api/health`, `/api/news`, `/api/bible-studies`, `/api/stripe/config` și pagina publică; nu acceptați pagini HTML cu status 200 ca răspuns API real.
2. Testați Stripe în sandbox, webhook-ul, autentificarea și 2FA în mediul de test, rugăciunea/mărturiile fictive, comentariile, redarea audio și accesul la APK fără a opera cu date reale.
3. Verificați păstrarea datelor după restart, programul zilnic, adresele canonice, sitemap și mobilul. Confirmați că volumul persistent nu este expus prin serverul web.
4. Numai după ce testele și backupul sunt confirmate, schimbați DNS-ul strict pentru site; păstrați emailul și o cale de revenire la Render până la verificarea serviciului nou.

Dockerfile-ul este o bază portabilă pentru un host cu containere și volum persistent; nu reprezintă un deployment efectuat și nu garantează un plan gratuit. Nu porniți o instanță cu taxă fără acordul proprietarului.
