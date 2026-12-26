import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

const DISMISS_STORAGE_KEY = 'lumina-vie-android-apk-banner-dismissed';
const APK_DOWNLOAD_URL =
  'https://github.com/cchalmagiu-source/lumina-vie-tv-/releases/download/LuminaVieTVv1.0/Lumina.Vie.TV.apk';

type BannerPlatform = 'android' | 'ios' | null;

function detectBannerPlatform(): BannerPlatform {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return null;
  }

  try {
    if (window.localStorage.getItem(DISMISS_STORAGE_KEY) === 'true') {
      return null;
    }
  } catch {
    // Dacă localStorage este blocat, continuăm verificările normale
  }

  const ua = navigator.userAgent || '';
  const navWithStandalone = navigator as { standalone?: boolean; maxTouchPoints?: number };

  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    navWithStandalone.standalone === true;

  if (isStandalone) {
    return null;
  }

  const isInstalledAppWebView =
    Boolean((window as unknown as { LuminaVieAndroid?: unknown }).LuminaVieAndroid) ||
    /;\s?wv\)/i.test(ua);

  if (isInstalledAppWebView) {
    return null;
  }

  const isAndroidPhone = /Android/i.test(ua) && /Mobile/i.test(ua);
  if (isAndroidPhone) {
    return 'android';
  }

  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (/Macintosh/i.test(ua) && (navWithStandalone.maxTouchPoints ?? 0) > 1);

  if (isIOS) {
    return 'ios';
  }

  return null;
}

export function AndroidApkBanner() {
  const [platform, setPlatform] = useState<BannerPlatform>(null);

  useEffect(() => {
    setPlatform(detectBannerPlatform());
  }, []);

  const handleDismiss = () => {
    setPlatform(null);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, 'true');
    } catch {
      // Ignorăm erorile de stocare locală în browsere restrictive
    }
  };

  if (!platform) {
    return null;
  }

  return (
    <aside
      role="region"
      aria-label={
        platform === 'android'
          ? 'Descărcare aplicație Android'
          : 'Instalare aplicație pe iPhone sau iPad'
      }
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-4 sm:pb-4"
    >
      <div className="mx-auto flex max-w-xl items-center gap-3 rounded-lg border border-[#C8A96B]/45 bg-[#101D35]/96 px-3.5 py-3 text-white shadow-[0_14px_34px_-12px_rgba(16,29,53,0.55)] backdrop-blur-md">
        {platform === 'android' ? (
          <>
            <p className="min-w-0 flex-1 text-[13px] leading-snug text-white/95">
              Instalează aplicația Lumina Vie TV pentru o experiență mai rapidă
            </p>

            <a
              href={APK_DOWNLOAD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-md bg-[#CC6F3E] px-3 text-[12.5px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#B85F31] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96B]"
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Descarcă APK</span>
            </a>
          </>
        ) : (
          <>
            <Share className="h-4 w-4 shrink-0 text-[#C8A96B]" aria-hidden="true" />
            <p className="min-w-0 flex-1 text-[13px] leading-snug text-white/95">
              Instalează Lumina Vie TV pe iPhone: apasă butonul Distribuire (iconița cu săgeată în
              sus) și alege «Adaugă la ecranul principal».
            </p>
          </>
        )}

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Închide bannerul"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-white/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#C8A96B]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
