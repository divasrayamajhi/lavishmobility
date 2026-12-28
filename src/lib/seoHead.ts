import type { SiteSettings } from '../types/cms';

function resolveClientMediaHref(rawRef: string | undefined, makeAbsolute: boolean): string {
  const trimmed = String(rawRef || '').trim();
  if (!trimmed) return '';
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  if (trimmed.startsWith('cms-media://')) {
    const id = trimmed.slice('cms-media://'.length).trim();
    if (!id) return '';
    const rel = `/api/media/${encodeURIComponent(id)}/raw`;
    return makeAbsolute && origin ? `${origin}${rel}` : rel;
  }

  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')) {
    return trimmed;
  }

  if (trimmed.startsWith('/')) {
    return makeAbsolute && origin ? `${origin}${trimmed}` : trimmed;
  }

  return trimmed;
}

function upsertMetaTag(attrName: 'name' | 'property', attrValue: string, content: string): void {
  if (typeof document === 'undefined') return;
  const selector = `meta[${attrName}="${attrValue}"]`;
  const existing = document.head.querySelector<HTMLMetaElement>(selector);
  const trimmed = content.trim();

  if (!trimmed) {
    if (existing) existing.remove();
    return;
  }

  if (existing) {
    existing.setAttribute('content', trimmed);
    return;
  }

  const meta = document.createElement('meta');
  meta.setAttribute(attrName, attrValue);
  meta.setAttribute('content', trimmed);
  document.head.appendChild(meta);
}

function upsertLinkTag(rel: string, href: string, type?: string): void {
  if (typeof document === 'undefined') return;
  const selector = `link[rel="${rel}"]`;
  const existing = document.head.querySelector<HTMLLinkElement>(selector);
  const trimmed = href.trim();

  if (!trimmed) {
    if (existing) existing.remove();
    return;
  }

  const target = existing || document.createElement('link');
  target.setAttribute('rel', rel);
  target.setAttribute('href', trimmed);
  if (type) {
    target.setAttribute('type', type);
  } else {
    target.removeAttribute('type');
  }
  if (!existing) {
    document.head.appendChild(target);
  }
}

function inferFaviconMimeType(href: string): string | undefined {
  const lower = href.toLowerCase().split('?')[0];
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.ico')) return 'image/x-icon';
  return undefined;
}

/**
 * Synchronizes document title, favicon, SEO meta tags, OpenGraph/Twitter social cards,
 * canonical URL, and Schema.org AutoDealer JSON-LD from CMS Storefront Identity settings.
 */
export function applySiteSeoAndFavicon(settings: SiteSettings): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const brandName = (settings.brandName || 'Kia Nepal').trim();
  const tagline = (settings.tagline || 'Movement that inspires').trim();
  const seoTitle = (settings.seoTitle || `${brandName} — ${tagline}`).trim();
  const seoDescription = (
    settings.seoDescription ||
    `Explore ${brandName}'s official vehicle lineup, EMI calculator, authorized showrooms, and online test drive booking.`
  ).trim();

  document.title = seoTitle;

  // Standard SEO Meta Tags
  upsertMetaTag('name', 'description', seoDescription);
  upsertMetaTag('name', 'keywords', settings.seoKeywords || '');
  upsertMetaTag('name', 'robots', settings.robotsDirective || 'index, follow');
  upsertMetaTag('name', 'theme-color', settings.themeColor || '#05141F');
  upsertMetaTag('name', 'google-site-verification', settings.googleSiteVerification || '');

  // Dynamic Canonical & OG URL
  const cleanPathname = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  const configuredBase = (settings.canonicalUrl || '').trim().replace(/\/+$/, '');
  const baseOrigin = configuredBase || window.location.origin;
  const fullCanonicalUrl = `${baseOrigin}${cleanPathname === '/' ? '/' : cleanPathname}`;
  upsertLinkTag('canonical', fullCanonicalUrl);

  // Dynamic Favicon (browser tab icon + Apple touch icon)
  const faviconHref = resolveClientMediaHref(settings.faviconUrl, false);
  if (faviconHref) {
    const mime = inferFaviconMimeType(faviconHref);
    upsertLinkTag('icon', faviconHref, mime);
    upsertLinkTag('shortcut icon', faviconHref, mime);
    upsertLinkTag('apple-touch-icon', faviconHref);
  } else {
    upsertLinkTag('icon', '');
    upsertLinkTag('shortcut icon', '');
    upsertLinkTag('apple-touch-icon', '');
  }

  // OpenGraph Social Cards
  const ogImageUrl = resolveClientMediaHref(settings.ogImageUrl, true);
  upsertMetaTag('property', 'og:type', 'website');
  upsertMetaTag('property', 'og:site_name', brandName);
  upsertMetaTag('property', 'og:title', seoTitle);
  upsertMetaTag('property', 'og:description', seoDescription);
  upsertMetaTag('property', 'og:url', fullCanonicalUrl);
  upsertMetaTag('property', 'og:image', ogImageUrl);

  // Twitter / X Cards
  upsertMetaTag('name', 'twitter:card', ogImageUrl ? 'summary_large_image' : 'summary');
  upsertMetaTag('name', 'twitter:title', seoTitle);
  upsertMetaTag('name', 'twitter:description', seoDescription);
  upsertMetaTag('name', 'twitter:image', ogImageUrl);
  upsertMetaTag('name', 'twitter:site', settings.twitterHandle || '');

  // Schema.org AutoDealer JSON-LD Structured Data
  const jsonLdId = 'kia-cms-jsonld';
  let scriptEl = document.head.querySelector<HTMLScriptElement>(`script#${jsonLdId}`);
  if (!scriptEl) {
    scriptEl = document.createElement('script');
    scriptEl.id = jsonLdId;
    scriptEl.type = 'application/ld+json';
    document.head.appendChild(scriptEl);
  }

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'AutoDealer',
    name: brandName,
    legalName: settings.distributorName || undefined,
    description: seoDescription,
    url: baseOrigin,
    telephone: settings.hotline || undefined,
    email: settings.supportEmail || undefined,
    address: settings.headquarters
      ? {
          '@type': 'PostalAddress',
          streetAddress: settings.headquarters,
          addressCountry: 'NP',
        }
      : undefined,
    image: ogImageUrl || undefined,
  };
  scriptEl.textContent = JSON.stringify(structuredData);
}
