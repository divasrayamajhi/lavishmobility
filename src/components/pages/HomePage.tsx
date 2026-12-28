import React from 'react';
import { ArrowRight, BookOpen, Calendar, MapPin, Phone, Sparkles } from 'lucide-react';
import { CmsSiteContent, HeroSlide, HomeActionTile, HomeTileIcon } from '../../types/cms';
import { KiaLogo, useResolvedMediaUrl, VehicleImage } from '../KiaLogo';

interface HomePageProps {
  heroSlides: HeroSlide[];
  siteContent: CmsSiteContent;
  onNavigate: (hashPath: string) => void;
}

function renderTileIcon(icon: HomeTileIcon, color: string) {
  switch (icon) {
    case 'steering':
      return (
        <svg
          className="h-12 w-12 transition-transform duration-300 group-hover:scale-105"
          style={{ color }}
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="24" cy="24" r="18" />
          <circle cx="24" cy="24" r="4" />
          <path d="M7.5 21.5h12.8M27.7 21.5h12.8M24 28v13.5" strokeLinecap="round" />
        </svg>
      );
    case 'map_pin':
      return (
        <MapPin
          className="h-11 w-11 stroke-[1.5] transition-transform duration-300 group-hover:scale-105"
          style={{ color }}
        />
      );
    case 'book':
      return (
        <BookOpen
          className="h-11 w-11 stroke-[1.4] transition-transform duration-300 group-hover:scale-105"
          style={{ color }}
        />
      );
    case 'calendar':
      return (
        <Calendar
          className="h-11 w-11 stroke-[1.4] transition-transform duration-300 group-hover:scale-105"
          style={{ color }}
        />
      );
    case 'phone':
      return (
        <Phone
          className="h-11 w-11 stroke-[1.4] transition-transform duration-300 group-hover:scale-105"
          style={{ color }}
        />
      );
    case 'kia_logo':
      return (
        <KiaLogo
          className="h-7 w-auto transition-transform duration-300 group-hover:scale-105"
          style={{ color }}
        />
      );
  }
}

const HomeActionTileCard: React.FC<{
  tile: HomeActionTile;
  onOpen: (link: string) => void;
}> = ({ tile, onOpen }) => {
  const customIconSrc = useResolvedMediaUrl(tile.customIconUrl);
  const bgImageSrc = useResolvedMediaUrl(tile.bgImageUrl);
  const isLogoOnly = tile.icon === 'kia_logo' && !tile.title?.trim();

  return (
    <button
      type="button"
      onClick={() => onOpen(tile.link)}
      style={{ backgroundColor: tile.bgColor, color: tile.textColor }}
      className="group relative flex min-h-[168px] flex-col items-center justify-center gap-3.5 overflow-hidden p-5 text-center transition hover:opacity-95 sm:min-h-[260px] sm:gap-5 sm:p-10 lg:min-h-[320px]"
      aria-label={tile.title}
    >
      {bgImageSrc && (
        <>
          <img
            src={bgImageSrc}
            alt={tile.title}
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-[#05141F]/45 transition-colors group-hover:bg-[#05141F]/55" />
        </>
      )}

      <div className="relative z-10 scale-75 sm:scale-100">
        {customIconSrc ? (
          <img
            src={customIconSrc}
            alt=""
            referrerPolicy="no-referrer"
            className="h-12 w-12 object-contain transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          renderTileIcon(tile.icon, bgImageSrc ? '#FFFFFF' : tile.textColor)
        )}
      </div>

      {!isLogoOnly && tile.icon !== 'kia_logo' && (
        <span
          style={
            tile.underline
              ? { borderColor: bgImageSrc ? '#FFFFFF' : tile.textColor, color: bgImageSrc ? '#FFFFFF' : undefined }
              : bgImageSrc
                ? { color: '#FFFFFF' }
                : undefined
          }
          className={
            tile.underline
              ? 'relative z-10 border-b-2 pb-0.5 text-[13px] font-bold tracking-tight sm:text-[15px]'
              : 'relative z-10 text-[13px] font-semibold tracking-tight group-hover:underline underline-offset-4 sm:text-[15px]'
          }
        >
          {tile.title}
        </span>
      )}
    </button>
  );
};

export const HomePage: React.FC<HomePageProps> = ({ heroSlides, siteContent, onNavigate }) => {
  const hp = siteContent.homepage;
  const heroBg =
    hp.heroImageUrl || heroSlides[0]?.imageUrl || '/src/assets/images/hero_kia_ev9_1798353080835.jpg';

  const handleLink = (link: string) => {
    if (!link) return;
    if (/^https?:\/\//i.test(link)) {
      window.location.href = link;
      return;
    }
    onNavigate(link);
  };

  return (
    <div className="bg-white">
      {/* Section 1: Exact kia.com.np Full-Viewport Scenic Hero (No Bottom Car/EMI Bar!) */}
      <section className="relative min-h-[82svh] w-full overflow-hidden bg-[#0B1726] md:min-h-[100svh]">
        <VehicleImage
          src={heroBg}
          alt={hp.heroAlt || 'Kia Nepal Vehicle Lineup'}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0C1D35]/65 via-transparent to-[#05141F]/65" />

        {/* Desktop / Tablet: CMS-Positioned Floating Hero Buttons at Exact (posX%, posY%) */}
        <div className="relative z-10 hidden min-h-[100svh] w-full md:block">
          {hp.heroButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => handleLink(btn.link)}
              style={{
                left: `${Math.max(5, Math.min(95, btn.posX))}%`,
                top: `${Math.max(15, Math.min(90, btn.posY))}%`,
                backgroundColor: btn.bgColor ? `${btn.bgColor}CC` : 'rgba(58,53,51,0.78)',
              }}
              className="group absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-medium text-white backdrop-blur-md transition hover:scale-[1.03] hover:!bg-[#05141F]"
            >
              {btn.badgeText?.trim() && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#C81E2B] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  <Sparkles className="h-2.5 w-2.5" /> {btn.badgeText}
                </span>
              )}
              <span className="whitespace-nowrap">{btn.label}</span>
              <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
            </button>
          ))}
        </div>

        {/* Mobile Fallback Stack for Hero Buttons */}
        <div className="relative z-10 flex min-h-[82svh] flex-col items-stretch justify-end gap-2.5 px-5 pb-10 pt-24 sm:items-start sm:px-6 sm:pb-14 md:hidden">
          {hp.heroButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => handleLink(btn.link)}
              style={{
                backgroundColor: btn.bgColor ? `${btn.bgColor}E0` : 'rgba(58,53,51,0.86)',
              }}
              className="group inline-flex min-h-[44px] items-center justify-between gap-2.5 rounded-full px-4 py-2.5 text-sm font-medium text-white backdrop-blur-md transition hover:!bg-[#05141F] sm:justify-start sm:px-5"
            >
              <span className="flex items-center gap-2 min-w-0">
                {btn.badgeText?.trim() && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#C81E2B] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    <Sparkles className="h-2.5 w-2.5" /> {btn.badgeText}
                  </span>
                )}
                <span className="truncate">{btn.label}</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
            </button>
          ))}
        </div>
      </section>

      {/* Section 2: Exact kia.com.np 50/50 Split + 2x2 Action Tile Grid (100% CMS-Editable) */}
      <section className="grid grid-cols-1 lg:grid-cols-2">
        {/* Left 50%: Editable Architectural Lifestyle Visual */}
        <div
          onClick={() => handleLink(hp.splitImageLink)}
          className="group relative min-h-[280px] cursor-pointer overflow-hidden bg-[#D9D5CE] sm:min-h-[420px] lg:min-h-[640px]"
        >
          <VehicleImage
            src={hp.splitImageUrl}
            alt={hp.splitImageAlt || 'Kia Electric Mobility Nepal'}
            className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
          />
        </div>

        {/* Right 50%: Exact 2x2 Square Action Tile Grid */}
        <div className="grid grid-cols-2">
          {hp.actionTiles.map((tile) => (
            <HomeActionTileCard key={tile.id} tile={tile} onOpen={handleLink} />
          ))}
        </div>
      </section>
    </div>
  );
};
