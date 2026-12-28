import React, { useState } from 'react';
import { CheckCircle2, FileText } from 'lucide-react';
import { resolveCmsMediaRef } from '../../lib/cmsService';
import { CmsSiteContent, formatNpr, SiteSettings, Vehicle } from '../../types/cms';
import { VehicleImage } from '../KiaLogo';

interface BrochurePageProps {
  vehicles: Vehicle[];
  settings: SiteSettings;
  siteContent: CmsSiteContent;
}

export const BrochurePage: React.FC<BrochurePageProps> = ({ vehicles, settings, siteContent }) => {
  const [downloadedId, setDownloadedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const { pages } = siteContent;

  const handleDownloadBrochure = async (vehicle: Vehicle) => {
    const rawRef = (vehicle.brochureUrl || pages.brochureDefaultPdfUrl || '').trim();
    if (rawRef) {
      setDownloadingId(vehicle.id);
      try {
        const resolved = await resolveCmsMediaRef(rawRef);
        if (
          resolved &&
          (/^https?:\/\//i.test(resolved) || resolved.startsWith('/api/media/') || resolved.startsWith('data:application/pdf'))
        ) {
          const link = document.createElement('a');
          link.href = resolved;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.download = `Kia-Nepal-${vehicle.slug}-Brochure.pdf`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setDownloadedId(vehicle.id);
          window.setTimeout(() => setDownloadedId(null), 3000);
          return;
        }
      } finally {
        setDownloadingId(null);
      }
    }

    const lines = [
      `================================================================`,
      `KIA NEPAL — OFFICIAL VEHICLE BROCHURE`,
      `${settings.distributorName}`,
      `================================================================`,
      ``,
      `MODEL: ${vehicle.name.toUpperCase()}`,
      `TAGLINE: ${vehicle.tagline}`,
      `CATEGORY: ${vehicle.category} (${vehicle.fuelType})`,
      `STARTING EX-SHOWROOM PRICE: ${formatNpr(vehicle.startingPriceNpr)}`,
      ``,
      `OVERVIEW`,
      `----------------------------------------------------------------`,
      vehicle.description,
      ``,
      `KEY SPECIFICATIONS`,
      `----------------------------------------------------------------`,
      `Powertrain:       ${vehicle.specs.powertrain}`,
      `Max Power:        ${vehicle.specs.power}`,
      `Range / Mileage:  ${vehicle.specs.rangeOrMileage}`,
      `Ground Clearance: ${vehicle.specs.groundClearance}`,
      `Seating:          ${vehicle.specs.seating}`,
      `Safety:           ${vehicle.specs.safety}`,
      ``,
      `AVAILABLE VARIANTS & EX-SHOWROOM PRICES (NEPAL)`,
      `----------------------------------------------------------------`,
      ...vehicle.variants.map(
        (v) => `- ${v.name}: ${formatNpr(v.priceNpr)} (${v.powertrain} · ${v.transmission})`,
      ),
      ``,
      `KEY HIGHLIGHTS`,
      `----------------------------------------------------------------`,
      ...vehicle.highlights.map((h) => `• ${h}`),
      ``,
      `AVAILABLE COLOURS`,
      `----------------------------------------------------------------`,
      vehicle.colors.map((c) => c.name).join(', '),
      ``,
      `CONTACT KIA NEPAL`,
      `----------------------------------------------------------------`,
      `Headquarters: ${settings.headquarters}`,
      `Service Toll-Free: NTC ${settings.ntcTollFree || '1810-5000-123'} | Ncell ${settings.ncellTollFree || '980-1571-037'}`,
      `Email: ${settings.supportEmail}`,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Kia-Nepal-${vehicle.slug}-Brochure.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setDownloadedId(vehicle.id);
    window.setTimeout(() => setDownloadedId(null), 3000);
  };

  return (
    <div className="bg-white">
      {/* Page Title Band (Screenshot 21) */}
      <div className="mx-auto max-w-[1280px] px-6 py-12 sm:px-10">
        <h1 className="text-3xl font-bold tracking-tight text-[#05141F] sm:text-4xl">
          {pages.brochureTitle}
        </h1>
        <p className="mt-2 text-sm text-slate-500">{pages.brochureSubtitle}</p>
      </div>

      {/* Alternating Light / Dark / White Vehicle Bands (Screenshots 21 – 23) */}
      <div>
        {vehicles.map((vehicle, idx) => {
          const themeIndex = idx % 3;
          const bgClass =
            themeIndex === 0
              ? 'bg-[#F7F7F7] text-[#05141F]'
              : themeIndex === 1
                ? 'bg-[#05141F] text-white'
                : 'bg-white text-[#05141F]';
          const isDark = themeIndex === 1;
          const imageOnRight = idx % 2 === 1;
          const isDone = downloadedId === vehicle.id;
          const isBusy = downloadingId === vehicle.id;
          const hasPdf = Boolean((vehicle.brochureUrl || pages.brochureDefaultPdfUrl || '').trim());

          const textBlock = (
            <div
              className={`flex flex-col justify-center ${
                imageOnRight ? 'lg:items-end lg:text-right' : 'items-start text-left'
              }`}
            >
              <p
                className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${
                  isDark ? 'text-slate-400' : 'text-slate-400'
                }`}
              >
                {vehicle.tagline}
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                {vehicle.name}
              </h2>
              <p className={`mt-2 text-xs font-medium uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {vehicle.category}
              </p>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleDownloadBrochure(vehicle)}
                className={`mt-6 inline-flex items-center gap-2 px-7 py-3.5 text-xs font-bold uppercase tracking-[0.1em] transition disabled:opacity-60 ${
                  isDark
                    ? 'bg-white text-[#05141F] hover:bg-slate-200'
                    : 'bg-[#05141F] text-white hover:bg-[#162C3D]'
                }`}
              >
                {isDone ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> BROCHURE DOWNLOADED
                  </>
                ) : (
                  <>
                    {hasPdf && <FileText className="h-3.5 w-3.5" />}
                    {isBusy
                      ? 'PREPARING PDF...'
                      : vehicle.brochureButtonLabel || pages.brochureButtonLabel}
                  </>
                )}
              </button>
            </div>
          );

          const imageBlock = (
            <div className="flex items-center justify-center">
              <div className="aspect-[16/10] w-full max-w-md overflow-hidden">
                <VehicleImage
                  src={vehicle.imageUrl}
                  alt={vehicle.name}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          );

          return (
            <section key={vehicle.id} className={bgClass}>
              <div className="mx-auto grid max-w-[1100px] grid-cols-1 items-center gap-8 px-5 py-12 sm:px-10 sm:py-16 lg:grid-cols-2 lg:gap-16 lg:py-20">
                {imageOnRight ? (
                  <>
                    <div className="order-2 lg:order-1">{textBlock}</div>
                    <div className="order-1 lg:order-2">{imageBlock}</div>
                  </>
                ) : (
                  <>
                    {imageBlock}
                    {textBlock}
                  </>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
