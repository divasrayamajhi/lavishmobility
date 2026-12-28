import React, { useMemo } from 'react';
import { normalizeInternalLink } from '../data/siteContentDefaults';
import {
  CmsCustomPage,
  CmsPageKey,
  CmsSiteContent,
  HeroSlide,
  Offer,
  Showroom,
  SiteSettings,
  Vehicle,
} from '../types/cms';
import { KiaFooter, KiaHeader, NavSection } from './KiaLayout';
import { BrochurePage } from './pages/BrochurePage';
import { CmsPageShell } from './pages/CmsPageBlocks';
import { ContactUsPage, PrivacyPolicyPage, TermsOfUsePage } from './pages/ContactAndLegalPages';
import { CustomCmsPage } from './pages/CustomCmsPage';
import { CustomFormPage } from './pages/CustomFormPage';
import { FindDealerPage, NewsAndPrPage } from './pages/DealersAndNewsPages';
import { EmiCalculatorPage } from './pages/EmiCalculatorPage';
import { EvaluatePage } from './pages/EvaluatePage';
import { HomePage } from './pages/HomePage';
import {
  BookServicePage,
  ServiceCentersPage,
  ServiceEnquiryPage,
  ServiceHubPage,
} from './pages/ServicePages';
import { VehicleDetailPage, VehicleDetailTab } from './pages/VehicleDetailPage';

export type PublicPage =
  | { name: 'home' }
  | { name: 'vehicle_detail'; slug: string; tab: VehicleDetailTab; variantName?: string }
  | { name: 'emi_calculator' }
  | { name: 'evaluate' }
  | { name: 'brochure' }
  | { name: 'service_hub' }
  | { name: 'service_centers' }
  | { name: 'book_service'; centerName?: string }
  | { name: 'service_enquiry' }
  | { name: 'dealers' }
  | { name: 'news' }
  | { name: 'contact'; vehicleSlug?: string }
  | { name: 'test_drive'; vehicleSlug?: string }
  | { name: 'sale_enquiry'; vehicleSlug?: string }
  | { name: 'custom_form'; slug: string }
  | { name: 'custom_page'; pathname: string }
  | { name: 'terms' }
  | { name: 'privacy' };

interface StorefrontProps {
  page: PublicPage;
  vehicles: Vehicle[];
  heroSlides: HeroSlide[];
  offers: Offer[];
  showrooms: Showroom[];
  settings: SiteSettings;
  siteContent: CmsSiteContent;
  onNavigate: (hashPath: string) => void;
}

function getActiveNavSection(page: PublicPage, matchedCustomPage: CmsCustomPage | null): NavSection {
  if (page.name === 'custom_page' && matchedCustomPage) {
    if (matchedCustomPage.menuGroup === 'Buy') return 'buy';
    if (matchedCustomPage.menuGroup === 'Service') return 'service';
    if (matchedCustomPage.menuGroup === 'Discover Kia') return 'discover';
    return null;
  }

  switch (page.name) {
    case 'vehicle_detail':
      return 'vehicle';
    case 'emi_calculator':
    case 'evaluate':
    case 'brochure':
    case 'test_drive':
    case 'sale_enquiry':
    case 'dealers':
      return 'buy';
    case 'service_hub':
    case 'service_centers':
    case 'book_service':
    case 'service_enquiry':
      return 'service';
    case 'news':
    case 'contact':
    case 'terms':
    case 'privacy':
      return 'discover';
    default:
      return null;
  }
}

const PageUnavailableView: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => (
  <div className="bg-white">
    <div className="mx-auto max-w-[680px] px-4 py-24 text-center sm:px-6">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#BB162B]">404</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#05141F] sm:text-3xl">
        Page Not Found
      </h1>
      <p className="mt-3 text-sm text-slate-500">
        The page you requested has been removed or is not currently published.
      </p>
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="mt-7 bg-[#05141F] px-8 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white transition hover:bg-[#BB162B]"
      >
        RETURN HOME
      </button>
    </div>
  </div>
);

export const Storefront: React.FC<StorefrontProps> = ({
  page,
  vehicles,
  heroSlides,
  offers,
  showrooms,
  settings,
  siteContent,
  onNavigate,
}) => {
  const activeVehicle = useMemo(() => {
    if (page.name !== 'vehicle_detail') return null;
    return vehicles.find((v) => v.slug === page.slug) || vehicles[0] || null;
  }, [page, vehicles]);

  const deletedSet = useMemo(
    () => new Set<CmsPageKey>(siteContent.pages.deletedPages || []),
    [siteContent.pages.deletedPages],
  );

  const matchedCustomPage = useMemo(() => {
    if (page.name !== 'custom_page') return null;
    const cleanTarget = normalizeInternalLink(page.pathname).replace(/\/+$/, '').toLowerCase();
    return (
      (siteContent.customPages || []).find(
        (cp) =>
          cp.isActive &&
          normalizeInternalLink(cp.slug).replace(/\/+$/, '').toLowerCase() === cleanTarget,
      ) || null
    );
  }, [page, siteContent.customPages]);

  const isHomeHero = page.name === 'home';

  const isBuiltInDeleted = (key: CmsPageKey) => deletedSet.has(key);

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#05141F] antialiased">
      <KiaHeader
        transparentOverHero={isHomeHero}
        activeSection={getActiveNavSection(page, matchedCustomPage)}
        vehicles={vehicles}
        siteContent={siteContent}
        onNavigate={onNavigate}
      />

      <main className="flex-1">
        {page.name === 'home' && (
          <HomePage heroSlides={heroSlides} siteContent={siteContent} onNavigate={onNavigate} />
        )}

        {page.name === 'vehicle_detail' && activeVehicle && (
          <VehicleDetailPage
            vehicle={activeVehicle}
            initialTab={page.tab}
            initialVariantName={page.variantName}
            onNavigate={onNavigate}
          />
        )}

        {page.name === 'emi_calculator' &&
          (isBuiltInDeleted('emi_calculator') ? (
            <PageUnavailableView onNavigate={onNavigate} />
          ) : (
            <CmsPageShell pageKey="emi_calculator" siteContent={siteContent} onNavigate={onNavigate}>
              <EmiCalculatorPage vehicles={vehicles} siteContent={siteContent} onNavigate={onNavigate} />
            </CmsPageShell>
          ))}

        {page.name === 'evaluate' &&
          (isBuiltInDeleted('evaluate') ? (
            <PageUnavailableView onNavigate={onNavigate} />
          ) : (
            <CmsPageShell pageKey="evaluate" siteContent={siteContent} onNavigate={onNavigate}>
              <EvaluatePage
                siteContent={siteContent}
                vehicles={vehicles}
                showrooms={showrooms}
                onNavigate={onNavigate}
              />
            </CmsPageShell>
          ))}

        {page.name === 'brochure' &&
          (isBuiltInDeleted('brochure') ? (
            <PageUnavailableView onNavigate={onNavigate} />
          ) : (
            <CmsPageShell pageKey="brochure" siteContent={siteContent} onNavigate={onNavigate}>
              <BrochurePage vehicles={vehicles} settings={settings} siteContent={siteContent} />
            </CmsPageShell>
          ))}

        {page.name === 'service_hub' &&
          (isBuiltInDeleted('service_hub') ? (
            <PageUnavailableView onNavigate={onNavigate} />
          ) : (
            <CmsPageShell pageKey="service_hub" siteContent={siteContent} onNavigate={onNavigate}>
              <ServiceHubPage settings={settings} siteContent={siteContent} onNavigate={onNavigate} />
            </CmsPageShell>
          ))}

        {page.name === 'service_centers' &&
          (isBuiltInDeleted('service_centers') ? (
            <PageUnavailableView onNavigate={onNavigate} />
          ) : (
            <CmsPageShell pageKey="service_centers" siteContent={siteContent} onNavigate={onNavigate}>
              <ServiceCentersPage
                showrooms={showrooms}
                settings={settings}
                siteContent={siteContent}
                onNavigate={onNavigate}
              />
            </CmsPageShell>
          ))}

        {page.name === 'book_service' &&
          (isBuiltInDeleted('book_service') ? (
            <PageUnavailableView onNavigate={onNavigate} />
          ) : (
            <CmsPageShell pageKey="book_service" siteContent={siteContent} onNavigate={onNavigate}>
              <BookServicePage
                vehicles={vehicles}
                showrooms={showrooms}
                settings={settings}
                siteContent={siteContent}
                preselectedCenter={page.centerName}
                onNavigate={onNavigate}
              />
            </CmsPageShell>
          ))}

        {page.name === 'service_enquiry' &&
          (isBuiltInDeleted('service_enquiry') ? (
            <PageUnavailableView onNavigate={onNavigate} />
          ) : (
            <CmsPageShell pageKey="service_enquiry" siteContent={siteContent} onNavigate={onNavigate}>
              <ServiceEnquiryPage
                vehicles={vehicles}
                showrooms={showrooms}
                settings={settings}
                siteContent={siteContent}
                onNavigate={onNavigate}
              />
            </CmsPageShell>
          ))}

        {page.name === 'dealers' &&
          (isBuiltInDeleted('dealers') ? (
            <PageUnavailableView onNavigate={onNavigate} />
          ) : (
            <CmsPageShell pageKey="dealers" siteContent={siteContent} onNavigate={onNavigate}>
              <FindDealerPage showrooms={showrooms} siteContent={siteContent} />
            </CmsPageShell>
          ))}

        {page.name === 'news' &&
          (isBuiltInDeleted('news') ? (
            <PageUnavailableView onNavigate={onNavigate} />
          ) : (
            <CmsPageShell pageKey="news" siteContent={siteContent} onNavigate={onNavigate}>
              <NewsAndPrPage offers={offers} siteContent={siteContent} />
            </CmsPageShell>
          ))}

        {page.name === 'contact' &&
          (isBuiltInDeleted('contact') ? (
            <PageUnavailableView onNavigate={onNavigate} />
          ) : (
            <CmsPageShell pageKey="contact" siteContent={siteContent} onNavigate={onNavigate}>
              <ContactUsPage
                mode="contact"
                vehicles={vehicles}
                showrooms={showrooms}
                siteContent={siteContent}
                preselectedVehicleSlug={page.vehicleSlug}
                onNavigate={onNavigate}
              />
            </CmsPageShell>
          ))}

        {page.name === 'test_drive' &&
          (isBuiltInDeleted('test_drive') ? (
            <PageUnavailableView onNavigate={onNavigate} />
          ) : (
            <CmsPageShell pageKey="test_drive" siteContent={siteContent} onNavigate={onNavigate}>
              <ContactUsPage
                mode="test_drive"
                vehicles={vehicles}
                showrooms={showrooms}
                siteContent={siteContent}
                preselectedVehicleSlug={page.vehicleSlug}
                onNavigate={onNavigate}
              />
            </CmsPageShell>
          ))}

        {page.name === 'sale_enquiry' &&
          (isBuiltInDeleted('sale_enquiry') ? (
            <PageUnavailableView onNavigate={onNavigate} />
          ) : (
            <CmsPageShell pageKey="sale_enquiry" siteContent={siteContent} onNavigate={onNavigate}>
              <ContactUsPage
                mode="quote"
                vehicles={vehicles}
                showrooms={showrooms}
                siteContent={siteContent}
                preselectedVehicleSlug={page.vehicleSlug}
                onNavigate={onNavigate}
              />
            </CmsPageShell>
          ))}

        {page.name === 'custom_form' && (
          <CustomFormPage
            slug={page.slug}
            siteContent={siteContent}
            vehicles={vehicles}
            showrooms={showrooms}
            onNavigate={onNavigate}
          />
        )}

        {page.name === 'custom_page' &&
          (matchedCustomPage ? (
            <CustomCmsPage
              customPage={matchedCustomPage}
              vehicles={vehicles}
              showrooms={showrooms}
              onNavigate={onNavigate}
            />
          ) : (
            <PageUnavailableView onNavigate={onNavigate} />
          ))}

        {page.name === 'terms' &&
          (isBuiltInDeleted('terms') ? (
            <PageUnavailableView onNavigate={onNavigate} />
          ) : (
            <CmsPageShell pageKey="terms" siteContent={siteContent} onNavigate={onNavigate}>
              <TermsOfUsePage siteContent={siteContent} />
            </CmsPageShell>
          ))}

        {page.name === 'privacy' &&
          (isBuiltInDeleted('privacy') ? (
            <PageUnavailableView onNavigate={onNavigate} />
          ) : (
            <CmsPageShell pageKey="privacy" siteContent={siteContent} onNavigate={onNavigate}>
              <PrivacyPolicyPage siteContent={siteContent} />
            </CmsPageShell>
          ))}
      </main>

      <KiaFooter settings={settings} siteContent={siteContent} onNavigate={onNavigate} />
    </div>
  );
};
