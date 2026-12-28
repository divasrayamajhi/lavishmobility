import React from 'react';
import { Building2, Clock, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { CmsCustomPage, Showroom, Vehicle } from '../../types/cms';
import { GoogleLocationMap } from '../GoogleLocationMap';
import { useResolvedMediaUrl } from '../KiaLogo';
import { CmsSingleBlock } from './CmsPageBlocks';
import { DynamicCmsForm, getFormMaxWidthClass } from './DynamicCmsForm';

interface CustomCmsPageProps {
  customPage: CmsCustomPage;
  vehicles: Vehicle[];
  showrooms: Showroom[];
  onNavigate: (path: string) => void;
}

export const CustomCmsPage: React.FC<CustomCmsPageProps> = ({
  customPage,
  vehicles,
  showrooms,
  onNavigate,
}) => {
  const heroBg = useResolvedMediaUrl(customPage.heroImageUrl);
  const aboveBlocks = (customPage.blocks || []).filter((b) => b.placement === 'above');
  const belowBlocks = (customPage.blocks || []).filter((b) => b.placement !== 'above');

  return (
    <div className="bg-white">
      {/* Optional Hero Banner */}
      {customPage.heroEnabled ? (
        <section className="relative overflow-hidden bg-[#05141F] text-white">
          {heroBg && (
            <img
              src={heroBg}
              alt={customPage.title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          )}
          <div
            className="absolute inset-0 bg-[#05141F]"
            style={{
              opacity: Math.max(0.2, Math.min(0.9, (customPage.heroOverlayOpacity ?? 55) / 100)),
            }}
          />
          <div className="relative z-10 mx-auto max-w-[1280px] px-4 py-14 sm:px-10 sm:py-24">
            {customPage.heroEyebrow && (
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F87171]">
                {customPage.heroEyebrow}
              </p>
            )}
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-5xl">
              {customPage.title}
            </h1>
            {customPage.subtitle && (
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base">
                {customPage.subtitle}
              </p>
            )}
            {customPage.introText && (
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80 whitespace-pre-line">
                {customPage.introText}
              </p>
            )}
          </div>
        </section>
      ) : (
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-10 sm:py-14">
            {customPage.heroEyebrow && (
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#BB162B]">
                {customPage.heroEyebrow}
              </p>
            )}
            <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-[#05141F] sm:text-4xl">
              {customPage.title}
            </h1>
            {customPage.subtitle && (
              <p className="mt-2 max-w-2xl text-sm text-slate-600">{customPage.subtitle}</p>
            )}
            {customPage.introText && (
              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-600 whitespace-pre-line">
                {customPage.introText}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Above-Main Content Blocks */}
      {aboveBlocks.map((block) => (
        <CmsSingleBlock key={block.id} block={block} onNavigate={onNavigate} />
      ))}

      {/* Optional Embedded Contact Details + Google Map Pin */}
      {customPage.includeContactMap && customPage.contactDetails && (
        <section className="border-b border-slate-200 bg-[#F7F8FA]">
          <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-8 sm:py-14">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
              <div className="lg:col-span-5 bg-white border border-slate-200 p-6 sm:p-8 space-y-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#BB162B]">
                    {customPage.contactDetails.sectionHeading || 'LOCATION & CONTACT'}
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-[#05141F]">
                    {customPage.contactDetails.companyName}
                  </h2>
                </div>
                {customPage.contactDetails.address && (
                  <p className="flex items-start gap-2.5 text-sm text-[#05141F]">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                    <span className="whitespace-pre-line">{customPage.contactDetails.address}</span>
                  </p>
                )}
                {customPage.contactDetails.phone && (
                  <p className="flex items-center gap-2.5 text-sm text-[#05141F]">
                    <Phone className="h-4 w-4 shrink-0 text-slate-500" />
                    <a href={`tel:${customPage.contactDetails.phone}`} className="hover:underline">
                      {customPage.contactDetails.phone}
                    </a>
                  </p>
                )}
                {customPage.contactDetails.email && (
                  <p className="flex items-center gap-2.5 text-sm text-[#05141F]">
                    <Mail className="h-4 w-4 shrink-0 text-slate-500" />
                    <a href={`mailto:${customPage.contactDetails.email}`} className="hover:underline break-all">
                      {customPage.contactDetails.email}
                    </a>
                  </p>
                )}
                {customPage.contactDetails.hours && (
                  <p className="flex items-start gap-2.5 text-sm text-[#05141F]">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                    <span>{customPage.contactDetails.hours}</span>
                  </p>
                )}
                {(customPage.contactDetails.extraItems || []).map((item) => (
                  <p key={item.id} className="flex items-start gap-2.5 text-sm text-[#05141F]">
                    <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                    <span>
                      <strong>{item.label}:</strong> {item.value}
                    </span>
                  </p>
                ))}
                <a
                  href={
                    customPage.contactDetails.mapDirectionsUrl &&
                    /^https?:\/\//i.test(customPage.contactDetails.mapDirectionsUrl)
                      ? customPage.contactDetails.mapDirectionsUrl
                      : `https://www.google.com/maps/search/?api=1&query=${customPage.contactDetails.mapLat},${customPage.contactDetails.mapLng}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 bg-[#05141F] px-5 py-3 text-xs font-bold uppercase tracking-[0.1em] text-white transition hover:bg-[#BB162B]"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Open in Google Maps</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <div className="lg:col-span-7">
                <GoogleLocationMap
                  lat={customPage.contactDetails.mapLat}
                  lng={customPage.contactDetails.mapLng}
                  zoom={customPage.contactDetails.mapZoom}
                  pinTitle={customPage.contactDetails.mapPinTitle || customPage.contactDetails.companyName}
                  pinAddress={customPage.contactDetails.mapPinAddress || customPage.contactDetails.address}
                  directionsUrl={customPage.contactDetails.mapDirectionsUrl}
                  heightClass="h-[360px] sm:h-[420px]"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Optional Embedded Full-Power CMS Form */}
      {customPage.includeForm && customPage.formConfig && (
        <section className="bg-white">
          <div
            className={`mx-auto ${getFormMaxWidthClass(customPage.formConfig.layout)} px-4 py-12 sm:px-6 sm:py-16`}
          >
            {customPage.formConfig.title && (
              <h2 className="text-2xl font-bold tracking-tight text-[#05141F] sm:text-3xl">
                {customPage.formConfig.title}
              </h2>
            )}
            {customPage.formConfig.subtitle && (
              <p className="mt-2 text-sm text-slate-500">{customPage.formConfig.subtitle}</p>
            )}
            <div className="mt-8">
              <DynamicCmsForm
                key={`page_form_${customPage.id}`}
                formConfig={customPage.formConfig}
                bookingType="custom_form"
                formKey={`page_${customPage.id}`}
                vehicles={vehicles}
                showrooms={showrooms}
                defaultServiceType={customPage.formConfig.title || customPage.title}
                defaultVehicleFallback={customPage.title}
                defaultShowroomFallback="Kia Nepal"
                onNavigate={onNavigate}
              />
            </div>
          </div>
        </section>
      )}

      {/* Below-Main Content Blocks */}
      {belowBlocks.map((block) => (
        <CmsSingleBlock key={block.id} block={block} onNavigate={onNavigate} />
      ))}

      {/* Clean fallback if admin just created a blank page */}
      {aboveBlocks.length === 0 &&
        belowBlocks.length === 0 &&
        !customPage.includeForm &&
        !customPage.includeContactMap && (
          <div className="mx-auto max-w-[960px] px-4 py-16 text-center text-sm text-slate-500">
            This page is ready. Add content blocks, forms, or a map from the Admin CMS Pages Catalog.
          </div>
        )}
    </div>
  );
};
