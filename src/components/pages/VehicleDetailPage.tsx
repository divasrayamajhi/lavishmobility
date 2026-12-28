import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BatteryCharging,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  MapPin,
  MessageSquare,
  Pause,
  Play,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import {
  resolveVariantCard,
  resolveVariantSpecifications,
  resolveVehicleContent,
} from '../../data/vehicleRichData';
import {
  formatNpr,
  HeroHighlightIcon,
  HeroHighlightItem,
  Vehicle,
  VehicleActionButton,
  VehicleActionIcon,
} from '../../types/cms';
import { useResolvedMediaUrl, VehicleImage } from '../KiaLogo';
import { Vehicle360Viewer } from '../Vehicle360Viewer';

export type VehicleDetailTab = 'features' | 'gallery' | 'specifications';

interface VehicleDetailPageProps {
  vehicle: Vehicle;
  initialTab?: VehicleDetailTab;
  initialVariantName?: string;
  onNavigate: (hashPath: string) => void;
}

function renderHeroIcon(icon: HeroHighlightIcon) {
  switch (icon) {
    case 'sunroof':
      return (
        <svg className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="6" y="3" width="12" height="18" rx="3" />
          <path d="M9 7h6v7H9zM12 12V8.5M10.5 10L12 8.5 13.5 10" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'display':
      return (
        <svg className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="3" y="4" width="18" height="12" rx="1.5" />
          <path d="M12 11v6M9 20h6" strokeLinecap="round" />
        </svg>
      );
    case 'battery':
      return <BatteryCharging className="h-6 w-6 text-white stroke-[1.5]" />;
    case 'shield':
      return <ShieldCheck className="h-6 w-6 text-white stroke-[1.5]" />;
    case 'adas':
    default:
      return (
        <svg className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M5 17h14M6 13l1.5-4.5A2 2 0 0 1 9.4 7h5.2a2 2 0 0 1 1.9 1.5L18 13M4 17v-2a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2" />
          <path d="M9 3.5a5 5 0 0 1 6 0M7 1.5a8 8 0 0 1 10 0" strokeLinecap="round" />
        </svg>
      );
  }
}

function renderActionButtonIcon(icon: VehicleActionIcon) {
  switch (icon) {
    case 'brochure':
      return <FileText className="h-7 w-7 stroke-[1.5] text-[#05141F]" />;
    case 'test_drive':
      return (
        <svg className="h-7 w-7 text-[#05141F]" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.4">
          <circle cx="24" cy="24" r="18" />
          <circle cx="24" cy="24" r="4" />
          <path d="M7.5 21.5h12.8M27.7 21.5h12.8M24 28v13.5" strokeLinecap="round" />
        </svg>
      );
    case 'dealer':
      return <MapPin className="h-7 w-7 stroke-[1.5] text-[#05141F]" />;
    case 'quote':
      return <MessageSquare className="h-7 w-7 stroke-[1.5] text-[#05141F]" />;
    case 'link':
    default:
      return <ExternalLink className="h-7 w-7 stroke-[1.5] text-[#05141F]" />;
  }
}

const HeroHighlightCard: React.FC<{ item: HeroHighlightItem }> = ({ item }) => {
  const customIcon = useResolvedMediaUrl(item.customIconUrl);
  return (
    <div className="flex flex-col items-center text-center">
      <div className="mb-2 flex h-10 w-10 items-center justify-center rounded border border-white/25 bg-white/5 sm:mb-2.5 sm:h-11 sm:w-11">
        {customIcon ? (
          <img src={customIcon} alt="" referrerPolicy="no-referrer" className="h-6 w-6 object-contain" />
        ) : (
          renderHeroIcon(item.icon)
        )}
      </div>
      <p className="text-[10px] leading-snug text-white/85 sm:text-[11px]">{item.label}</p>
    </div>
  );
};

const VehicleActionButtonItem: React.FC<{
  btn: VehicleActionButton;
  onClick: () => void;
}> = ({ btn, onClick }) => {
  const customIcon = useResolvedMediaUrl(btn.customIconUrl);
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center justify-center gap-2.5 border-b border-r border-slate-200 px-3 py-5 text-center transition hover:bg-[#F7F7F7] sm:border-b-0 sm:gap-3 sm:py-8 last:border-r-0"
    >
      {customIcon ? (
        <img src={customIcon} alt="" referrerPolicy="no-referrer" className="h-7 w-7 object-contain" />
      ) : (
        renderActionButtonIcon(btn.icon)
      )}
      <span className="text-xs font-bold text-[#05141F] sm:text-[13px]">{btn.label}</span>
    </button>
  );
};

function isEmbeddableVideoIframe(url: string): boolean {
  return /^https:\/\/(www\.)?(youtube\.com\/embed\/|youtube-nocookie\.com\/embed\/|player\.vimeo\.com\/video\/)/i.test(
    url.trim(),
  );
}

function isDirectPlayableVideo(url: string): boolean {
  const u = url.trim().toLowerCase();
  if (!u) return false;
  return (
    u.startsWith('/api/media/') ||
    u.startsWith('data:video/') ||
    /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(u)
  );
}

export const VehicleDetailPage: React.FC<VehicleDetailPageProps> = ({
  vehicle,
  initialTab = 'features',
  initialVariantName,
  onNavigate,
}) => {
  const rich = useMemo(() => resolveVehicleContent(vehicle), [vehicle]);

  const [activeTab, setActiveTab] = useState<VehicleDetailTab>(initialTab);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [exploreIdx, setExploreIdx] = useState(0);
  const [explorePlaying, setExplorePlaying] = useState(false);
  const [activeBullets, setActiveBullets] = useState<Record<number, number>>({});
  const [galleryFilter, setGalleryFilter] = useState<'All' | 'Exterior' | 'Interior'>('All');
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [openSpecSections, setOpenSpecSections] = useState<Record<string, boolean>>({
    Highlights: true,
    Dimensions: true,
    Safety: true,
  });
  const [videoPlaying, setVideoPlaying] = useState(false);
  const resolvedShowcaseVideoUrl = useResolvedMediaUrl(rich.videoShowcase.videoUrl);
  const resolvedShowcasePoster = useResolvedMediaUrl(
    rich.videoShowcase.thumbnailUrl || vehicle.imageUrl,
  );

  const trimScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, vehicle.slug]);

  useEffect(() => {
    if (initialVariantName) {
      const idx = vehicle.variants.findIndex(
        (v) => v.name.toLowerCase() === initialVariantName.toLowerCase(),
      );
      if (idx >= 0) setSelectedVariantIdx(idx);
    } else {
      setSelectedVariantIdx(0);
    }
    setSelectedColorIdx(0);
    setExploreIdx(0);
    setActiveBullets({});
  }, [vehicle.slug, initialVariantName, vehicle.variants]);

  useEffect(() => {
    if (!explorePlaying || rich.exploreSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setExploreIdx((prev) => (prev + 1) % rich.exploreSlides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [explorePlaying, rich.exploreSlides.length]);

  const activeColor = vehicle.colors[selectedColorIdx] || vehicle.colors[0];
  const activeVariant = vehicle.variants[selectedVariantIdx] || vehicle.variants[0];
  const activeExplore = rich.exploreSlides[exploreIdx] || rich.exploreSlides[0];

  // Per-trim full specification sheet & dimensions (e.g. HTK+ vs HTX EV)
  const resolvedTrimSpecs = useMemo(
    () => resolveVariantSpecifications(vehicle, selectedVariantIdx),
    [vehicle, selectedVariantIdx],
  );
  const mergedSpecCategories = resolvedTrimSpecs.specCategories;
  const activeDimensions = resolvedTrimSpecs.dimensions;

  const filteredGallery = useMemo(() => {
    if (galleryFilter === 'All') return rich.gallery;
    return rich.gallery.filter((g) => g.category === galleryFilter);
  }, [rich.gallery, galleryFilter]);

  const switchTab = (tab: VehicleDetailTab, variantName?: string) => {
    setActiveTab(tab);
    const suffix = variantName ? `?tab=${encodeURIComponent(variantName)}` : '';
    onNavigate(`/vehicles/${vehicle.slug}/${tab}${suffix}`);
  };

  const handleActionLink = (link: string) => {
    if (!link) return;
    if (/^https?:\/\//i.test(link)) {
      window.location.href = link;
      return;
    }
    onNavigate(link);
  };

  const scrollTrims = (dir: -1 | 1) => {
    if (!trimScrollRef.current) return;
    trimScrollRef.current.scrollBy({ left: dir * 340, behavior: 'smooth' });
  };

  const toggleSpec = (title: string) => {
    setOpenSpecSections((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const activeSpinFrames = useMemo(() => {
    if (activeColor?.spin360Frames && activeColor.spin360Frames.length > 0) {
      return activeColor.spin360Frames;
    }
    return rich.spin360Frames;
  }, [activeColor, rich.spin360Frames]);

  return (
    <div className="bg-white text-[#05141F]">
      {/* Sticky Vehicle Sub-Nav Bar */}
      <div
        className={`sticky top-16 z-30 border-b ${
          activeTab === 'features'
            ? 'border-white/10 bg-[#05141F] text-white'
            : 'border-slate-200 bg-white text-[#05141F]'
        }`}
      >
        <div className="mx-auto flex h-12 max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-10">
          <span className="truncate text-xs font-semibold tracking-wide opacity-80">
            {vehicle.name}
          </span>
          <div className="ml-auto flex shrink-0 items-center gap-4 sm:gap-7">
            {(
              [
                { id: 'features', label: 'Features' },
                { id: 'gallery', label: 'Gallery' },
                { id: 'specifications', label: 'Specification' },
              ] as const
            ).map((t) => {
              const isSelected = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => switchTab(t.id)}
                  className={`relative py-3 text-xs sm:text-[13px] transition-colors ${
                    isSelected
                      ? 'font-bold'
                      : activeTab === 'features'
                        ? 'text-white/75 hover:text-white'
                        : 'text-slate-500 hover:text-[#05141F]'
                  }`}
                >
                  {t.label}
                  {isSelected && (
                    <span
                      className={`absolute bottom-0 left-0 right-0 h-[2px] ${
                        activeTab === 'features' ? 'bg-white' : 'bg-[#05141F]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: FEATURES                                                   */}
      {/* ================================================================= */}
      {activeTab === 'features' && (
        <div>
          {/* 1. Full-Bleed Vehicle Hero */}
          <section className="relative flex min-h-[460px] flex-col justify-between overflow-hidden bg-[#05141F] text-white sm:min-h-[620px]">
            <VehicleImage
              src={vehicle.imageUrl}
              alt={vehicle.name}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#05141F] via-[#05141F]/35 to-[#05141F]/40" />

            {/* Optional CMS-Editable Safety Rating Card */}
            <div className="relative z-10 mx-auto flex w-full max-w-[1280px] justify-center px-4 pt-6 sm:px-6 sm:pt-10">
              {rich.safetyBadge?.enabled && (
                <div className="flex flex-wrap items-center justify-center gap-3.5 rounded-md border border-white/25 bg-white/85 px-4 py-3 text-[#05141F] backdrop-blur-md shadow-lg sm:gap-5 sm:px-6 sm:py-4">
                  <div className="flex flex-col items-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border-4 border-[#05141F] bg-amber-400 sm:h-12 sm:w-12">
                      <ShieldCheck className="h-5 w-5 text-[#05141F] sm:h-6 sm:w-6" />
                    </div>
                    <span className="mt-1 text-[10px] font-bold tracking-wider">
                      {rich.safetyBadge.title}
                    </span>
                  </div>
                  <div className="space-y-1 text-xs sm:space-y-1.5">
                    <div>
                      <div className="flex items-center gap-0.5 text-indigo-700">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                      <p className="mt-0.5 font-semibold">{rich.safetyBadge.adultScore}</p>
                    </div>
                    <div>
                      <div className="flex items-center gap-0.5 text-amber-500">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                      <p className="mt-0.5 font-semibold">{rich.safetyBadge.childScore}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Hero Overlay: Left Model Title + Tagline | Right Editable Icon Highlights */}
            <div className="relative z-10 mx-auto flex w-full max-w-[1280px] flex-col justify-between gap-6 px-4 pb-8 pt-14 sm:gap-8 sm:px-10 sm:pb-10 sm:pt-24 lg:flex-row lg:items-end">
              <div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-5xl">{vehicle.name}</h1>
                <p className="mt-1.5 text-base text-white/90 sm:mt-2 sm:text-xl">{vehicle.tagline}</p>
              </div>
              <div className="grid grid-cols-3 gap-3 sm:gap-8 lg:max-w-xl">
                {rich.heroHighlights.map((item, idx) => (
                  <HeroHighlightCard key={idx} item={item} />
                ))}
              </div>
            </div>
          </section>

          {/* 2. CMS-Editable Utility Action Strip (Responsive 2x2 on Mobile, 4-Column Row on Desktop) */}
          {rich.actionButtons.length > 0 && (
            <section className="border-b border-slate-200 bg-white">
              <div
                className={`mx-auto grid max-w-[1040px] ${
                  rich.actionButtons.length === 1
                    ? 'grid-cols-1'
                    : rich.actionButtons.length === 2
                      ? 'grid-cols-2'
                      : rich.actionButtons.length === 3
                        ? 'grid-cols-2 sm:grid-cols-3'
                        : 'grid-cols-2 sm:grid-cols-4'
                } border-slate-200`}
              >
                {rich.actionButtons.map((btn) => (
                  <VehicleActionButtonItem
                    key={btn.id}
                    btn={btn}
                    onClick={() => handleActionLink(btn.link)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* 3. DESIGN Section (Interactive 360° Exterior Spin) */}
          <section className="mx-auto max-w-[1200px] px-4 py-12 sm:px-10 sm:py-20">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end sm:gap-6">
              <div>
                <div className="mb-3 h-[2px] w-7 bg-[#05141F]" />
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  DESIGN
                </p>
                <h2 className="mt-1 text-2xl font-extrabold uppercase tracking-tight text-[#05141F] sm:text-3xl">
                  {vehicle.name}
                </h2>
                <p className="mt-1 text-sm text-slate-400">{vehicle.tagline}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="border-b-2 border-[#05141F] pb-1 text-sm font-bold text-[#05141F]">
                  Exterior
                </span>
              </div>
            </div>

            {/* Interactive 360° Exterior Stage */}
            <div className="mt-8 flex flex-col items-center sm:mt-10">
              <div className="w-full max-w-4xl">
                <Vehicle360Viewer
                  frames={activeSpinFrames}
                  fallbackImageUrl={rich.exterior3dImageUrl || vehicle.imageUrl}
                  vehicleName={vehicle.name}
                  rows={rich.spin360Rows}
                  reverseDirection={rich.spin360Reverse}
                />
              </div>

              {/* Exterior Color Swatches Row */}
              {vehicle.colors.length > 0 && (
                <div className="mt-7 flex flex-col items-center gap-3">
                  <p className="text-xs text-slate-500">
                    Colour:{' '}
                    <span className="font-semibold text-[#05141F]">{activeColor?.name}</span>
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    {vehicle.colors.map((c, idx) => (
                      <button
                        key={`${c.name}-${idx}`}
                        type="button"
                        onClick={() => setSelectedColorIdx(idx)}
                        title={c.name}
                        aria-label={c.name}
                        className={`h-7 w-7 rounded-full border border-slate-300 transition ${
                          selectedColorIdx === idx
                            ? 'ring-2 ring-[#05141F] ring-offset-2'
                            : 'hover:scale-110'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 4. Interactive "Explore the world of ..." Timeline Showcase */}
          {rich.exploreSlides.length > 0 && activeExplore && (
            <section className="mx-auto max-w-[1280px] px-4 py-10 sm:px-10 sm:py-12">
              <h2 className="mb-5 text-2xl font-bold tracking-tight text-[#05141F] sm:mb-6 sm:text-3xl">
                {rich.exploreHeading}
              </h2>

              <div className="relative overflow-hidden border border-slate-200 bg-[#05141F] md:border-0">
                <div className="relative aspect-[16/10] w-full sm:aspect-[16/9] md:min-h-[420px]">
                  <VehicleImage
                    src={activeExplore.imageUrl}
                    alt={activeExplore.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

                  {/* Desktop Floating Info Card */}
                  <div className="hidden md:block md:absolute md:right-10 md:top-1/2 md:z-10 md:max-w-xs md:-translate-y-1/2 md:bg-white md:p-8 md:text-[#05141F] md:shadow-xl">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C81E2B]">
                      EXPLORE
                    </p>
                    <h3 className="mt-2.5 text-base font-bold leading-snug text-[#05141F]">
                      {activeExplore.title}
                    </h3>
                    <p className="mt-3 text-[13px] leading-relaxed text-slate-600">
                      {activeExplore.description}
                    </p>
                  </div>

                  {/* Bottom Horizontal Timeline Scrubber */}
                  <div className="absolute bottom-0 left-0 right-0 z-10 px-4 pb-4 pt-8 sm:px-10 sm:pb-5 sm:pt-10">
                    <div className="flex items-start gap-3 sm:gap-4">
                      <button
                        type="button"
                        onClick={() => setExplorePlaying((p) => !p)}
                        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/70 text-white hover:bg-white hover:text-[#05141F]"
                        aria-label={explorePlaying ? 'Pause' : 'Play'}
                      >
                        {explorePlaying ? (
                          <Pause className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="ml-0.5 h-3.5 w-3.5" />
                        )}
                      </button>

                      <div className="no-scrollbar relative flex-1 overflow-x-auto pb-1">
                        <div className="relative flex min-w-[520px] items-start justify-between sm:min-w-[640px]">
                          <div className="absolute left-3 right-3 top-2.5 h-[1px] bg-white/45" />
                          {rich.exploreSlides.map((slide, idx) => {
                            const isCurrent = idx === exploreIdx;
                            return (
                              <button
                                key={`${slide.title}-${idx}`}
                                type="button"
                                onClick={() => setExploreIdx(idx)}
                                className="group relative z-10 flex w-24 flex-col items-center px-1 text-center sm:w-28"
                              >
                                <span
                                  className={`mb-2 rounded-full transition-colors sm:mb-2.5 ${
                                    isCurrent
                                      ? 'h-4 w-4 bg-white ring-4 ring-white/30'
                                      : 'mt-1 h-2 w-2 bg-white/70 group-hover:bg-white'
                                  }`}
                                />
                                <span
                                  className={`line-clamp-2 text-[10px] leading-tight transition sm:line-clamp-3 ${
                                    isCurrent ? 'font-semibold text-white' : 'text-white/70 group-hover:text-white'
                                  }`}
                                >
                                  {slide.title}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Mobile Docked Info Card (Never overlaps the timeline scrubber) */}
                <div className="bg-white p-5 text-[#05141F] md:hidden">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C81E2B]">
                    EXPLORE
                  </p>
                  <h3 className="mt-1.5 text-base font-bold leading-snug text-[#05141F]">
                    {activeExplore.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-slate-600">
                    {activeExplore.description}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* 5. Alternating Feature Sections — EACH Feature Bullet Line Switches to Its Own Editable Image */}
          {rich.featureSections.map((band, bandIdx) => {
            const selectedBulletIdx = activeBullets[bandIdx] ?? 0;
            const activeItem = band.items[selectedBulletIdx] || band.items[0];
            const isDark = band.theme === 'dark';

            const textCol = (
              <div className="flex flex-col justify-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  {band.kicker}
                </p>
                <h3
                  className={`mt-2 text-2xl font-bold leading-tight tracking-tight sm:text-3xl ${
                    isDark ? 'text-white' : 'text-[#05141F]'
                  }`}
                >
                  {band.heading}
                </h3>
                <div
                  className={`my-6 h-[1px] w-full ${isDark ? 'bg-white/20' : 'bg-slate-300'}`}
                />
                <ul className="space-y-3.5">
                  {band.items.map((item, bIdx) => {
                    const isActive = selectedBulletIdx === bIdx;
                    return (
                      <li key={`${item.text}-${bIdx}`}>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveBullets((prev) => ({ ...prev, [bandIdx]: bIdx }))
                          }
                          className="flex items-start gap-2.5 text-left text-[14px] leading-snug transition"
                        >
                          <span
                            className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                              isActive
                                ? 'bg-[#C81E2B]'
                                : isDark
                                  ? 'bg-white/60'
                                  : 'bg-[#05141F]'
                            }`}
                          />
                          <span
                            className={
                              isActive
                                ? `${isDark ? 'text-white' : 'text-[#05141F]'} font-semibold underline underline-offset-4`
                                : isDark
                                  ? 'text-slate-300 hover:text-white'
                                  : 'text-slate-700 hover:text-[#05141F]'
                            }
                          >
                            {item.text}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );

            const mediaCol = (
              <div className="flex flex-col items-center">
                <div className="aspect-[16/10] w-full overflow-hidden bg-slate-900">
                  <VehicleImage
                    src={activeItem?.imageUrl || vehicle.imageUrl}
                    alt={activeItem?.text || `${vehicle.name} ${band.kicker}`}
                    className="h-full w-full object-cover"
                  />
                </div>
                <p
                  className={`mt-4 max-w-lg text-center text-[12px] leading-relaxed ${
                    isDark ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  {activeItem?.caption?.trim() || band.caption}
                </p>
              </div>
            );

            return (
              <section
                key={`${band.kicker}-${bandIdx}`}
                className={isDark ? 'bg-[#05141F] text-white' : 'bg-white text-[#05141F]'}
              >
                <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-8 px-5 py-12 sm:gap-10 sm:px-10 sm:py-20 lg:grid-cols-2 lg:gap-16">
                  {band.imagePosition === 'left' ? (
                    <>
                      {mediaCol}
                      {textCol}
                    </>
                  ) : (
                    <>
                      {textCol}
                      {mediaCol}
                    </>
                  )}
                </div>
              </section>
            );
          })}

          {/* 6. Cinematic Video Showcase Band (Supports Uploaded MP4/WebM/MOV Videos & Embed URLs) */}
          <section className="bg-[#05141F] px-6 py-16 text-white sm:px-10">
            <div className="mx-auto max-w-[1040px]">
              <div className="relative aspect-[16/9] overflow-hidden border border-white/10 bg-black">
                {videoPlaying && resolvedShowcaseVideoUrl && isDirectPlayableVideo(resolvedShowcaseVideoUrl) ? (
                  <video
                    src={resolvedShowcaseVideoUrl}
                    poster={resolvedShowcasePoster || undefined}
                    controls
                    autoPlay
                    playsInline
                    className="h-full w-full object-contain bg-black"
                  />
                ) : videoPlaying && resolvedShowcaseVideoUrl && isEmbeddableVideoIframe(resolvedShowcaseVideoUrl) ? (
                  <iframe
                    src={resolvedShowcaseVideoUrl}
                    title={rich.videoShowcase.title || `${vehicle.name} Video`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                ) : (
                  <>
                    <VehicleImage
                      src={rich.videoShowcase.thumbnailUrl || vehicle.imageUrl}
                      alt={rich.videoShowcase.title}
                      className={`h-full w-full object-cover transition duration-700 ${
                        videoPlaying ? 'scale-105 opacity-75' : 'opacity-65'
                      }`}
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            resolvedShowcaseVideoUrl &&
                            !isDirectPlayableVideo(resolvedShowcaseVideoUrl) &&
                            !isEmbeddableVideoIframe(resolvedShowcaseVideoUrl) &&
                            /^https?:\/\//i.test(resolvedShowcaseVideoUrl)
                          ) {
                            window.location.href = resolvedShowcaseVideoUrl;
                          } else {
                            setVideoPlaying((p) => !p);
                          }
                        }}
                        className="flex h-16 w-16 items-center justify-center rounded-full bg-[#C81E2B] text-white shadow-xl transition hover:scale-105"
                        aria-label={videoPlaying ? 'Pause showcase' : 'Play showcase'}
                      >
                        {videoPlaying ? (
                          <Pause className="h-7 w-7" />
                        ) : (
                          <Play className="ml-1 h-7 w-7 fill-current" />
                        )}
                      </button>
                      <p className="mt-5 max-w-xl text-sm font-semibold text-white/95 sm:text-base">
                        {rich.videoShowcase.title}
                      </p>
                      {videoPlaying && !resolvedShowcaseVideoUrl && (
                        <p className="mt-2 text-xs text-slate-300">
                          Previewing {vehicle.name} Nepal launch showcase · Visit your nearest Kia showroom for a live experience.
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </section>

          {/* 7. "Meet the Family" Trim Carousel (100% CMS-Editable Cards + Direct Spec-Sheet Link) */}
          <section className="mx-auto max-w-[1280px] px-6 py-20 sm:px-10">
            <div className="flex flex-col items-center text-center">
              <div className="mb-4 h-[2px] w-7 bg-[#05141F]" />
              <h2 className="text-3xl font-bold tracking-tight text-[#05141F] sm:text-4xl">
                {rich.trimSectionTitle}
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                {vehicle.variants.length}{' '}
                {vehicle.variants.length === 1 ? 'Trim' : 'Trims'} Available
              </p>
            </div>

            <div className="relative mt-12">
              <button
                type="button"
                onClick={() => scrollTrims(-1)}
                className="absolute -left-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-[#05141F] shadow hover:bg-[#05141F] hover:text-white md:flex"
                aria-label="Previous trim"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => scrollTrims(1)}
                className="absolute -right-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-[#05141F] shadow hover:bg-[#05141F] hover:text-white md:flex"
                aria-label="Next trim"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              <div
                ref={trimScrollRef}
                className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 sm:gap-6"
              >
                {vehicle.variants.map((variant, vIdx) => {
                  const trimMeta = resolveVariantCard(vehicle, vIdx);

                  return (
                    <div
                      key={`${variant.name}-${vIdx}`}
                      className="flex w-[84vw] max-w-[340px] shrink-0 snap-start flex-col border border-slate-200 bg-white shadow-sm sm:w-[340px]"
                    >
                      <div className="bg-[#05141F] px-6 py-6 text-white">
                        <h3 className="text-2xl font-bold tracking-tight">{variant.name}</h3>
                        <p className="mt-1.5 text-lg font-medium text-slate-200">
                          {formatNpr(variant.priceNpr)}
                        </p>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-6">
                        <div>
                          <div className="flex items-center gap-2">
                            {trimMeta.colors.map((hex, cIdx) => (
                              <span
                                key={cIdx}
                                className="h-4 w-4 rounded-full border border-slate-300"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          <p className="mt-5 text-xs font-bold text-[#05141F]">Features</p>
                          <ul className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-slate-600">
                            {trimMeta.features.map((feat, fIdx) => (
                              <li key={fIdx}>{feat}</li>
                            ))}
                          </ul>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedVariantIdx(vIdx);
                            switchTab('specifications', variant.name);
                          }}
                          className="mt-8 inline-flex w-full items-center justify-center gap-1.5 border border-[#05141F] py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-[#05141F] transition hover:bg-[#05141F] hover:text-white"
                        >
                          {trimMeta.specsButtonLabel} <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: GALLERY                                                    */}
      {/* ================================================================= */}
      {activeTab === 'gallery' && (
        <section className="mx-auto max-w-[1280px] px-6 py-10 sm:px-10 sm:py-14">
          <div className="flex items-center gap-6 border-b border-slate-200">
            {(['All', 'Exterior', 'Interior'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setGalleryFilter(filter)}
                className={`border-b-2 pb-3 text-sm transition ${
                  galleryFilter === filter
                    ? 'border-[#05141F] font-bold text-[#05141F]'
                    : 'border-transparent text-slate-500 hover:text-[#05141F]'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredGallery.map((item, idx) => (
              <button
                key={`${item.caption}-${idx}`}
                type="button"
                onClick={() => setLightboxUrl(item.url)}
                className="group relative aspect-square overflow-hidden bg-[#F7F7F7] text-left"
              >
                <VehicleImage
                  src={item.url}
                  alt={item.caption}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent p-4 opacity-0 transition group-hover:opacity-100">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-white/75">
                    {item.category}
                  </span>
                  <p className="text-xs font-medium text-white">{item.caption}</p>
                </div>
              </button>
            ))}
          </div>

          {lightboxUrl && (
            <div
              onClick={() => setLightboxUrl(null)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
            >
              <button
                type="button"
                onClick={() => setLightboxUrl(null)}
                className="absolute right-6 top-6 rounded-full bg-white/10 p-2 text-white hover:bg-white/25"
                aria-label="Close image"
              >
                <X className="h-6 w-6" />
              </button>
              <VehicleImage
                src={lightboxUrl}
                alt={vehicle.name}
                className="max-h-[85vh] max-w-5xl object-contain"
              />
            </div>
          )}
        </section>
      )}

      {/* ================================================================= */}
      {/* TAB 3: SPECIFICATION (Direct from Trim Family & Per-Model Editable) */}
      {/* ================================================================= */}
      {activeTab === 'specifications' && (
        <section className="mx-auto max-w-[1200px] px-4 py-8 sm:px-10 sm:py-12">
          {/* Top Variant Tabs */}
          <div className="no-scrollbar flex items-center gap-5 overflow-x-auto border-b border-slate-200 sm:gap-7">
            {vehicle.variants.map((v, idx) => (
              <button
                key={`${v.name}-${idx}`}
                type="button"
                onClick={() => setSelectedVariantIdx(idx)}
                className={`whitespace-nowrap border-b-2 pb-3 text-sm transition ${
                  selectedVariantIdx === idx
                    ? 'border-[#05141F] font-bold text-[#05141F]'
                    : 'border-transparent text-slate-500 hover:text-[#05141F]'
                }`}
              >
                {v.name}
              </button>
            ))}
          </div>

          {/* Split Variant Summary Header */}
          {activeVariant && (
            <div className="grid grid-cols-1 items-center gap-8 py-8 sm:gap-10 sm:py-12 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <h1 className="text-2xl font-bold tracking-tight text-[#05141F] sm:text-4xl">
                  {activeVariant.name}
                </h1>
                <p className="mt-2 text-lg font-bold text-[#05141F] sm:mt-3 sm:text-xl">
                  {formatNpr(activeVariant.priceNpr)}
                </p>
                <p className="mt-1 text-xs text-slate-500">Starting Price*</p>

                <div className="mt-5 flex items-center gap-2">
                  {(activeVariant.colors && activeVariant.colors.length > 0
                    ? activeVariant.colors
                    : vehicle.colors.slice(0, 5).map((c) => c.hex)
                  ).map((hex, cIdx) => (
                    <span
                      key={cIdx}
                      className="h-4 w-4 rounded-full border border-slate-300"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>

                <div className="mt-6 space-y-2.5 text-sm sm:mt-8">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <span className="text-slate-600">Overall Length</span>
                    <span className="font-medium text-[#05141F]">{activeDimensions.length}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <span className="text-slate-600">Overall Width</span>
                    <span className="font-medium text-[#05141F]">{activeDimensions.width}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <span className="text-slate-600">Overall Height</span>
                    <span className="font-medium text-[#05141F]">{activeDimensions.height}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-slate-600">Powertrain &amp; Transmission</span>
                    <span className="text-right font-medium text-[#05141F]">
                      {activeVariant.powertrain} · {activeVariant.transmission}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center lg:col-span-6">
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#F7F7F7]">
                  <VehicleImage
                    src={vehicle.imageUrl}
                    alt={`${vehicle.name} ${activeVariant.name}`}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Per-Model & Per-Variant Expandable Specification Accordions */}
          <div className="mt-6 divide-y divide-slate-200 border-t border-slate-200">
            {mergedSpecCategories.map((cat) => {
              const isOpen = Boolean(openSpecSections[cat.title]);
              return (
                <div key={cat.title} className="py-2">
                  <button
                    type="button"
                    onClick={() => toggleSpec(cat.title)}
                    className={`flex w-full items-center justify-between px-4 py-4 text-left text-base font-bold text-[#05141F] transition ${
                      isOpen ? 'border border-[#05141F] bg-white' : 'hover:bg-[#F7F7F7]'
                    }`}
                  >
                    <span>{cat.title}</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${
                        isOpen ? 'rotate-180' : '-rotate-90'
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="divide-y divide-slate-200 px-4 py-3">
                      {cat.rows.map((row, rIdx) => (
                        <div
                          key={`${row.label}-${rIdx}`}
                          className="flex flex-col justify-between gap-1 py-4 text-sm sm:flex-row sm:items-center"
                        >
                          <span className="font-bold text-[#05141F]">{row.label}</span>
                          <span className="text-slate-700 sm:text-right">{row.value}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
