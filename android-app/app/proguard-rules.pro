# Păstrează interfața JavaScript sigură pentru pagina locală offline
-keepattributes JavascriptInterface
-keepclassmembers class ro.luminavietv.app.MainActivity$OfflineBridge {
    @android.webkit.JavascriptInterface <methods>;
}
