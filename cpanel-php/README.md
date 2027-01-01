# Portare către cPanel – Etapa 1 (staging, NU producție)

Pachetele BusinessWEB oferă PHP, Cron Jobs, Git și fișiere persistente, nu Node.js. Interfața React rămâne în AI Studio. `npm run build` și `node cpanel-php/scripts/package-stage.mjs` construiesc un pachet de test cu `public_html/` separat de `lumina-private/` (acesta din urmă trebuie să fie în afara rădăcinii web). Nu folosiți date reale în build/test.

Implementat în această etapă: rutele de citire știri/listă/detalii, studii biblice, mărturii aprobate (fără date de contact), stare Stripe dezactivată, stare de administrare blocată, rută health, navigare SPA și protecție de indexare. Nu publică nimic, nu trimite mesaje și nu activează checkout. **Nu redirecționați domeniul.**

De finalizat înainte de producție: paritate Stripe completă și webhook semnat; autentificare Google și administrare 2FA (migrarea securizată a parolelor, revocarea sesiunilor, rate-limiting persistent); formulare și moderare; cron + generare și lectură audio (fără a presupune FFmpeg disponibil); YouTube feed; SEO per rută și sitemap dinamic; backup/restore și teste de securitate/producție. Trebuie verificate în cPanel extensiile PHP reale și limitele de execuție. Codul Node actual rămâne neatinse în ramura principală. După paritate, GitHub Actions va compila interfața la fiecare sincronizare AI Studio și va publica printr-un cont cu acces limitat, niciodată transferând secrete sau suprascriind stocarea privată.

## Sincronizare AI Studio

Workflow-ul `package-cpanel-stage.yml` compilează interfața la fiecare push relevant în `migration/always-on-ready`, execută testele PHP și păstrează arhiva de staging. În această etapă nu publică automat pe site-ul live. Pasul de deploy cu un cont limitat va fi activat exclusiv după paritatea backendului, confirmarea accesului și testul subdomeniului.

## Etapa 2 — checkpoint de dezvoltare, nu producție

În acest checkpoint sunt adaptate stocarea cu blocare și înlocuire atomică, formularele private, autentificarea preconfigurată cu parolă + TOTP, limitarea încercărilor și sesiunile revocabile, moderarea mărturiilor, parametrii de donații Stripe și verificarea semnăturii webhook, plus mecanismul de actualizare a știrilor într-un runner GitHub, independent de traficul web. Toate scrierile de test sunt dezactivate implicit. Codul pentru Stripe acceptă exclusiv chei de test, iar programarea știrilor este **manuală** până la testul cPanel; nu se fac cereri la API-uri reale în testele locale.

Testul `php cpanel-php/scripts/test-stage2.php` a trecut 27 de verificări sintetice în PHP 8.4 WebAssembly după restaurarea checkpointului. Mai sunt necesare testele native cPanel, migrarea sigură a administratorilor și codurilor de recuperare, comentariile cu autentificare Google/moderare, fluxul media/audio, SEO dinamic, validarea generării reale a știrilor și backup-ul datelor din producție. Nu publica la domeniul principal și nu dezactiva Render înainte de toate aceste teste. GitHub App autorizat; ramura de migrare este izolată. Nicio cheie sau dată privată nu este inclusă.

## Etapa 3 — administrarea studiilor

CRUD pentru studii biblice protejat cu autentificare 2FA, validare sursă oficială, URL embed normalizat, maximum trei studii recomandate și blocarea publicării fără licență. Cele 34 de verificări sintetice au trecut; testele native și testul cPanel rămân obligatorii.

## Etapa 4 — SEO și media

Metadatele rutelor sunt unificate cu backendul Node; pachetul PHP generează sitemap din datele actuale, protejează /admin și păstrează staging noindex. Fluxul YouTube folosește un endpoint fix și cache local; redarea audio servește exclusiv fișiere existente pentru articole valide, cu range requests. Generarea și transferul fișierelor audio încă necesită configurare și verificare. Teste sintetice: 44.

## Etapa 5 — comentarii Google și moderare (staging)

Verificarea semnăturii tokenului utilizează biblioteca oficială Google Auth PHP, plus verificarea explicită a audienței, emitentului, expirării și e-mailului verificat. Sesiunile sunt stocate în privat, limitate și legate de clientul Google. Comentariile sunt publicate numai după moderarea locală și AI; erorile AI nu publică automat comentarii. Alertele sunt păstrate privat fără a trimite e-mail în staging. Pachetul CI instalează și auditează dependențele Composer; înainte de producție fixați `composer.lock`, validați autentificarea reală și trimiterea alertelor configurate. 51 de teste sintetice trecute (nu includ acces real Google/Gemini/Stripe). 

## Etapa 6 — încărcare audio izolată

Runnerul de staging poate transfera audio numai când testul audio este activat explicit, pentru maximum două articole noi. Endpointul verifică secretul jobului, existența articolului, formatul și dimensiunea, cu scriere atomică în stocarea privată. Nu rulează pe domeniul live și nu face generare audio implicită. 55 de teste sintetice trecute. Mai sunt necesare rularea reală în staging, fixarea dependențelor, migrarea datelor și configurarea cPanel.

## Instalare staging cPanel (fără modificarea domeniului principal)

1. Creați un subdomeniu de test cu DocumentRoot separat, de exemplu `$HOME/lumina-staging/public_html`. Păstrați `lumina-private` ca director frate, **niciodată sub DocumentRoot**. Verificați certificatul HTTPS și PHP 8.3+ cu cURL, OpenSSL, SimpleXML și mbstring. Dacă furnizorul nu permite DocumentRoot separat, nu continuați până nu este confirmată o structură de directoare privată.
2. Descărcați artefactul `cpanel-staging-only` din ultimul CI verde de pe ramura separată. Copiați cele două directoare exact cum sunt, fără a suprascrie site-ul live. Folosiți date sintetice, nu datele reale ale vizitatorilor. Verificați `GET /api/health`, status 200, `readyForProduction:false`, `/doneaza`, `/stiri`, `/sitemap.xml`, accesul refuzat la `/api/admin/bible-studies` și `/lumina-private/data/news-db.json`. Testele HTTP CI sunt o verificare suplimentară, nu înlocuiesc testarea Apache/cPanel reală.
3. Configurați în afara rădăcinii web secretele de staging, în special un cont admin test, Stripe test și o cheie Gemini existentă autorizată pentru test; nu introduceți chei în GitHub public sau în chat. Nu activați plăți live ori emailuri reale în staging. Stabiliți accesul minim pentru publicarea ulterioară și verificați backup/restore al datelor.
4. Nu schimbați DNS pentru domeniul principal înainte ca toate fluxurile și copia de rezervă să treacă testul complet. Nu dezactivați Render. Nu modificați MX, emailul, nameserverele sau APK-urile.

## Import administrator existent (staging)

Pentru formatul Node `admin-auth.json` version 2 cu salturi scrypt de 32 octeți și hashuri hex de 64 octeți, staging poate verifica parola și codurile de recuperare fără resetare, cu extensia sodium. Păstrează ultima fereastră TOTP folosită și marcajele codurilor deja consumate. Nu copiați fișierul de autentificare în repository sau în pachetul public. Testul nativ folosește exclusiv vectori sintetici calculați cu Node.js; pentru alte formate de salt, autentificarea rămâne blocată, nu se resetează datele automat. Varianta cu credențiale de mediu necesită configurare sigură separată. Exportul real din Render și testarea pe cPanel rămân obligatorii.

Configurația de staging poate fi furnizată prin variabile de mediu sau în `lumina-private/config.local.json` (JSON cu valori string și permisiuni 0600). Nu includeți chei în repository. Pachetul copiază explicit numai fișierele PHP de aplicație și seed-urile permise, niciodată acest fișier sau bazele private.

Pentru backup, `node cpanel-php/scripts/create-private-backup.mjs SOURCE_SNAPSHOT NEW_PRIVATE_DEST --offline-snapshot` verifică un snapshot deja obținut și stabil, copiază strict fișierele aplicației în director privat nou, cu permisiuni restrictive și checksum SHA-256. Nu obține date de pe Render singur, nu afișează secrete și nu modifică sursa. Nu considerați o copie incompletă suficientă pentru migrare. Verificați inventarul cu baza reală înainte de schimbarea DNS.

Dependențele Composer sunt fixate în `composer.lock`, extras din artefactul auditat CI, nu regenerate la întâmplare la publicare. Testul scrypt nativ a trecut pe GitHub Actions pentru vectorii Node.js, inclusiv refuzul reutilizării codurilor de recuperare. Nu s-au importat încă date reale de administrator.

Opțional, dacă găzduirea permite FTPS explicit și cont izolat: workflow-ul `Publish isolated cPanel staging` este strict manual pe ramura de migrare. Creează în cPanel un cont FTP dedicat limitat la `$HOME/lumina-staging`, nu folosi contul principal, și un marker aleatoriu `.lumina-staging-marker` în rădăcina acelui cont. Adaugă credențialele și markerul ca secrete în mediul GitHub `lumina-staging`. Scriptul verifică TLS și markerul înainte de upload, checksum-ul fiecărui fișier și păstrează bazele existente. Nu trimite config sau secrete și nu rulează automat. Dacă FTPS sau markerul nu pot fi confirmați, opriți publicarea. Producția folosește un flux distinct, activat numai după acceptarea testelor de pe staging.

Fluxul manual FTPS este pregătit în ramura separată; disponibilitatea dispatch depinde de înregistrarea workflow-ului pe ramura implicită. Nu activați workflow de producție sau merge în `main` pentru a forța acest pas; prima instalare izolată se poate face din artefactul CI.

## Etapa 7 — configurarea pentru domeniul existent (producție blocată implicit)

Pachetul este compatibil cu instalarea în directorul existent, fără domeniu nou. Codul este inițial dezactivat pentru producție. `LUMINA_MODE=production` și `LUMINA_RELEASE_APPROVED=1` se configurează numai după verificările reale, într-un fișier `config.local.json` cu permisiuni 0600, în afara rădăcinii web. Acesta necesită și `release-ready.json` (0600) cu `domain=luminavietv.ro`, `dataVerified=true`, `hostingVerified=true`, `paymentsVerified=true`, precum și fișierele private `news-db.json`, `bible-studies.json`, `prayer-testimonies.json`, `admin-auth.json` verificate și protejate cu 0600. Markerul este rezultatul verificărilor, nu un substitut pentru ele. Activați funcționalități individual cu `LUMINA_ENABLE_ADMIN`, `LUMINA_ENABLE_LEGACY_ADMIN`, `LUMINA_ENABLE_WRITES`, `LUMINA_ENABLE_CHECKOUT`, `LUMINA_ENABLE_NEWS` și, doar dacă sunt configurate deja, `LUMINA_ENABLE_GOOGLE`, `LUMINA_ENABLE_AUDIO`. Fără acestea, rămân dezactivate. Nu se acceptă chei Stripe de test pe producție; sunt păstrate și verificările pentru donațiile existente cu CUI-ul asociației. Nu sunt generate cereri Stripe live la verificările sintetice.

Jobul zilnic de știri folosește obligatoriu domeniul oficial și verifică markerul de producție prin `/api/health`. Workflow-ul `refresh-news-cpanel-production.yml` este inactiv până la activarea explicită a variabilei `LUMINA_ENABLE_PRODUCTION_NEWS=1` în GitHub și a secretelor din mediul `lumina-production`. Sincronizarea AI Studio continuă în GitHub; se va activa publicarea acolo numai după configurarea accesului limitat și conservarea stocării. Nu introduceți cheia Gemini, cheia Stripe sau înregistrarea administratorului în repository. Nu schimbați DNS ori opriți Render dacă nu există o copie de rezervă reală verificată.
