package ro.luminavietv.app

import android.annotation.SuppressLint
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.ComponentCallbacks2
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.net.http.SslError
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.DownloadListener
import android.webkit.JavascriptInterface
import android.webkit.SslErrorHandler
import android.webkit.URLUtil
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import androidx.webkit.WebViewAssetLoader

class MainActivity : AppCompatActivity() {

    companion object {
        private const val SITE_URL = "https://luminavietv.ro/"
        private const val OFFLINE_FALLBACK_URL =
            "https://appassets.androidplatform.net/assets/offline/index.html"
        private val INTERNAL_HOSTS = setOf("luminavietv.ro", "www.luminavietv.ro")
        private val ALLOWED_EXTERNAL_SCHEMES = setOf("https", "tel", "mailto", "sms", "whatsapp")
    }

    private lateinit var webView: WebView
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var progressBar: ProgressBar
    private lateinit var statusBanner: TextView
    private lateinit var fullscreenContainer: FrameLayout
    private lateinit var networkMonitor: NetworkMonitor
    private lateinit var assetLoader: WebViewAssetLoader

    private val mainHandler = Handler(Looper.getMainLooper())
    private var customView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null
    private var showingOfflineFallback = false
    private var wasConnected = true
    private var attemptedCacheFallback = false

    private val hideBannerRunnable = Runnable {
        if (networkMonitor.isCurrentlyConnected()) {
            statusBanner.visibility = View.GONE
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        val rootContainer = findViewById<FrameLayout>(R.id.root_container)
        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }

        webView = findViewById(R.id.web_view)
        swipeRefresh = findViewById(R.id.swipe_refresh)
        progressBar = findViewById(R.id.page_progress)
        statusBanner = findViewById(R.id.status_banner)
        fullscreenContainer = findViewById(R.id.fullscreen_container)

        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        networkMonitor = NetworkMonitor(this) { isConnected ->
            mainHandler.post { handleConnectivityChange(isConnected) }
        }
        wasConnected = networkMonitor.isCurrentlyConnected()

        setupWebView()
        setupSwipeRefresh()
        setupBackNavigation()

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            loadInitialSite()
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebView() {
        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.builtInZoomControls = false
        settings.displayZoomControls = false
        settings.mediaPlaybackRequiresUserGesture = true
        settings.setSupportMultipleWindows(false)

        // Securitate strictă: dezactivăm accesul necontrolat la fișiere locale și conținut mixt HTTP
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        @Suppress("DEPRECATION")
        settings.allowFileAccessFromFileURLs = false
        @Suppress("DEPRECATION")
        settings.allowUniversalAccessFromFileURLs = false
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            settings.safeBrowsingEnabled = true
        }

        settings.cacheMode = if (wasConnected) {
            WebSettings.LOAD_DEFAULT
        } else {
            WebSettings.LOAD_CACHE_ELSE_NETWORK
        }

        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, false)

        // Interfață minimă pentru pagina locală offline și identificare container APK
        webView.addJavascriptInterface(OfflineBridge(), "LuminaVieAndroid")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                val uri = request.url
                val scheme = uri.scheme?.lowercase() ?: return true
                val host = uri.host?.lowercase()

                if (uri.toString() == OFFLINE_FALLBACK_URL) {
                    return false
                }

                // Păstrăm site-ul principal în interiorul aplicației WebView
                if (scheme == "https" && host != null && host in INTERNAL_HOSTS) {
                    return false
                }

                // Linkuri externe (Stripe Checkout, WhatsApp, telefon, email, ANPC, APK)
                // se deschid în aplicația/browserul nativ pentru securitate și compatibilitate 3DS
                if (scheme in ALLOWED_EXTERNAL_SCHEMES) {
                    openExternal(uri)
                }
                return true
            }

            override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
                super.onPageStarted(view, url, favicon)
                progressBar.visibility = View.VISIBLE
                if (url != null && url.startsWith(SITE_URL)) {
                    showingOfflineFallback = false
                }
            }

            override fun onPageFinished(view: WebView, url: String?) {
                super.onPageFinished(view, url)
                progressBar.visibility = View.GONE
                swipeRefresh.isRefreshing = false
                CookieManager.getInstance().flush()
            }

            override fun onReceivedError(
                view: WebView,
                request: WebResourceRequest,
                error: WebResourceError
            ) {
                super.onReceivedError(view, request, error)
                if (!request.isForMainFrame) return

                val failedUrl = request.url.toString()
                if (failedUrl == OFFLINE_FALLBACK_URL) return

                if (!attemptedCacheFallback) {
                    attemptedCacheFallback = true
                    webView.settings.cacheMode = WebSettings.LOAD_CACHE_ELSE_NETWORK
                    showOfflineBanner()
                    view.loadUrl(failedUrl)
                } else {
                    showOfflineFallbackPage()
                }
            }

            override fun onReceivedHttpError(
                view: WebView,
                request: WebResourceRequest,
                errorResponse: WebResourceResponse
            ) {
                super.onReceivedHttpError(view, request, errorResponse)
                if (request.isForMainFrame && errorResponse.statusCode >= 500) {
                    showOfflineFallbackPage()
                }
            }

            override fun onReceivedSslError(
                view: WebView,
                handler: SslErrorHandler,
                error: SslError
            ) {
                handler.cancel()
                Toast.makeText(
                    this@MainActivity,
                    getString(R.string.ssl_error_message),
                    Toast.LENGTH_LONG
                ).show()
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                progressBar.progress = newProgress
                progressBar.visibility = if (newProgress in 1..99) View.VISIBLE else View.GONE
            }

            override fun onShowCustomView(view: View?, callback: CustomViewCallback?) {
                if (customView != null) {
                    callback?.onCustomViewHidden()
                    return
                }
                customView = view
                customViewCallback = callback
                fullscreenContainer.addView(view)
                fullscreenContainer.visibility = View.VISIBLE
                swipeRefresh.visibility = View.GONE
                window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            }

            override fun onHideCustomView() {
                if (customView == null) return
                fullscreenContainer.removeView(customView)
                fullscreenContainer.visibility = View.GONE
                swipeRefresh.visibility = View.VISIBLE
                customViewCallback?.onCustomViewHidden()
                customView = null
                customViewCallback = null
                window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            }
        }

        webView.setDownloadListener(DownloadListener { url, userAgent, contentDisposition, mimetype, _ ->
            handleFileDownload(url, userAgent, contentDisposition, mimetype)
        })
    }

    private fun setupSwipeRefresh() {
        swipeRefresh.setColorSchemeResources(R.color.navy, R.color.gold)
        swipeRefresh.setOnChildScrollUpCallback { _, _ ->
            webView.scrollY > 0 || customView != null
        }
        swipeRefresh.setOnRefreshListener {
            if (networkMonitor.isCurrentlyConnected()) {
                attemptedCacheFallback = false
                webView.settings.cacheMode = WebSettings.LOAD_DEFAULT
                if (showingOfflineFallback) {
                    webView.loadUrl(SITE_URL)
                } else {
                    webView.reload()
                }
            } else {
                swipeRefresh.isRefreshing = false
                showOfflineBanner()
            }
        }
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                when {
                    customView != null -> webView.webChromeClient?.onHideCustomView()
                    webView.canGoBack() -> webView.goBack()
                    else -> finish()
                }
            }
        })
    }

    private fun loadInitialSite() {
        attemptedCacheFallback = false
        if (wasConnected) {
            webView.settings.cacheMode = WebSettings.LOAD_DEFAULT
            statusBanner.visibility = View.GONE
            webView.loadUrl(SITE_URL)
        } else {
            webView.settings.cacheMode = WebSettings.LOAD_CACHE_ELSE_NETWORK
            showOfflineBanner()
            attemptedCacheFallback = true
            webView.loadUrl(SITE_URL)
        }
    }

    private fun handleConnectivityChange(isConnected: Boolean) {
        if (isConnected == wasConnected) return
        wasConnected = isConnected

        mainHandler.removeCallbacks(hideBannerRunnable)
        if (isConnected) {
            attemptedCacheFallback = false
            webView.settings.cacheMode = WebSettings.LOAD_DEFAULT
            statusBanner.text = getString(R.string.reconnected_banner)
            statusBanner.visibility = View.VISIBLE
            mainHandler.postDelayed(hideBannerRunnable, 4000)

            if (showingOfflineFallback) {
                webView.loadUrl(SITE_URL)
            } else {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new Event('online'));",
                    null
                )
            }
        } else {
            webView.settings.cacheMode = WebSettings.LOAD_CACHE_ELSE_NETWORK
            showOfflineBanner()
        }
    }

    private fun showOfflineBanner() {
        mainHandler.removeCallbacks(hideBannerRunnable)
        statusBanner.text = getString(R.string.offline_banner)
        statusBanner.visibility = View.VISIBLE
    }

    private fun showOfflineFallbackPage() {
        showingOfflineFallback = true
        showOfflineBanner()
        webView.loadUrl(OFFLINE_FALLBACK_URL)
    }

    private fun openExternal(uri: Uri) {
        val intent = Intent(Intent.ACTION_VIEW, uri).apply {
            addCategory(Intent.CATEGORY_BROWSABLE)
        }
        try {
            startActivity(intent)
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(
                this,
                getString(R.string.open_external_error),
                Toast.LENGTH_SHORT
            ).show()
        }
    }

    private fun handleFileDownload(
        url: String,
        userAgent: String,
        contentDisposition: String,
        mimetype: String
    ) {
        val uri = Uri.parse(url)
        if (uri.scheme?.lowercase() != "https") {
            Toast.makeText(this, getString(R.string.download_blocked), Toast.LENGTH_LONG).show()
            return
        }
        try {
            val fileName = URLUtil.guessFileName(url, contentDisposition, mimetype)
            val request = DownloadManager.Request(uri).apply {
                setMimeType(mimetype)
                addRequestHeader("User-Agent", userAgent)
                setTitle(fileName)
                setDescription(getString(R.string.app_name))
                setNotificationVisibility(
                    DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED
                )
                setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName)
            }
            val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
            dm.enqueue(request)
            Toast.makeText(this, getString(R.string.download_started), Toast.LENGTH_SHORT).show()
        } catch (_: Exception) {
            openExternal(uri)
        }
    }

    override fun onStart() {
        super.onStart()
        networkMonitor.start()
    }

    override fun onStop() {
        networkMonitor.stop()
        super.onStop()
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
        webView.resumeTimers()
    }

    override fun onPause() {
        CookieManager.getInstance().flush()
        webView.onPause()
        webView.pauseTimers()
        super.onPause()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        if (level >= ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW) {
            // Eliberăm doar memoria temporară, păstrând cache-ul persistent pe disc pentru offline
            webView.clearCache(false)
        }
    }

    override fun onDestroy() {
        mainHandler.removeCallbacksAndMessages(null)
        customView?.let { fullscreenContainer.removeView(it) }
        webView.stopLoading()
        webView.removeJavascriptInterface("LuminaVieAndroid")
        webView.destroy()
        super.onDestroy()
    }

    /**
     * Punte minimă și sigură expusă doar pentru acțiunile paginii locale offline.
     * Nu acceptă parametri arbitrari și nu oferă acces la fișiere sau date sensibile.
     */
    private inner class OfflineBridge {
        @JavascriptInterface
        fun retryConnection() {
            mainHandler.post {
                attemptedCacheFallback = false
                webView.settings.cacheMode = WebSettings.LOAD_DEFAULT
                if (networkMonitor.isCurrentlyConnected()) {
                    statusBanner.visibility = View.GONE
                    webView.loadUrl(SITE_URL)
                } else {
                    showOfflineBanner()
                }
            }
        }

        @JavascriptInterface
        fun openCachedHome() {
            mainHandler.post {
                webView.settings.cacheMode = WebSettings.LOAD_CACHE_ELSE_NETWORK
                attemptedCacheFallback = true
                webView.loadUrl(SITE_URL)
            }
        }
    }
}
