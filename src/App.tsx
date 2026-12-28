import React, { useCallback, useEffect, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicPage, Storefront } from './components/Storefront';
import { VehicleDetailTab } from './components/pages/VehicleDetailPage';
import {
  DEFAULT_HERO_SLIDES,
  DEFAULT_OFFERS,
  DEFAULT_SHOWROOMS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_VEHICLES,
} from './data/defaultCatalog';
import { DEFAULT_SITE_CONTENT, normalizeInternalLink } from './data/siteContentDefaults';
import { subscribeAdminAuth } from './lib/authClient';
import { loadPublicStorefrontData, StorefrontData } from './lib/cmsService';
import { applyGlobalSiteFont } from './lib/globalFont';
import { applySiteSeoAndFavicon } from './lib/seoHead';
import { AdminSessionUser } from './types/cms';

type AppRoute = { kind: 'admin' } | { kind: 'public'; page: PublicPage };

function parseAppRoute(pathname: string, search = ''): AppRoute {
  const cleanPathname = (pathname || '/').replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);

  if (cleanPathname === '/admin' || cleanPathname.startsWith('/admin/')) {
    return { kind: 'admin' };
  }

  // Individual Vehicle pages: /vehicles/:slug/(features|gallery|specifications)
  if (cleanPathname.startsWith('/vehicles/')) {
    const parts = cleanPathname.slice('/vehicles/'.length).split('/').filter(Boolean);
    const slug = parts[0];
    const tabPart = parts[1];
    const tab: VehicleDetailTab =
      tabPart === 'gallery'
        ? 'gallery'
        : tabPart === 'specifications' || tabPart === 'specification'
          ? 'specifications'
          : 'features';
    if (slug) {
      return {
        kind: 'public',
        page: {
          name: 'vehicle_detail',
          slug,
          tab,
          variantName: params.get('tab') || undefined,
        },
      };
    }
  }

  // Custom CMS Forms: /forms/:slug
  if (cleanPathname.startsWith('/forms/')) {
    const slug = cleanPathname.slice('/forms/'.length).split('/').filter(Boolean)[0];
    if (slug) {
      return { kind: 'public', page: { name: 'custom_form', slug } };
    }
  }

  if (cleanPathname === '/buy/emi-calculator' || cleanPathname === '/emi-calculator') {
    return { kind: 'public', page: { name: 'emi_calculator' } };
  }
  if (cleanPathname === '/buy/evaluate' || cleanPathname === '/evaluate') {
    return { kind: 'public', page: { name: 'evaluate' } };
  }
  if (cleanPathname === '/brochure') {
    return { kind: 'public', page: { name: 'brochure' } };
  }
  if (cleanPathname === '/service') {
    return { kind: 'public', page: { name: 'service_hub' } };
  }
  if (cleanPathname === '/service/centers') {
    return { kind: 'public', page: { name: 'service_centers' } };
  }
  if (cleanPathname === '/service/book-a-service') {
    return {
      kind: 'public',
      page: { name: 'book_service', centerName: params.get('center') || undefined },
    };
  }
  if (cleanPathname === '/service/enquiry') {
    return { kind: 'public', page: { name: 'service_enquiry' } };
  }
  if (cleanPathname === '/dealers' || cleanPathname === '/showrooms') {
    return { kind: 'public', page: { name: 'dealers' } };
  }
  if (cleanPathname === '/news' || cleanPathname === '/offers') {
    return { kind: 'public', page: { name: 'news' } };
  }
  if (cleanPathname === '/contact-us' || cleanPathname === '/contact') {
    return {
      kind: 'public',
      page: { name: 'contact', vehicleSlug: params.get('vehicle') || undefined },
    };
  }
  if (cleanPathname === '/test-drive') {
    return {
      kind: 'public',
      page: { name: 'test_drive', vehicleSlug: params.get('vehicle') || undefined },
    };
  }
  if (cleanPathname === '/sale-enquiry') {
    return {
      kind: 'public',
      page: { name: 'sale_enquiry', vehicleSlug: params.get('vehicle') || undefined },
    };
  }
  if (cleanPathname === '/terms-of-use') {
    return { kind: 'public', page: { name: 'terms' } };
  }
  if (cleanPathname === '/privacy-policy') {
    return { kind: 'public', page: { name: 'privacy' } };
  }

  if (cleanPathname !== '/') {
    return { kind: 'public', page: { name: 'custom_page', pathname: cleanPathname } };
  }

  return { kind: 'public', page: { name: 'home' } };
}

function getInitialRoute(): AppRoute {
  if (typeof window === 'undefined') {
    return { kind: 'public', page: { name: 'home' } };
  }

  // Transparently migrate any legacy #/... URL to a clean History API path (no #)
  if (window.location.hash && window.location.hash.startsWith('#/')) {
    const cleanTarget = normalizeInternalLink(window.location.hash);
    try {
      window.history.replaceState({}, '', cleanTarget);
    } catch {
      // Ignore history API restriction in sandboxed environments
    }
    const [p, q = ''] = cleanTarget.split('?');
    return parseAppRoute(p, q);
  }

  return parseAppRoute(window.location.pathname, window.location.search);
}

function KiaNepalApp() {
  const [route, setRoute] = useState<AppRoute>(() => getInitialRoute());
  const [adminUser, setAdminUser] = useState<AdminSessionUser | null>(null);

  const [storefrontData, setStorefrontData] = useState<StorefrontData>({
    vehicles: DEFAULT_VEHICLES,
    heroSlides: DEFAULT_HERO_SLIDES,
    offers: DEFAULT_OFFERS,
    showrooms: DEFAULT_SHOWROOMS,
    settings: DEFAULT_SITE_SETTINGS,
    siteContent: DEFAULT_SITE_CONTENT,
    isLive: false,
  });

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseAppRoute(window.location.pathname, window.location.search));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((rawPath: string) => {
    const trimmed = String(rawPath ?? '').trim();
    if (/^https?:\/\//i.test(trimmed)) {
      window.location.href = trimmed;
      return;
    }

    const cleanTarget = normalizeInternalLink(trimmed || '/');
    const [targetPath, targetQuery = ''] = cleanTarget.split('?');
    const fullTarget = targetQuery ? `${targetPath}?${targetQuery}` : targetPath;
    const currentFull = `${window.location.pathname}${window.location.search}`;

    if (currentFull !== fullTarget) {
      try {
        window.history.pushState({}, '', fullTarget);
      } catch {
        // Ignore if pushState fails
      }
    }

    setRoute(parseAppRoute(targetPath, targetQuery));
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    return subscribeAdminAuth((nextAdmin) => {
      setAdminUser(nextAdmin);
    });
  }, []);

  const fetchStorefront = useCallback(async () => {
    try {
      const live = await loadPublicStorefrontData();
      setStorefrontData(live);
    } catch (err) {
      console.error('Falling back to default Kia Nepal catalog:', err);
    }
  }, []);

  useEffect(() => {
    void fetchStorefront();
  }, [fetchStorefront]);

  const [mapQuotaExceeded, setMapQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuota = () => setMapQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const theme = storefrontData.siteContent.theme;
  // Apply CMS custom font & sizing (Google Font or uploaded .woff2/.ttf/.otf + size/scale/line-height)
  useEffect(() => {
    void applyGlobalSiteFont(theme);
  }, [
    theme.fontMode,
    theme.fontFamily,
    theme.googleFontUrl,
    theme.customFontMediaRef,
    theme.customFontFileName,
    theme.baseFontSizePx,
    theme.headingScale,
    theme.lineHeight,
  ]);

  // Apply CMS Favicon, SEO Meta Tags, OpenGraph/Twitter Social Cards & JSON-LD
  useEffect(() => {
    applySiteSeoAndFavicon(storefrontData.settings);
  }, [storefrontData.settings, route]);

  const quotaBanner = mapQuotaExceeded ? (
    <div
      role="alert"
      className="sticky top-0 z-50 border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-950"
    >
      Demo Google Maps daily request quota reached — switch to your own Cloud project API key to
      continue loading maps.{' '}
      <a
        href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
        target="_blank"
        rel="noopener noreferrer"
        className="font-bold underline hover:text-amber-800"
      >
        Learn how to upgrade
      </a>
    </div>
  ) : null;

  if (route.kind === 'admin') {
    return (
      <>
        {quotaBanner}
        <AdminPanel
          adminUser={adminUser}
          onBackToSite={() => navigate('/')}
          onDataMutated={() => void fetchStorefront()}
        />
      </>
    );
  }

  return (
    <>
      {quotaBanner}
      <Storefront
        page={route.page}
        vehicles={storefrontData.vehicles}
        heroSlides={storefrontData.heroSlides}
        offers={storefrontData.offers}
        showrooms={storefrontData.showrooms}
        settings={storefrontData.settings}
        siteContent={storefrontData.siteContent}
        onNavigate={navigate}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <KiaNepalApp />
    </ErrorBoundary>
  );
}
