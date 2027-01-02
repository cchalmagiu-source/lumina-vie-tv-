import { ArrowLeft } from 'lucide-react';
import { AndroidApkBanner } from './components/AndroidApkBanner';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { OfflineIndicator } from './components/OfflineIndicator';
import { FloatingShareButton } from './components/SocialShare';
import {
  FloatingLiveMiniPlayer,
  LiveTvPlayerProvider,
} from './context/LiveTvPlayerContext';
import { Link, RouterProvider, useRouter } from './lib/router';
import { AboutPage } from './pages/AboutPage';
import { AdminPage } from './pages/AdminPage';
import { AndroidAppPage } from './pages/AndroidAppPage';
import { BibleStudiesPage } from './pages/BibleStudiesPage';
import { ContactPage } from './pages/ContactPage';
import { DonatePage } from './pages/DonatePage';
import { HomePage } from './pages/HomePage';
import { LegalHubPage } from './pages/LegalHubPage';
import { PrivacyPolicyPage, TermsPage } from './pages/LegalPages';
import { LiveTvPage } from './pages/LiveTvPage';
import { NewsDetailPage } from './pages/NewsDetailPage';
import { NewsPage } from './pages/NewsPage';
import { PrayerTestimoniesPage } from './pages/PrayerTestimoniesPage';
import { SchedulePage } from './pages/SchedulePage';
import { ShowDetailPage } from './pages/ShowDetailPage';
import { ShowsPage } from './pages/ShowsPage';
import { VideoLibraryDetailPage } from './pages/VideoLibraryDetailPage';
import { VolunteerPage } from './pages/VolunteerPage';

function NotFoundPage() {
  return (
    <section className="mx-auto max-w-[1320px] px-5 py-24 sm:px-8">
      <p className="text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
        Pagina 404
      </p>
      <h1 className="mt-3 text-[34px] font-semibold text-[#101D35]">
        Pagina nu a fost găsită
      </h1>
      <p className="mt-4 max-w-xl text-[16px] text-[#5B6270]">
        Adresa pe care o cauți nu este disponibilă. Revino pe pagina principală pentru a
        explora emisiunile, programul TV și modalitățile de implicare.
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex min-h-[46px] items-center gap-2 rounded-md bg-[#101D35] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#1A2D4E]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Înapoi acasă</span>
      </Link>
    </section>
  );
}

function AppRoutes() {
  const { path } = useRouter();

  if (path === '/') return <HomePage />;
  if (path === '/tv-live') return <LiveTvPage />;
  if (path === '/emisiuni') return <ShowsPage />;
  if (path.startsWith('/emisiuni/biblioteca/')) {
    const slug = path.replace('/emisiuni/biblioteca/', '').split('/')[0];
    return <VideoLibraryDetailPage slug={slug} />;
  }
  if (path.startsWith('/emisiuni/')) {
    const slug = path.replace('/emisiuni/', '').split('/')[0];
    return <ShowDetailPage slug={slug} />;
  }
  if (path === '/studii-biblice') return <BibleStudiesPage />;
  if (path === '/rugaciune-si-marturii') return <PrayerTestimoniesPage />;
  if (path === '/stiri') return <NewsPage />;
  if (path.startsWith('/stiri/')) {
    const slug = path.replace('/stiri/', '').split('/')[0];
    return <NewsDetailPage slug={slug} />;
  }
  if (path === '/program-tv') return <SchedulePage />;
  if (path === '/despre-noi') return <AboutPage />;
  if (path === '/aplicatie') return <AndroidAppPage />;
  if (path === '/implica-te') return <VolunteerPage />;
  if (path === '/doneaza') return <DonatePage />;
  if (path === '/contact') return <ContactPage />;
  if (path === '/admin') return <AdminPage />;
  if (path === '/legal') return <LegalHubPage />;
  if (path === '/politica-de-confidentialitate') return <PrivacyPolicyPage />;
  if (path === '/termeni-si-conditii') return <TermsPage />;

  return <NotFoundPage />;
}

function AppShell() {
  const { path } = useRouter();

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAF8] text-[#2C323B]">
      <Header />
      <main className="flex-1">
        <div key={path} className="page-enter">
          <AppRoutes />
        </div>
      </main>
      <Footer />
      <FloatingLiveMiniPlayer />
      <FloatingShareButton />
      <AndroidApkBanner />
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <LiveTvPlayerProvider>
        <AppShell />
      </LiveTvPlayerProvider>
    </RouterProvider>
  );
}
