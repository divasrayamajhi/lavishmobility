import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  User as UserIcon,
} from 'lucide-react';
import {
  CmsSiteContent,
  NEPAL_PROVINCES,
  ServiceHubCard,
  Showroom,
  SiteSettings,
  Vehicle,
} from '../../types/cms';
import { TollFreeBanner } from '../KiaLayout';
import { useResolvedMediaUrl } from '../KiaLogo';
import { NepalMap } from '../NepalMap';
import { DynamicCmsForm, getFormMaxWidthClass } from './DynamicCmsForm';

const ServiceHubCardTile: React.FC<{
  card: ServiceHubCard;
  onNavigate: (path: string) => void;
}> = ({ card, onNavigate }) => {
  const customIcon = useResolvedMediaUrl(card.customIconUrl);
  const renderCardIcon = (icon: 'map_pin' | 'calendar' | 'message') => {
    if (icon === 'calendar') return <Calendar className="h-6 w-6 stroke-[1.5]" />;
    if (icon === 'message') return <MessageSquare className="h-6 w-6 stroke-[1.5]" />;
    return <MapPin className="h-6 w-6 stroke-[1.5]" />;
  };

  return (
    <button
      type="button"
      onClick={() => {
        if (card.link.startsWith('http://') || card.link.startsWith('https://')) {
          window.location.href = card.link;
          return;
        }
        onNavigate(card.link);
      }}
      className="group flex flex-col justify-between bg-[#F7F7F7] p-8 text-left transition hover:bg-[#EFEFEF]"
    >
      <div>
        <div className="text-[#05141F]">
          {customIcon ? (
            <img src={customIcon} alt="" referrerPolicy="no-referrer" className="h-7 w-7 object-contain" />
          ) : (
            renderCardIcon(card.icon)
          )}
        </div>
        <h2 className="mt-7 text-xl font-bold text-[#05141F]">{card.title}</h2>
        <p className="mt-2 text-sm text-slate-500">{card.desc}</p>
      </div>
      <div className="mt-8 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-[#05141F]">
        <span>{card.cta}</span>
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
      </div>
    </button>
  );
};

// ============================================================================
// 1. Service & Support Hub (/service — Screenshots 32-33)
// ============================================================================
export const ServiceHubPage: React.FC<{
  settings: SiteSettings;
  siteContent: CmsSiteContent;
  onNavigate: (path: string) => void;
}> = ({ settings, siteContent, onNavigate }) => {
  const { pages } = siteContent;

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-10 sm:py-16">
        <h1 className="text-2xl font-bold tracking-tight text-[#05141F] sm:text-4xl">
          {pages.serviceHubTitle}
        </h1>

        <div className="mt-7">
          <TollFreeBanner settings={settings} introText={pages.tollFreeIntro} />
        </div>

        {/* Exact 3-Card Grid matching Screenshot 32 */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {pages.serviceHubCards.map((card) => (
            <ServiceHubCardTile key={card.id} card={card} onNavigate={onNavigate} />
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. Service Centers Locator (#/service/centers — Screenshots 24-26)
// ============================================================================
export const ServiceCentersPage: React.FC<{
  showrooms: Showroom[];
  settings: SiteSettings;
  siteContent: CmsSiteContent;
  onNavigate: (path: string) => void;
}> = ({ showrooms, settings, siteContent, onNavigate }) => {
  const { pages } = siteContent;
  const [search, setSearch] = useState('');
  const [province, setProvince] = useState('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const serviceCenters = useMemo(
    () =>
      showrooms.filter(
        (s) =>
          s.facilityType === 'Service Center' || s.facilityType === 'Showroom & Service',
      ),
    [showrooms],
  );

  const filtered = useMemo(() => {
    return serviceCenters.filter((c) => {
      if (province !== 'ALL' && c.province !== province) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          c.address.toLowerCase().includes(q) ||
          c.province.toLowerCase().includes(q) ||
          c.contactPerson.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [serviceCenters, province, search]);

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-10 sm:py-12">
        <h1 className="text-2xl font-bold tracking-tight text-[#05141F] sm:text-4xl">
          {pages.serviceCentersTitle}
        </h1>

        <div className="mt-6">
          <TollFreeBanner settings={settings} introText={pages.tollFreeIntro} />
        </div>

        {/* Search & Province Filter Row (Screenshot 24) */}
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-8">
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#05141F]">
              {pages.serviceCentersSearchLabel || 'SEARCH'}
            </label>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={pages.serviceCentersSearchPlaceholder || 'Name, town or district'}
              className="w-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#05141F] placeholder:text-slate-400 focus:border-[#05141F] focus:outline-none"
            />
          </div>
          <div className="md:col-span-4">
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#05141F]">
              {pages.serviceCentersProvinceLabel || 'PROVINCE'}
            </label>
            <select
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              className="w-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#05141F] focus:border-[#05141F] focus:outline-none"
            >
              <option value="ALL">All Provinces</option>
              {NEPAL_PROVINCES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          Showing {filtered.length} service {filtered.length === 1 ? 'center' : 'centers'}
        </p>

        {/* 50/50 Split: Left 2-Column Service Center Cards | Right Sticky Nepal Map */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6 lg:content-start">
            {filtered.map((center) => (
              <div
                key={center.id}
                onClick={() => setSelectedId(center.id)}
                className={`flex cursor-pointer flex-col justify-between bg-[#F7F7F7] p-6 transition ${
                  selectedId === center.id ? 'ring-1 ring-[#05141F]' : 'hover:bg-[#F0F0F0]'
                }`}
              >
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                    {center.city}
                  </p>
                  <h2 className="mt-1.5 text-base font-bold leading-snug text-[#05141F]">
                    {center.name}
                  </h2>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate(`/service/book-a-service?center=${encodeURIComponent(center.name)}`);
                    }}
                    className="mt-4 border border-[#05141F] bg-white px-4 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#05141F] transition hover:bg-[#05141F] hover:text-white"
                  >
                    {pages.serviceCentersBookLabel}
                  </button>
                </div>

                <div className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-xs">
                  <p className="flex items-center gap-2 font-bold text-[#05141F]">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                    <span>{center.phone}</span>
                  </p>
                  {center.contactPerson && (
                    <p className="flex items-center gap-2 text-slate-700">
                      <UserIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{center.contactPerson}</span>
                    </p>
                  )}
                  <p className="flex items-center gap-2 break-all text-slate-500">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{center.email}</span>
                  </p>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="col-span-full border border-slate-200 bg-[#F7F7F7] p-10 text-center text-sm text-slate-500">
                No service centers match your current filter.
              </div>
            )}
          </div>

          <div className="lg:col-span-6">
            <div className="lg:sticky lg:top-24">
              <NepalMap
                locations={filtered}
                selectedId={selectedId}
                onSelect={(loc) => setSelectedId(loc.id)}
                onBookService={(loc) =>
                  onNavigate(`/service/book-a-service?center=${encodeURIComponent(loc.name)}`)
                }
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. Book a Service (/service/book-a-service — 100% CMS Layout & Field Editable)
// ============================================================================
export const BookServicePage: React.FC<{
  vehicles: Vehicle[];
  showrooms: Showroom[];
  settings: SiteSettings;
  siteContent: CmsSiteContent;
  preselectedCenter?: string;
  onNavigate: (path: string) => void;
}> = ({ vehicles, showrooms, settings, siteContent, preselectedCenter, onNavigate }) => {
  const { pages, forms } = siteContent;
  const formCfg = forms.book_service;
  const widthClass = getFormMaxWidthClass(formCfg.layout);

  const matchedCenterLabel = useMemo(() => {
    if (!preselectedCenter) return '';
    const match = showrooms.find((s) => s.name === preselectedCenter);
    return match ? `${match.name} — ${match.city}` : preselectedCenter;
  }, [preselectedCenter, showrooms]);

  return (
    <div className="bg-white">
      <div className={`mx-auto ${widthClass} px-4 py-8 sm:px-6 sm:py-16`}>
        <h1 className="text-2xl font-bold tracking-tight text-[#05141F] sm:text-4xl">
          {formCfg.title || pages.bookServiceTitle}
        </h1>
        {formCfg.subtitle && <p className="mt-2 text-sm text-slate-500">{formCfg.subtitle}</p>}

        <div className="mt-6">
          <TollFreeBanner settings={settings} introText={pages.tollFreeIntro} />
        </div>

        <div className="mt-10">
          <DynamicCmsForm
            formConfig={formCfg}
            bookingType="service"
            formKey="book_service"
            vehicles={vehicles}
            showrooms={showrooms}
            initialValuesByRole={
              matchedCenterLabel ? { showroomName: matchedCenterLabel } : undefined
            }
            defaultServiceType="Periodic Maintenance Service"
            defaultVehicleFallback="Kia Service Booking"
            defaultShowroomFallback="Continental Service Pvt. Ltd."
            returnPath="/service"
            returnLabel="BACK TO SERVICE & SUPPORT"
            onNavigate={onNavigate}
          />
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. Service Enquiry Form (/service/enquiry — 100% CMS Layout & Field Editable)
// ============================================================================
export const ServiceEnquiryPage: React.FC<{
  vehicles: Vehicle[];
  showrooms: Showroom[];
  settings: SiteSettings;
  siteContent: CmsSiteContent;
  onNavigate: (path: string) => void;
}> = ({ vehicles, showrooms, settings, siteContent, onNavigate }) => {
  const { pages, forms } = siteContent;
  const formCfg = forms.service_enquiry;
  const widthClass = getFormMaxWidthClass(formCfg.layout);

  return (
    <div className="bg-white">
      <div className={`mx-auto ${widthClass} px-4 py-8 sm:px-6 sm:py-16`}>
        <h1 className="text-2xl font-bold tracking-tight text-[#05141F] sm:text-4xl">
          {formCfg.title || pages.serviceEnquiryTitle}
        </h1>
        {formCfg.subtitle && <p className="mt-2 text-sm text-slate-500">{formCfg.subtitle}</p>}

        <div className="mt-6">
          <TollFreeBanner settings={settings} introText={pages.tollFreeIntro} />
        </div>

        <div className="mt-10">
          <DynamicCmsForm
            formConfig={formCfg}
            bookingType="inquiry"
            formKey="service_enquiry"
            vehicles={vehicles}
            showrooms={showrooms}
            defaultServiceType="After-Sales Service Enquiry"
            defaultVehicleFallback="Kia Service Enquiry"
            defaultShowroomFallback="Continental Service Pvt. Ltd."
            returnPath="/service"
            returnLabel="RETURN TO SERVICE"
            onNavigate={onNavigate}
          />
        </div>
      </div>
    </div>
  );
};
