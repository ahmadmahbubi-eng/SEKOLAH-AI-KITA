import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './context/ToastContext';
import { trackMetaPageView } from './lib/metaPixel';
import { PALEMBANG_LEGACY_PROGRAM_SLUG, PALEMBANG_PROGRAM_SLUG } from './lib/pricing';
import { LandingPage } from './pages/LandingPage';

const AboutSakitaPage = lazy(() =>
  import('./pages/AboutSakitaPage').then((m) => ({ default: m.AboutSakitaPage })),
);
const ProgramsCatalogPage = lazy(() =>
  import('./pages/ProgramsCatalogPage').then((m) => ({ default: m.ProgramsCatalogPage })),
);
const FreeClassPage = lazy(() =>
  import('./pages/FreeClassPage').then((m) => ({ default: m.FreeClassPage })),
);
const FreeClassDetailPage = lazy(() =>
  import('./pages/FreeClassDetailPage').then((m) => ({ default: m.FreeClassDetailPage })),
);
const GalleryPage = lazy(() =>
  import('./pages/GalleryPage').then((m) => ({ default: m.GalleryPage })),
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })),
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
const SuccessStatusPage = lazy(() =>
  import('./pages/SuccessStatusPage').then((m) => ({ default: m.SuccessStatusPage })),
);
const AdminLoginPage = lazy(() =>
  import('./pages/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })),
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const AuthProviderLazy = lazy(() =>
  import('./context/AuthContext').then((m) => ({ default: m.AuthProvider })),
);

function PageLoader() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#080F1D] text-[#F8FAFC]">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#D4B77C]/25 border-t-[#D4B77C]" />
      <p className="mt-3 text-xs text-[#94A3B8]">Memuat halaman SAKITA...</p>
    </div>
  );
}

function AppRouter() {
  const [locationPath, setLocationPath] = useState<string>(
    () => window.location.pathname + window.location.search,
  );

  useEffect(() => {
    const onPopState = () => {
      setLocationPath(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    trackMetaPageView(locationPath);
  }, [locationPath]);

  const navigate = useCallback((to: string) => {
    if (to === window.location.pathname + window.location.search) return;
    window.history.pushState({}, '', to);
    setLocationPath(to);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const url = new URL(locationPath, window.location.origin);
  const pathname = url.pathname.replace(/\/+$/, '') || '/';

  // Client-side permanent redirect from legacy Palembang Jan 2027 URL -> Feb 2027 URL (preserves UTM query params)
  useEffect(() => {
    const lower = pathname.toLowerCase();
    for (const prefix of ['/pelatihan/', '/event/', '/program/']) {
      if (lower === `${prefix}${PALEMBANG_LEGACY_PROGRAM_SLUG}`) {
        const nextUrl = `/pelatihan/${PALEMBANG_PROGRAM_SLUG}${url.search}`;
        window.history.replaceState({}, '', nextUrl);
        setLocationPath(nextUrl);
        return;
      }
      if (lower === `${prefix}${PALEMBANG_LEGACY_PROGRAM_SLUG}/daftar`) {
        const nextUrl = `/pelatihan/${PALEMBANG_PROGRAM_SLUG}/daftar${url.search}`;
        window.history.replaceState({}, '', nextUrl);
        setLocationPath(nextUrl);
        return;
      }
    }
  }, [pathname, url.search]);

  if (pathname === '/admin/login') {
    return (
      <Suspense fallback={<PageLoader />}>
        <AuthProviderLazy>
          <AdminLoginPage navigate={navigate} />
        </AuthProviderLazy>
      </Suspense>
    );
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return (
      <Suspense fallback={<PageLoader />}>
        <AuthProviderLazy>
          <AdminDashboardPage navigate={navigate} />
        </AuthProviderLazy>
      </Suspense>
    );
  }

  if (pathname === '/tentang') {
    return (
      <Suspense fallback={<PageLoader />}>
        <AboutSakitaPage navigate={navigate} />
      </Suspense>
    );
  }

  if (pathname === '/pelatihan') {
    const bidangParam = url.searchParams.get('bidang') || '';
    return (
      <Suspense fallback={<PageLoader />}>
        <ProgramsCatalogPage navigate={navigate} initialTrackId={bidangParam} />
      </Suspense>
    );
  }

  if (pathname === '/kelas-gratis') {
    return (
      <Suspense fallback={<PageLoader />}>
        <FreeClassPage navigate={navigate} />
      </Suspense>
    );
  }

  if (pathname.startsWith('/kelas-gratis/')) {
    const slug = decodeURIComponent(pathname.slice('/kelas-gratis/'.length)).replace(/\/+$/, '');
    if (slug) {
      return (
        <Suspense fallback={<PageLoader />}>
          <FreeClassDetailPage slug={slug} navigate={navigate} />
        </Suspense>
      );
    }
    return (
      <Suspense fallback={<PageLoader />}>
        <FreeClassPage navigate={navigate} />
      </Suspense>
    );
  }

  if (pathname === '/galeri') {
    return (
      <Suspense fallback={<PageLoader />}>
        <GalleryPage navigate={navigate} />
      </Suspense>
    );
  }

  if (pathname === '/kontak') {
    return (
      <Suspense fallback={<PageLoader />}>
        <ContactPage navigate={navigate} />
      </Suspense>
    );
  }

  if (pathname === '/daftar') {
    const programParam = url.searchParams.get('program') || undefined;
    const tokenParam = url.searchParams.get('token') || undefined;
    const paketParam = url.searchParams.get('paket') || undefined;
    return (
      <Suspense fallback={<PageLoader />}>
        <RegisterPage
          navigate={navigate}
          initialProgramId={programParam}
          initialPackageCode={paketParam}
          resumeToken={tokenParam}
        />
      </Suspense>
    );
  }

  if (pathname.startsWith('/sukses/')) {
    const token = decodeURIComponent(pathname.slice('/sukses/'.length));
    return (
      <Suspense fallback={<PageLoader />}>
        <SuccessStatusPage token={token} mode="success" navigate={navigate} />
      </Suspense>
    );
  }

  if (pathname.startsWith('/status/')) {
    const token = decodeURIComponent(pathname.slice('/status/'.length));
    return (
      <Suspense fallback={<PageLoader />}>
        <SuccessStatusPage token={token} mode="status" navigate={navigate} />
      </Suspense>
    );
  }

  if (
    pathname.startsWith('/event/') ||
    pathname.startsWith('/pelatihan/') ||
    pathname.startsWith('/program/')
  ) {
    const prefix = pathname.startsWith('/event/')
      ? '/event/'
      : pathname.startsWith('/pelatihan/')
        ? '/pelatihan/'
        : '/program/';
    const rest = decodeURIComponent(pathname.slice(prefix.length)).replace(/\/+$/, '');
    if (rest.endsWith('/daftar') && rest.length > '/daftar'.length) {
      const slug = rest.slice(0, -'/daftar'.length).replace(/\/+$/, '');
      const paketParam = url.searchParams.get('paket') || undefined;
      const tokenParam = url.searchParams.get('token') || undefined;
      return (
        <Suspense fallback={<PageLoader />}>
          <RegisterPage
            navigate={navigate}
            initialProgramId={slug}
            initialPackageCode={paketParam}
            resumeToken={tokenParam}
          />
        </Suspense>
      );
    }
    return <LandingPage navigate={navigate} initialProgramSlug={rest} isDedicatedEventRoute />;
  }

  const programQuery = url.searchParams.get('program') || undefined;
  return (
    <LandingPage
      navigate={navigate}
      initialProgramSlug={programQuery}
      isDedicatedEventRoute={Boolean(programQuery)}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <AppRouter />
        </ToastProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
