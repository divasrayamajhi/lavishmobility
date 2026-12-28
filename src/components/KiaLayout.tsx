import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import {
  BUILT_IN_PAGE_ROUTES,
  isAdminLink,
  normalizeInternalLink,
} from '../data/siteContentDefaults';
import { CmsMenuGroup, CmsSiteContent, formatNpr, NavLinkItem, SiteSettings, Vehicle } from '../types/cms';
import { KiaLogo, useResolvedMediaUrl, VehicleImage } from './KiaLogo';

function buildDeletedRoutesSet(siteContent: CmsSiteContent): Set<string> {
  const deleted = new Set<string>();
  for (const key of siteContent.pages.deletedPages || []) {
    for (const r of BUILT_IN_PAGE_ROUTES[key] || []) {
      deleted.add(r.toLowerCase());
    }
  }
  return deleted;
}

function isLinkHiddenByDeletedPage(link: string, deletedRoutes: Set<string>): boolean {
  if (isAdminLink(link)) return true;
  const norm = normalizeInternalLink(link).split('?')[0].replace(/\/+$/, '').toLowerCase();
  return deletedRoutes.has(norm);
}

function mergeMenuWithCustomPages(
  baseLinks: NavLinkItem[],
  group: CmsMenuGroup,
  siteContent: CmsSiteContent,
  deletedRoutes: Set<string>,
): NavLinkItem[] {
  const filtered = baseLinks.filter((item) => !isLinkHiddenByDeletedPage(item.link, deletedRoutes));
  const seen = new Set(
    filtered.map((item) => normalizeInternalLink(item.link).replace(/\/+$/, '').toLowerCase()),
  );
  const extras: NavLinkItem[] = (siteContent.customPages || [])
    .filter((cp) => cp.isActive && cp.showInHeaderMenu && cp.menuGroup === group)
    .filter((cp) => !seen.has(normalizeInternalLink(cp.slug).replace(/\/+$/, '').toLowerCase()))
    .map((cp) => ({
      label: cp.title,
      desc: cp.menuDescription || cp.subtitle || '',
      link: normalizeInternalLink(cp.slug),
    }));
  return [...filtered, ...extras];
}

export type NavSection = 'vehicle' | 'buy' | 'service' | 'discover' | null;

interface KiaHeaderProps {
  transparentOverHero?: boolean;
  activeSection?: NavSection;
  vehicles: Vehicle[];
  siteContent: CmsSiteContent;
  onNavigate: (hashPath: string) => void;
}

export const KiaHeader: React.FC<KiaHeaderProps> = ({
  transparentOverHero = false,
  activeSection = null,
  vehicles,
  siteContent,
  onNavigate,
}) => {
  const [openMenu, setOpenMenu] = useState<NavSection>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<NavSection>('vehicle');
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const nav = siteContent.navigation;
  const resolvedDarkLogo = useResolvedMediaUrl(nav.logoUrl);
  const resolvedLightLogo = useResolvedMediaUrl(nav.logoLightUrl);
  const logoHeightPx = Math.max(16, Math.min(48, Number(nav.logoHeightPx) || 24));
  const deletedRoutes = useMemo(() => buildDeletedRoutesSet(siteContent), [siteContent]);
  const buyLinks = useMemo(
    () => mergeMenuWithCustomPages(nav.buyLinks, 'Buy', siteContent, deletedRoutes),
    [nav.buyLinks, siteContent, deletedRoutes],
  );
  const serviceLinks = useMemo(
    () => mergeMenuWithCustomPages(nav.serviceLinks, 'Service', siteContent, deletedRoutes),
    [nav.serviceLinks, siteContent, deletedRoutes],
  );
  const discoverLinks = useMemo(
    () => mergeMenuWithCustomPages(nav.discoverLinks, 'Discover Kia', siteContent, deletedRoutes),
    [nav.discoverLinks, siteContent, deletedRoutes],
  );

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled((prev) => (prev ? y > 18 : y > 48));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const isTransparent = transparentOverHero && !scrolled && !openMenu && !mobileOpen;

  const go = (path: string) => {
    setOpenMenu(null);
    setMobileOpen(false);
    if (/^https?:\/\//i.test(path)) {
      window.location.href = path;
      return;
    }
    onNavigate(path);
  };

  return (
    <header
      ref={headerRef}
      className={`${
        transparentOverHero ? 'fixed left-0 right-0 top-0' : 'sticky top-0'
      } z-50 border-b transition-colors duration-200 ${
        isTransparent
          ? 'border-transparent bg-gradient-to-b from-[#05141F]/65 via-[#05141F]/25 to-transparent text-white'
          : 'border-slate-200 bg-white text-[#05141F]'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-4 sm:px-8">
        <button
          type="button"
          onClick={() => go('/')}
          className="flex shrink-0 items-center focus:outline-none"
          aria-label="Kia Nepal Home"
        >
          {(() => {
            const activeLogoSrc = isTransparent
              ? resolvedLightLogo || resolvedDarkLogo
              : resolvedDarkLogo || resolvedLightLogo;
            if (activeLogoSrc) {
              return (
                <img
                  src={activeLogoSrc}
                  alt="Site Logo"
                  referrerPolicy="no-referrer"
                  style={{ height: `${logoHeightPx}px` }}
                  className="w-auto max-w-[180px] object-contain"
                />
              );
            }
            return (
              <KiaLogo
                style={{ height: `${logoHeightPx}px` }}
                className={`w-auto ${isTransparent ? 'text-white' : 'text-[#05141F]'}`}
              />
            );
          })()}
        </button>

        {/* Center: CMS-Editable 4-Item kia.com.np Navigation */}
        <nav className="hidden items-center gap-8 md:flex">
          {(
            [
              { id: 'vehicle', label: nav.vehicleLabel },
              { id: 'buy', label: nav.buyLabel },
              { id: 'service', label: nav.serviceLabel },
              { id: 'discover', label: nav.discoverLabel },
            ] as const
          ).map((item) => {
            const isOpen = openMenu === item.id;
            const isActive = activeSection === item.id || isOpen;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setOpenMenu(isOpen ? null : item.id)}
                className={`whitespace-nowrap py-2 text-[14px] transition-colors ${
                  isActive
                    ? isTransparent
                      ? 'font-bold text-white'
                      : 'font-bold text-[#05141F]'
                    : isTransparent
                      ? 'font-normal text-white/85 hover:text-white'
                      : 'font-normal text-[#05141F]/75 hover:text-[#05141F]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex w-auto items-center justify-end md:w-[88px]">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center md:hidden"
            aria-label="Toggle Menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Desktop Dropdown Panel: Vehicle Mega-Menu */}
      {openMenu === 'vehicle' && (
        <div className="border-t border-slate-200 bg-white text-[#05141F] shadow-xl">
          <div className="mx-auto max-w-[1280px] px-8 py-8">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                {nav.vehicleMenuTitle}
              </p>
              <button
                type="button"
                onClick={() => go(nav.vehicleMenuCtaLink)}
                className="text-xs font-semibold text-[#05141F] underline underline-offset-4 hover:text-[#BB162B]"
              >
                {nav.vehicleMenuCtaLabel}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
              {vehicles.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => go(`/vehicles/${v.slug}/features`)}
                  className="group flex flex-col border border-slate-100 bg-[#F7F7F7] p-4 text-left transition hover:border-[#05141F]"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-slate-200">
                    <VehicleImage
                      src={v.imageUrl}
                      alt={v.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#05141F]">{v.name}</span>
                    <span className="text-[11px] font-semibold uppercase text-slate-500">
                      {v.category}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Starting {formatNpr(v.startingPriceNpr)}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Desktop Dropdown Panel: Buy */}
      {openMenu === 'buy' && (
        <div className="border-t border-slate-200 bg-white text-[#05141F] shadow-xl">
          <div className="mx-auto grid max-w-3xl grid-cols-2 gap-3 px-8 py-7 sm:grid-cols-3">
            {buyLinks.map((item, idx) => (
              <button
                key={`${item.link}-${idx}`}
                type="button"
                onClick={() => go(item.link)}
                className="group border border-transparent p-3.5 text-left transition hover:border-slate-200 hover:bg-[#F7F7F7]"
              >
                <p className="text-sm font-bold text-[#05141F] group-hover:underline">
                  {item.label}
                </p>
                <p className="mt-1 text-xs text-slate-500">{item.desc}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Desktop Dropdown Panel: Service */}
      {openMenu === 'service' && (
        <div className="border-t border-slate-200 bg-white text-[#05141F] shadow-xl">
          <div className="mx-auto grid max-w-3xl grid-cols-2 gap-3 px-8 py-7 sm:grid-cols-4">
            {serviceLinks.map((item, idx) => (
              <button
                key={`${item.link}-${idx}`}
                type="button"
                onClick={() => go(item.link)}
                className="group border border-transparent p-3.5 text-left transition hover:border-slate-200 hover:bg-[#F7F7F7]"
              >
                <p className="text-sm font-bold text-[#05141F] group-hover:underline">
                  {item.label}
                </p>
                <p className="mt-1 text-xs text-slate-500">{item.desc}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Desktop Dropdown Panel: Discover Kia */}
      {openMenu === 'discover' && (
        <div className="border-t border-slate-200 bg-white text-[#05141F] shadow-xl">
          <div className="mx-auto grid max-w-3xl grid-cols-2 gap-3 px-8 py-7 sm:grid-cols-4">
            {discoverLinks.map((item, idx) => (
              <button
                key={`${item.link}-${idx}`}
                type="button"
                onClick={() => go(item.link)}
                className="group border border-transparent p-3.5 text-left transition hover:border-slate-200 hover:bg-[#F7F7F7]"
              >
                <p className="text-sm font-bold text-[#05141F] group-hover:underline">
                  {item.label}
                </p>
                <p className="mt-1 text-xs text-slate-500">{item.desc}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer with Collapsible Accordions */}
      {mobileOpen && (
        <div className="max-h-[calc(100svh-4rem)] overflow-y-auto border-t border-slate-200 bg-white text-[#05141F] shadow-xl md:hidden">
          <div className="divide-y divide-slate-100 px-5 py-2 text-sm">
            {/* Vehicle Accordion */}
            <div className="py-2">
              <button
                type="button"
                onClick={() => setMobileSection(mobileSection === 'vehicle' ? null : 'vehicle')}
                className="flex w-full min-h-[44px] items-center justify-between text-left text-xs font-bold uppercase tracking-[0.12em] text-[#05141F]"
              >
                <span>{nav.vehicleLabel}</span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-500 transition-transform ${
                    mobileSection === 'vehicle' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {mobileSection === 'vehicle' && (
                <div className="mt-2 space-y-2 pb-3">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {vehicles.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => go(`/vehicles/${v.slug}/features`)}
                        className="flex items-center gap-3 border border-slate-100 bg-[#F7F7F7] p-2.5 text-left active:bg-slate-200"
                      >
                        <div className="h-12 w-20 shrink-0 overflow-hidden bg-slate-200">
                          <VehicleImage
                            src={v.imageUrl}
                            alt={v.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-[#05141F]">{v.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {v.category} · {formatNpr(v.startingPriceNpr)}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => go(nav.vehicleMenuCtaLink)}
                    className="inline-block pt-1 text-xs font-semibold text-[#05141F] underline underline-offset-4"
                  >
                    {nav.vehicleMenuCtaLabel}
                  </button>
                </div>
              )}
            </div>

            {/* Buy / Service / Discover Accordions */}
            {(
              [
                { id: 'buy' as const, label: nav.buyLabel, items: buyLinks },
                { id: 'service' as const, label: nav.serviceLabel, items: serviceLinks },
                { id: 'discover' as const, label: nav.discoverLabel, items: discoverLinks },
              ] as const
            ).map((sec) => {
              const isOpen = mobileSection === sec.id;
              return (
                <div key={sec.id} className="py-2">
                  <button
                    type="button"
                    onClick={() => setMobileSection(isOpen ? null : sec.id)}
                    className="flex w-full min-h-[44px] items-center justify-between text-left text-xs font-bold uppercase tracking-[0.12em] text-[#05141F]"
                  >
                    <span>{sec.label}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-500 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="mt-1 flex flex-col gap-1 pb-2">
                      {sec.items
                        .filter((item) => !isAdminLink(item.link))
                        .map((item, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => go(item.link)}
                            className="min-h-[42px] px-2 py-2 text-left active:bg-slate-100"
                          >
                            <span className="block text-sm font-semibold text-[#05141F]">
                              {item.label}
                            </span>
                            {item.desc && (
                              <span className="mt-0.5 block text-xs text-slate-500">
                                {item.desc}
                              </span>
                            )}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
};

interface KiaFooterProps {
  settings: SiteSettings;
  siteContent: CmsSiteContent;
  onNavigate: (hashPath: string) => void;
}

const FooterSocialIcon: React.FC<{
  href: string;
  label: string;
  customIconUrl?: string;
  onInternalGo: (link: string) => void;
  fallbackSvg: React.ReactNode;
}> = ({ href, label, customIconUrl, onInternalGo, fallbackSvg }) => {
  const resolvedIcon = useResolvedMediaUrl(customIconUrl);
  const target = href || '/contact-us';
  return (
    <a
      href={target}
      onClick={(e) => {
        if (!/^https?:\/\//i.test(target)) {
          e.preventDefault();
          onInternalGo(target);
        }
      }}
      aria-label={label}
      className="flex h-6 w-6 items-center justify-center hover:text-white"
    >
      {resolvedIcon ? (
        <img
          src={resolvedIcon}
          alt={label}
          referrerPolicy="no-referrer"
          className="h-4 w-4 object-contain opacity-85 transition hover:opacity-100"
        />
      ) : (
        fallbackSvg
      )}
    </a>
  );
};

export const KiaFooter: React.FC<KiaFooterProps> = ({ settings, siteContent, onNavigate }) => {
  const ft = siteContent.footer;
  const nav = siteContent.navigation;
  const resolvedLightLogo = useResolvedMediaUrl(nav.logoLightUrl || nav.logoUrl);
  const logoHeightPx = Math.max(16, Math.min(48, Number(nav.logoHeightPx) || 24));
  const deletedRoutes = useMemo(() => buildDeletedRoutesSet(siteContent), [siteContent]);

  const footerServiceLinks = useMemo(
    () => ft.serviceLinks.filter((item) => !isLinkHiddenByDeletedPage(item.link, deletedRoutes)),
    [ft.serviceLinks, deletedRoutes],
  );

  const footerAboutLinks = useMemo(() => {
    const base = ft.aboutLinks.filter(
      (item) => !isLinkHiddenByDeletedPage(item.link, deletedRoutes),
    );
    const seen = new Set(
      base.map((i) => normalizeInternalLink(i.link).replace(/\/+$/, '').toLowerCase()),
    );
    const customFooter = (siteContent.customPages || [])
      .filter((cp) => cp.isActive && cp.showInFooter)
      .filter((cp) => !seen.has(normalizeInternalLink(cp.slug).replace(/\/+$/, '').toLowerCase()))
      .map((cp) => ({ label: cp.title, link: normalizeInternalLink(cp.slug) }));
    return [...base, ...customFooter];
  }, [ft.aboutLinks, siteContent.customPages, deletedRoutes]);

  const deletedPages = siteContent.pages.deletedPages || [];
  const showTerms = !deletedPages.includes('terms');
  const showPrivacy = !deletedPages.includes('privacy');

  const go = (link: string) => {
    if (!link) return;
    if (/^https?:\/\//i.test(link)) {
      window.location.href = link;
      return;
    }
    onNavigate(link);
  };

  return (
    <footer className="bg-[#05141F] text-white">
      <div className="mx-auto max-w-[1280px] px-6 pb-10 pt-16 sm:px-10">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          <div className="md:col-span-4">
            <button
              type="button"
              onClick={() => go('/')}
              aria-label="Kia Nepal Home"
              className="focus:outline-none"
            >
              {resolvedLightLogo ? (
                <img
                  src={resolvedLightLogo}
                  alt={settings.brandName}
                  referrerPolicy="no-referrer"
                  style={{ height: `${logoHeightPx}px` }}
                  className="w-auto max-w-[180px] object-contain"
                />
              ) : (
                <KiaLogo className="h-5 w-auto text-white" />
              )}
            </button>
            <p className="mt-6 max-w-xs text-[13px] leading-relaxed text-slate-400">
              {ft.description ||
                `${settings.tagline}. ${settings.brandName} offers a full range of vehicles — from electric to SUVs and commercial vehicles.`}
            </p>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              {ft.serviceHeading}
            </h3>
            <ul className="mt-4 space-y-3 text-[13px] text-slate-200">
              {footerServiceLinks.map((item, idx) => (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => go(item.link)}
                    className="hover:text-white hover:underline"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              {ft.aboutHeading}
            </h3>
            <ul className="mt-4 space-y-3 text-[13px] text-slate-200">
              {footerAboutLinks.map((item, idx) => (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => go(item.link)}
                    className="hover:text-white hover:underline"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-5 border-t border-white/10 pt-7 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5 text-slate-400">
            <FooterSocialIcon
              href={ft.socialLinks.facebook}
              label="Facebook"
              customIconUrl={ft.socialIcons?.facebook}
              onInternalGo={go}
              fallbackSvg={
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24"><path d="M12 2C6.477 2 2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.879V14.89h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.989C18.343 21.129 22 16.99 22 12c0-5.523-4.477-10-10-10z"/></svg>
              }
            />
            <FooterSocialIcon
              href={ft.socialLinks.instagram}
              label="Instagram"
              customIconUrl={ft.socialIcons?.instagram}
              onInternalGo={go}
              fallbackSvg={
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0 3.675a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zm0 10.162a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/></svg>
              }
            />
            <FooterSocialIcon
              href={ft.socialLinks.tiktok}
              label="TikTok"
              customIconUrl={ft.socialIcons?.tiktok}
              onInternalGo={go}
              fallbackSvg={
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>
              }
            />
            <FooterSocialIcon
              href={ft.socialLinks.youtube}
              label="YouTube"
              customIconUrl={ft.socialIcons?.youtube}
              onInternalGo={go}
              fallbackSvg={
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>
              }
            />
            <FooterSocialIcon
              href={ft.socialLinks.linkedin}
              label="LinkedIn"
              customIconUrl={ft.socialIcons?.linkedin}
              onInternalGo={go}
              fallbackSvg={
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>
              }
            />
            <FooterSocialIcon
              href={ft.socialLinks.x}
              label="X"
              customIconUrl={ft.socialIcons?.x}
              onInternalGo={go}
              fallbackSvg={
                <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              }
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-slate-400">
            {showTerms && (
              <button type="button" onClick={() => go('/terms-of-use')} className="hover:text-white">
                Terms of Use
              </button>
            )}
            {showPrivacy && (
              <button type="button" onClick={() => go('/privacy-policy')} className="hover:text-white">
                Privacy Policy
              </button>
            )}
            <span>{ft.copyrightText || `© 2026 ${settings.brandName}. All rights reserved.`}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export const TollFreeBanner: React.FC<{ settings: SiteSettings; introText?: string }> = ({
  settings,
  introText,
}) => (
  <div className="flex items-start gap-3.5 bg-[#F7F7F7] px-4 py-4 text-sm text-[#05141F] sm:gap-4 sm:px-6 sm:py-5">
    <svg
      className="mt-0.5 h-5 w-5 shrink-0 text-[#05141F]"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.6}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
      />
    </svg>
    <div className="min-w-0 space-y-1.5">
      <p className="text-[13px] leading-snug text-slate-700">
        {introText ||
          'For service bookings, appointments and complaints, please contact our toll-free numbers:'}
      </p>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] font-semibold text-[#05141F]">
        <span>
          NTC:{' '}
          <a
            href={`tel:${settings.ntcTollFree || '1810-5000-123'}`}
            className="font-normal underline underline-offset-2"
          >
            {settings.ntcTollFree || '1810-5000-123'}
          </a>
        </span>
        <span className="hidden text-slate-300 sm:inline">|</span>
        <span>
          Ncell:{' '}
          <a
            href={`tel:${settings.ncellTollFree || '980-1571-037'}`}
            className="font-normal underline underline-offset-2"
          >
            {settings.ncellTollFree || '980-1571-037'}
          </a>
        </span>
      </div>
    </div>
  </div>
);
