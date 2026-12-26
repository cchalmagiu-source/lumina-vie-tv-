# LuminaVieTV — Aplicație Android (WebView)

Acest director conține aplicația Android separată pentru site-ul oficial **https://luminavietv.ro/**. Site-ul web React rămâne neschimbat și se publică independent pe server.

## Ce include aplicația
- Încărcare directă și fidelă a site-ului `https://luminavietv.ro/` în Android WebView.
- JavaScript, cookies și stocare locală persistentă activate în condiții de securitate (doar HTTPS, fără acces necontrolat la fișiere locale, certificate SSL validate strict).
- Navigare nativă cu butonul **Back** (închide mai întâi redarea video fullscreen, apoi revine în istoricul paginilor).
- Cache persistent + **Service Worker** al site-ului web + pagină locală de rezervă (`app/src/main/assets/offline/index.html`) cu datele oficiale de contact și conturile bancare pentru transfer.
- Detectare automată a conexiunii și sincronizare la revenirea internetului.
- Deschidere corectă a linkurilor externe (plăți card Stripe Checkout, WhatsApp, telefon, email, ANPC, descărcări).
- Descărcare sigură de fișiere prin `DownloadManager` (doar HTTPS).
- Redare video fullscreen și optimizare RAM/baterie.
- Iconiță adaptivă și iconițe `mipmap-*` pentru toate rezoluțiile Android.

## Limitări firești offline
Funcțiile care depind de server nu pot funcționa fără internet:
- Emisia TV Live și redarea episoadelor video
- Donațiile online cu cardul (Stripe)
- Actualizarea episoadelor și știrilor noi
- Trimiterea formularului de contact

## Cum generezi APK-ul

### Opțiunea 1: Direct din GitHub (fără Android Studio)
1. Publică modificările în repository-ul GitHub.
2. Deschide tab-ul **Actions** din GitHub.
3. Selectează workflow-ul **Build Android APK (LuminaVieTV)**.
4. Apasă **Run workflow** (pornește automat și la modificări în `android-app/`).
5. La final, descarcă arhiva **LuminaVieTV-debug-apk**, care conține fișierul `app-debug.apk`.

### Opțiunea 2: Local cu Android Studio (inclusiv APK Release semnat)
1. Deschide folderul `android-app` în **Android Studio** (JDK 17, Android SDK 35).
2. Pentru APK de test: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
3. Pentru APK final semnat (recomandat pentru distribuție publică): **Build → Generate Signed Bundle / APK → APK**, creează sau selectează keystore-ul tău privat (nu îl adăuga în Git!) și alege varianta `release`.
